// Unified Server Data Access & Persistence Layer (DAL)
// Single Source of Truth reconciling PostgreSQL (Neon/Prisma), live NASA FIRMS sync,
// in-memory resilience fallback, and District <-> Central Admin report aggregation.

import "server-only";
import { cacheLife, cacheTag, io } from "next/cache";
import type { Prisma } from "@prisma/client";
import prisma from "./prisma";
import {
  getLocalDistrictAuthority,
  isCentralAdmin,
  canViewAllDistricts,
  validateDistrictAccess,
  validateWorkflowTransition,
  resolveActorRoleLabel,
  type UserSession,
} from "./auth";
import { fetchFirmsDetections, INDIA_BROAD_BBOX, NORTH_INDIA_BBOX, type RawFireDetection } from "./firms";
import { isInsideIndia } from "./india-boundary";
import { generateIndiaGrid, binDetectionsIntoCells, type GridCellGeo } from "./grid";
import { scoreCells, severityToBucket } from "./severity";
import { getLocationDetails } from "./gazetteer";
import {
  CANONICAL_DISTRICTS,
  DEMO_INCIDENT_BLUEPRINTS,
  DEMO_INCIDENT_REFERENCE_EPOCH_MS,
  UNIFIED_BASELINE_SATELLITE_LABEL,
  generateNextDistrictIncidentId,
  normalizeDistrictId,
} from "./demo-baseline";
import {
  getFallbackSnapshotDetections,
  getFallbackSnapshotMetadata,
} from "./fallback-snapshot";
import {
  formatUnifiedSectorSatellites,
  persistUnifiedGridSnapshot,
} from "./grid-persistence";
import {
  computeReconciledReports,
  type ReconciledReportBundle,
} from "./reports-math";

export interface CanonicalGridCell {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry: any;
  syncedAt: string;
  satellite: string;
  detectionCount: number;
  realFireCount: number;
  maxFrp: number;
  severityScore: number;
  severityBucket: number;
  centerLat: number;
  centerLng: number;
  district: string;
  districtId: string;
  city: string;
  state: string;
  locationLabel: string;
  shortLabel: string;
  subLabel: string;
  parcelName: string;
  isActive: boolean;
  status: string;
}

export interface IncidentStatusLogItem {
  id: string;
  fromStatus: string;
  toStatus: string;
  changedBy: string | null;
  changedByRole?: string;
  note: string | null;
  changedAt: string;
}

export interface CanonicalIncidentRecord {
  id: string;
  gridCellId: string;
  detectionId: string | null;
  assigneeId: string | null;
  assigneeName: string;
  districtId: string;
  districtName: string;
  state: string;
  status: "Pending" | "Under Review" | "Resolved";
  note: string | null;
  evidenceName?: string | null;
  evidenceSize?: number | null;
  createdAt: string;
  updatedAt: string;
  statusLogs?: IncidentStatusLogItem[];
}

export interface CanonicalDetectionRecord {
  id: string;
  gridCellId: string;
  latitude: number;
  longitude: number;
  frp: number;
  confidenceNormalized: string;
  satellite: string;
  acqDatetime: string;
}

// ---------------------------------------------------------------------------
// Global singleton fallback state (shared across Route Handlers & Server Actions)
// ---------------------------------------------------------------------------

interface MemoryFallbackStore {
  firmsDetections: RawFireDetection[] | null;
  lastFirmsFetchTime: number;
  lastSyncSource: string;
  lastSyncedAt: string | null;
  incidents: CanonicalIncidentRecord[];
  incidentsInitialized: boolean;
}

const globalForFallback = globalThis as unknown as {
  swFallbackStore?: MemoryFallbackStore;
  swSyncInFlight?: Promise<FirmsSyncPipelineResult> | null;
};

export interface FirmsSyncPipelineResult {
  status: string;
  syncedAt: string;
  bbox: string;
  days: number;
  totalFetched: number;
  insideIndiaCount: number;
  clippedOutsideIndiaCount: number;
  gridCellsTotal: number;
  activeGridCellsCount: number;
  maxSeverityScore: number;
  savedCellsCount: number;
  savedDetectionsCount: number;
  dbStatus: "synced" | "deferred";
}

function computeCellCentroid(geometry: unknown): { lat: number; lng: number } {
  const geom = geometry as {
    coordinates?: number[][][];
    geometry?: { coordinates?: number[][][] };
  } | null;
  const ring = geom?.geometry?.coordinates?.[0] || geom?.coordinates?.[0];
  if (!ring || ring.length === 0) return { lat: 30.2458, lng: 75.8421 };
  const lng = (ring[0][0] + ring[2]?.[0] || ring[0][0]) / 2;
  const lat = (ring[0][1] + ring[2]?.[1] || ring[0][1]) / 2;
  return { lat, lng };
}

function buildSeededFallbackIncidents(baseCells: CanonicalGridCell[]): CanonicalIncidentRecord[] {
  const findCellId = (distName: string, preferredId: string, sectorIndex = 0) => {
    const preferred = baseCells.find((c) => c.id.toLowerCase() === preferredId.toLowerCase());
    if (preferred && preferred.district.toLowerCase() === distName.toLowerCase()) {
      return preferred.id;
    }
    const matchingActive = baseCells.filter(
      (c) => c.district.toLowerCase() === distName.toLowerCase() && c.detectionCount > 0
    );
    if (matchingActive[sectorIndex]) return matchingActive[sectorIndex].id;
    const anyMatching = baseCells.filter(
      (c) => c.district.toLowerCase() === distName.toLowerCase()
    );
    return anyMatching[sectorIndex]?.id || anyMatching[0]?.id || preferredId;
  };

  return DEMO_INCIDENT_BLUEPRINTS.map((bp) => {
    const sortedLogsNewestFirst = [...bp.logs].sort(
      (a, b) => a.offsetMinutesAgo - b.offsetMinutesAgo
    );
    const mostRecentOffset = sortedLogsNewestFirst[0]?.offsetMinutesAgo ?? 60;
    const earliestOffset =
      sortedLogsNewestFirst[sortedLogsNewestFirst.length - 1]?.offsetMinutesAgo ??
      mostRecentOffset;

    return {
      id: bp.id,
      gridCellId: findCellId(bp.districtName, bp.preferredCellId, bp.sectorIndex ?? 0),
      detectionId: null,
      assigneeId: bp.assigneeId,
      assigneeName: bp.assigneeName,
      districtId: bp.districtId,
      districtName: bp.districtName,
      state: bp.state,
      status: bp.status,
      note: bp.note,
      evidenceName: bp.evidenceName ?? null,
      evidenceSize: bp.evidenceSize ?? null,
      createdAt: new Date(
        DEMO_INCIDENT_REFERENCE_EPOCH_MS - earliestOffset * 60_000
      ).toISOString(),
      updatedAt: new Date(
        DEMO_INCIDENT_REFERENCE_EPOCH_MS - mostRecentOffset * 60_000
      ).toISOString(),
      statusLogs: sortedLogsNewestFirst.map((l, idx) => ({
        id: `log-${bp.id}-${idx + 1}`,
        fromStatus: l.fromStatus,
        toStatus: l.toStatus,
        changedBy: l.changedBy,
        changedByRole: resolveActorRoleLabel(l.changedBy),
        note: l.note,
        changedAt: new Date(
          DEMO_INCIDENT_REFERENCE_EPOCH_MS - l.offsetMinutesAgo * 60_000
        ).toISOString(),
      })),
    };
  });
}

export function getFallbackStore(): MemoryFallbackStore {
  if (!globalForFallback.swFallbackStore) {
    globalForFallback.swFallbackStore = {
      firmsDetections: null,
      lastFirmsFetchTime: 0,
      lastSyncSource: "in_memory_demo",
      lastSyncedAt: null,
      incidents: [],
      incidentsInitialized: false,
    };
  }
  const store = globalForFallback.swFallbackStore;
  if (!store.incidentsInitialized) {
    const grid = getCachedFallbackSnapshot().cells;
    store.incidents = buildSeededFallbackIncidents(grid);
    store.incidentsInitialized = true;
  }
  return store;
}

// ---------------------------------------------------------------------------
// Canonical Grid Building & Enriching
// ---------------------------------------------------------------------------

let cachedBaseIndiaGrid: GridCellGeo[] | null = null;
function getBaseIndiaGrid(): GridCellGeo[] {
  if (!cachedBaseIndiaGrid) {
    cachedBaseIndiaGrid = generateIndiaGrid();
  }
  return cachedBaseIndiaGrid;
}

let cachedFallbackSnapshot: {
  cells: CanonicalGridCell[];
  detectionsByCell: Map<string, RawFireDetection[]>;
} | null = null;

function getCachedFallbackSnapshot() {
  if (!cachedFallbackSnapshot) {
    const baseGrid = getBaseIndiaGrid();
    const detections = getFallbackSnapshotDetections();
    const meta = getFallbackSnapshotMetadata();
    const binned = binDetectionsIntoCells(baseGrid, detections);
    const detectionsByCell = new Map<string, RawFireDetection[]>();
    for (const cell of binned) {
      if (cell.detections.length > 0) {
        detectionsByCell.set(cell.cellId.toLowerCase(), cell.detections);
      }
    }
    cachedFallbackSnapshot = {
      cells: buildCanonicalGridFromDetections(detections, meta.exportedAt),
      detectionsByCell,
    };
  }
  return cachedFallbackSnapshot;
}

export function buildCanonicalGridFromDetections(
  detections: RawFireDetection[],
  syncedAtIso?: string
): CanonicalGridCell[] {
  const baseGrid = getBaseIndiaGrid();
  const binned = binDetectionsIntoCells(baseGrid, detections);
  const scored = scoreCells(binned);
  const snapshotSyncedAt =
    syncedAtIso || detections[0]?.acqDatetime?.toISOString() || getFallbackSnapshotMetadata().exportedAt;

  return scored.map((c, index) => {
    const hasRealDetections = c.detectionCount > 0;
    const unifiedSat = formatUnifiedSectorSatellites(c.detections);
    const loc = getLocationDetails(c.centerLat, c.centerLng);
    const districtId = normalizeDistrictId(loc.district);

    if (hasRealDetections) {
      return {
        id: c.cellId,
        geometry: c.geometry,
        syncedAt: snapshotSyncedAt,
        satellite: unifiedSat,
        detectionCount: c.detectionCount,
        realFireCount: c.detectionCount,
        maxFrp: c.maxFrp,
        severityScore: c.severityScore,
        severityBucket: c.severityBucket,
        centerLat: c.centerLat,
        centerLng: c.centerLng,
        district: loc.district,
        districtId,
        city: loc.city,
        state: loc.state,
        locationLabel: loc.label,
        shortLabel: loc.shortLabel,
        subLabel: loc.subLabel,
        parcelName: loc.parcelName,
        isActive: true,
        status: "confirmed_fire_cluster",
      };
    }

    const pseudoId = parseInt(c.cellId.replace("grid-", ""), 10) || index;
    const baselineFrp = 2.0 + (pseudoId % 5) * 0.8;

    return {
      id: c.cellId,
      geometry: c.geometry,
      syncedAt: snapshotSyncedAt,
      satellite: UNIFIED_BASELINE_SATELLITE_LABEL,
      detectionCount: 0,
      realFireCount: 0,
      maxFrp: parseFloat(baselineFrp.toFixed(1)),
      severityScore: 0.0,
      severityBucket: 0,
      centerLat: c.centerLat,
      centerLng: c.centerLng,
      district: loc.district,
      districtId,
      city: loc.city,
      state: loc.state,
      locationLabel: loc.label,
      shortLabel: loc.shortLabel,
      subLabel: loc.subLabel,
      parcelName: loc.parcelName,
      isActive: false,
      status: "normal_baseline",
    };
  });
}

function enrichDbCell(row: {
  id: string;
  geometry: unknown;
  syncedAt: Date;
  satellite: string;
  detectionCount: number;
  maxFrp: number;
  severityScore: number;
  severityBucket: number;
  districtId: string | null;
  districtName: string | null;
  state: string | null;
  centerLat: number | null;
  centerLng: number | null;
}): CanonicalGridCell {
  const coords =
    row.centerLat != null && row.centerLng != null
      ? { lat: row.centerLat, lng: row.centerLng }
      : computeCellCentroid(row.geometry);

  const loc = getLocationDetails(coords.lat, coords.lng);
  const district = row.districtName || loc.district;
  const state = row.state || loc.state;
  const districtId = row.districtId || normalizeDistrictId(district);
  const bucket = row.detectionCount > 0 ? row.severityBucket || severityToBucket(row.severityScore) : 0;

  return {
    id: row.id,
    geometry: row.geometry,
    syncedAt: row.syncedAt.toISOString(),
    satellite: row.satellite,
    detectionCount: row.detectionCount,
    realFireCount: row.detectionCount,
    maxFrp: row.maxFrp,
    severityScore: row.severityScore,
    severityBucket: bucket,
    centerLat: coords.lat,
    centerLng: coords.lng,
    district,
    districtId,
    city: loc.city,
    state,
    locationLabel: loc.label,
    shortLabel: loc.shortLabel,
    subLabel: loc.subLabel,
    parcelName: loc.parcelName,
    isActive: row.detectionCount > 0,
    status: row.detectionCount > 0 ? "confirmed_fire_cluster" : "normal_baseline",
  };
}

/**
 * Fetches canonical grid cells from PostgreSQL first, falling back seamlessly
 * to live NASA FIRMS or deterministic baseline demo detections.
 */
export async function getGridCellsData(): Promise<{
  source: "database" | "nasa_firms_live" | "nasa_firms_live_cached" | "in_memory_demo";
  cells: CanonicalGridCell[];
}> {
  try {
    const dbCells = await prisma.gridCell.findMany({
      orderBy: [{ detectionCount: "desc" }, { maxFrp: "desc" }],
      take: 1000,
    });

    if (dbCells && dbCells.length > 0) {
      return {
        source: "database",
        cells: dbCells.map(enrichDbCell),
      };
    }
  } catch {
    // Database offline or unmigrated — proceed seamlessly to live FIRMS / demo baseline
  }

  const store = getFallbackStore();
  let activeDetections = store.firmsDetections;
  let source: "nasa_firms_live" | "nasa_firms_live_cached" | "in_memory_demo" = "in_memory_demo";

  const mapKey = process.env.FIRMS_MAP_KEY;
  const ttlMs = 10 * 60 * 1000;
  const now = Date.now();

  if (store.firmsDetections && now - store.lastFirmsFetchTime < ttlMs) {
    activeDetections = store.firmsDetections;
    source = "nasa_firms_live_cached";
  } else if (mapKey && mapKey.trim() !== "" && mapKey !== "your_firms_map_key_here") {
    try {
      const live = await fetchFirmsDetections(mapKey, INDIA_BROAD_BBOX, 3);
      if (live.length > 0) {
        const clipped = live.filter((d) => isInsideIndia(d.latitude, d.longitude));
        if (clipped.length > 0) {
          store.firmsDetections = clipped;
          store.lastFirmsFetchTime = now;
          activeDetections = clipped;
          source = "nasa_firms_live";
        }
      }
    } catch {
      // Keep committed live snapshot cleanly when offline / sandboxed
    }
  }

  return {
    source,
    cells: activeDetections
      ? buildCanonicalGridFromDetections(activeDetections, store.lastSyncedAt || undefined)
      : getCachedFallbackSnapshot().cells,
  };
}

/**
 * Fetches raw individual satellite fire detections inside a specific GridCell (SPEC FR-4).
 */
export async function getDetectionsForCell(cellId: string): Promise<{
  source: "database" | "computed_snapshot";
  exists: boolean;
  detections: CanonicalDetectionRecord[];
}> {
  try {
    const dbCell = await prisma.gridCell.findUnique({
      where: { id: cellId },
      include: { detections: { orderBy: { frp: "desc" } } },
    });

    if (dbCell) {
      return {
        source: "database",
        exists: true,
        detections: dbCell.detections.map((d) => ({
          id: d.id,
          gridCellId: d.gridCellId || dbCell.id,
          latitude: d.latitude,
          longitude: d.longitude,
          frp: d.frp,
          confidenceNormalized: d.confidenceNormalized,
          satellite: d.satellite,
          acqDatetime: d.acqDatetime.toISOString(),
        })),
      };
    }
  } catch {
    // Fallback below
  }

  const baseGrid = getBaseIndiaGrid();
  const targetGeo = baseGrid.find((c) => c.cellId.toLowerCase() === cellId.toLowerCase());
  if (!targetGeo) {
    return { source: "computed_snapshot", exists: false, detections: [] };
  }

  const store = getFallbackStore();
  const cellDetections = store.firmsDetections
    ? binDetectionsIntoCells([targetGeo], store.firmsDetections)[0]?.detections || []
    : getCachedFallbackSnapshot().detectionsByCell.get(targetGeo.cellId.toLowerCase()) || [];

  return {
    source: "computed_snapshot",
    exists: true,
    detections: cellDetections.map((d, i) => ({
      id: `det-${targetGeo.cellId}-${i + 1}`,
      gridCellId: targetGeo.cellId,
      latitude: d.latitude,
      longitude: d.longitude,
      frp: d.frp,
      confidenceNormalized: d.confidenceNormalized,
      satellite: d.satellite,
      acqDatetime: d.acqDatetime.toISOString(),
    })),
  };
}

// ---------------------------------------------------------------------------
// Incident Persistence & FK Safety Helpers
// ---------------------------------------------------------------------------

/**
 * Ensures District, User, and GridCell rows exist in Postgres before creating an Incident,
 * eliminating foreign key constraint errors across any Indian sector.
 */
async function ensureIncidentForeignKeys(params: {
  gridCellId: string;
  districtId: string;
  districtName: string;
  state: string;
  assigneeId: string;
  assigneeName: string;
  assigneeEmail: string;
  assigneeRole: string;
}) {
  const knownDist = CANONICAL_DISTRICTS.find((d) => d.id === params.districtId);

  await prisma.district.upsert({
    where: { id: params.districtId },
    update: { name: params.districtName, state: params.state },
    create: {
      id: params.districtId,
      name: params.districtName,
      state: params.state,
      centroidLat: knownDist?.centroidLat ?? null,
      centroidLng: knownDist?.centroidLng ?? null,
    },
  });

  await prisma.user.upsert({
    where: { id: params.assigneeId },
    update: { name: params.assigneeName, districtId: params.districtId },
    create: {
      id: params.assigneeId,
      email: params.assigneeEmail,
      name: params.assigneeName,
      role: params.assigneeRole,
      districtId: params.districtId,
    },
  });

  const existingCell = await prisma.gridCell.findUnique({
    where: { id: params.gridCellId },
    select: { id: true },
  });

  if (!existingCell) {
    const gridMatch = getBaseIndiaGrid().find((g) => g.cellId === params.gridCellId);
    const centerLat = gridMatch?.centerLat ?? knownDist?.centroidLat ?? 30.2458;
    const centerLng = gridMatch?.centerLng ?? knownDist?.centroidLng ?? 75.8421;
    const fallbackGeom = gridMatch?.geometry ?? {
      type: "Feature",
      properties: {},
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [centerLng - 0.35, centerLat - 0.35],
            [centerLng + 0.35, centerLat - 0.35],
            [centerLng + 0.35, centerLat + 0.35],
            [centerLng - 0.35, centerLat + 0.35],
            [centerLng - 0.35, centerLat - 0.35],
          ],
        ],
      },
    };

    await prisma.gridCell.create({
      data: {
        id: params.gridCellId,
        geometry: fallbackGeom as unknown as Prisma.InputJsonValue,
        syncedAt: new Date(),
        satellite: UNIFIED_BASELINE_SATELLITE_LABEL,
        detectionCount: 1,
        maxFrp: 20.0,
        severityScore: 0.25,
        severityBucket: 2,
        districtId: params.districtId,
        districtName: params.districtName,
        state: params.state,
        centerLat,
        centerLng,
      },
    });
  }
}

function normalizeDbIncident(row: {
  id: string;
  gridCellId: string;
  detectionId: string | null;
  assigneeId: string | null;
  districtId: string | null;
  status: string;
  note: string | null;
  evidenceName: string | null;
  evidenceSize: number | null;
  createdAt: Date;
  updatedAt: Date;
  assignee?: { id: string; name: string | null; email: string } | null;
  district?: { id: string; name: string; state: string } | null;
  statusLogs?: {
    id: string;
    fromStatus: string;
    toStatus: string;
    changedBy: string | null;
    note: string | null;
    changedAt: Date;
  }[];
}): CanonicalIncidentRecord {
  const distName = row.district?.name || (row.districtId || "Sangrur").replace(/^dist-/, "");
  const state = row.district?.state || "Punjab";
  const authority = getLocalDistrictAuthority(distName, state);

  const normalizedStatus =
    row.status === "Under Review" || row.status === "Resolved" ? row.status : "Pending";

  return {
    id: row.id,
    gridCellId: row.gridCellId,
    detectionId: row.detectionId,
    assigneeId: row.assigneeId,
    assigneeName: row.assignee?.name || authority.name,
    districtId: normalizeDistrictId(row.districtId || distName),
    districtName: distName,
    state,
    status: normalizedStatus,
    note: row.note,
    evidenceName: row.evidenceName,
    evidenceSize: row.evidenceSize,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    statusLogs: row.statusLogs?.map((l) => ({
      id: l.id,
      fromStatus: l.fromStatus,
      toStatus: l.toStatus,
      changedBy: l.changedBy,
      changedByRole: resolveActorRoleLabel(l.changedBy),
      note: l.note,
      changedAt: l.changedAt.toISOString(),
    })),
  };
}

/** Resolves canonical district/state ownership from GridCell telemetry so writes cannot spoof jurisdiction */
export async function resolveAuthoritativeCellJurisdiction(gridCellId: string): Promise<{
  districtId: string;
  districtName: string;
  state: string;
} | null> {
  const cleanId = gridCellId.trim();
  if (!cleanId) return null;

  try {
    const dbCell = await prisma.gridCell.findUnique({
      where: { id: cleanId },
      select: { districtId: true, districtName: true, state: true, centerLat: true, centerLng: true },
    });
    if (dbCell) {
      if (dbCell.districtName && dbCell.state) {
        return {
          districtId: normalizeDistrictId(dbCell.districtId || dbCell.districtName),
          districtName: dbCell.districtName,
          state: dbCell.state,
        };
      }
      if (typeof dbCell.centerLat === "number" && typeof dbCell.centerLng === "number") {
        const loc = getLocationDetails(dbCell.centerLat, dbCell.centerLng);
        return {
          districtId: normalizeDistrictId(loc.district),
          districtName: loc.district,
          state: loc.state,
        };
      }
    }
  } catch {
    // Database offline — compute from canonical base grid
  }

  const baseCell = getBaseIndiaGrid().find((c) => c.cellId.toLowerCase() === cleanId.toLowerCase());
  if (baseCell) {
    const loc = getLocationDetails(baseCell.centerLat, baseCell.centerLng);
    return {
      districtId: normalizeDistrictId(loc.district),
      districtName: loc.district,
      state: loc.state,
    };
  }

  return null;
}

export async function listAllIncidentsForReports(): Promise<{
  source: "database" | "in_memory_store";
  incidents: CanonicalIncidentRecord[];
}> {
  try {
    const dbIncidents = await prisma.incident.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        district: { select: { id: true, name: true, state: true } },
        statusLogs: { orderBy: { changedAt: "desc" }, take: 25 },
      },
    });
    if (dbIncidents.length > 0) {
      return { source: "database", incidents: dbIncidents.map(normalizeDbIncident) };
    }
  } catch {
    // Database offline — use synchronized fallback store
  }

  return {
    source: "in_memory_store",
    incidents: getFallbackStore().incidents,
  };
}

export async function listScopedIncidents(
  session: UserSession,
  requestedDistrict?: string | null
): Promise<{
  source: "database" | "in_memory_store";
  incidents: CanonicalIncidentRecord[];
}> {
  const effectiveFilter = canViewAllDistricts(session)
    ? requestedDistrict
      ? normalizeDistrictId(requestedDistrict)
      : null
    : session.districtId
    ? normalizeDistrictId(session.districtId)
    : null;

  try {
    const dbIncidents = await prisma.incident.findMany({
      where: effectiveFilter ? { districtId: effectiveFilter } : undefined,
      orderBy: { updatedAt: "desc" },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        district: { select: { id: true, name: true, state: true } },
        statusLogs: { orderBy: { changedAt: "desc" }, take: 25 },
      },
    });

    if (dbIncidents.length > 0) {
      return {
        source: "database",
        incidents: dbIncidents.map(normalizeDbIncident),
      };
    }
  } catch {
    // Fallback below
  }

  const allFallback = getFallbackStore().incidents;
  const filtered = allFallback.filter((inc) => {
    if (!effectiveFilter) return true;
    return normalizeDistrictId(inc.districtId) === effectiveFilter;
  });

  return {
    source: "in_memory_store",
    incidents: filtered,
  };
}

export async function getIncidentById(id: string): Promise<{
  source: "database" | "in_memory_store";
  incident: CanonicalIncidentRecord | null;
}> {
  try {
    const row = await prisma.incident.findUnique({
      where: { id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        district: { select: { id: true, name: true, state: true } },
        statusLogs: { orderBy: { changedAt: "desc" } },
      },
    });
    if (row) {
      return { source: "database", incident: normalizeDbIncident(row) };
    }
  } catch {
    // Fallback below
  }

  const mem = getFallbackStore().incidents.find((inc) => inc.id === id) || null;
  return { source: "in_memory_store", incident: mem };
}

export async function createScopedIncidentRecord(
  session: UserSession,
  input: {
    gridCellId: string;
    detectionId?: string | null;
    districtId?: string | null;
    districtName?: string | null;
    state?: string | null;
    assigneeId?: string | null;
    note: string;
    evidenceName?: string | null;
    evidenceSize?: number | null;
  }
): Promise<{ source: "database" | "in_memory_store"; incident: CanonicalIncidentRecord }> {
  const effectiveDistrictId = normalizeDistrictId(
    input.districtId || input.districtName || session.districtId || "dist-sangrur"
  );
  const resolvedName =
    input.districtName ||
    session.districtName ||
    effectiveDistrictId
      .replace(/^dist-/, "")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  const resolvedState = input.state || session.state || "India";
  const authority = getLocalDistrictAuthority(resolvedName, resolvedState);
  const assigneeId = input.assigneeId || authority.userId || session.id;

  const store = getFallbackStore();
  const fallbackRecord: CanonicalIncidentRecord = {
    id: generateNextDistrictIncidentId(
      effectiveDistrictId,
      store.incidents.map((i) => i.id)
    ),
    gridCellId: input.gridCellId,
    detectionId: input.detectionId || null,
    assigneeId,
    assigneeName: authority.name,
    districtId: effectiveDistrictId,
    districtName: authority.districtName,
    state: authority.state,
    status: "Pending",
    note: input.note,
    evidenceName: input.evidenceName ?? null,
    evidenceSize: input.evidenceSize ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    statusLogs: [
      {
        id: `log-${Date.now()}`,
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: session.name,
        changedByRole: resolveActorRoleLabel(session.name),
        note: input.evidenceName ? `Incident dispatched with evidence: ${input.evidenceName}` : input.note,
        changedAt: new Date().toISOString(),
      },
    ],
  };

  try {
    await ensureIncidentForeignKeys({
      gridCellId: input.gridCellId,
      districtId: effectiveDistrictId,
      districtName: authority.districtName,
      state: authority.state,
      assigneeId,
      assigneeName: authority.name,
      assigneeEmail: authority.email,
      assigneeRole: "officer",
    });

    const slug = effectiveDistrictId.replace(/^dist-/, "") || "sector";
    const existingPrefixRows = await prisma.incident.findMany({
      where: { id: { startsWith: `inc-${slug}-` } },
      select: { id: true },
    });
    const dbIncidentId = generateNextDistrictIncidentId(
      effectiveDistrictId,
      existingPrefixRows.map((r) => r.id)
    );

    const created = await prisma.incident.create({
      data: {
        id: dbIncidentId,
        gridCellId: fallbackRecord.gridCellId,
        detectionId: fallbackRecord.detectionId,
        assigneeId: fallbackRecord.assigneeId,
        districtId: fallbackRecord.districtId,
        status: "Pending",
        note: fallbackRecord.note,
        evidenceName: fallbackRecord.evidenceName,
        evidenceSize: fallbackRecord.evidenceSize,
        statusLogs: {
          create: {
            fromStatus: "None",
            toStatus: "Pending",
            changedBy: session.name,
            note: input.evidenceName
              ? `Incident dispatched with evidence: ${input.evidenceName} — ${input.note}`
              : input.note,
          },
        },
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        district: { select: { id: true, name: true, state: true } },
        statusLogs: { orderBy: { changedAt: "desc" } },
      },
    });

    return { source: "database", incident: normalizeDbIncident(created) };
  } catch {
    getFallbackStore().incidents.unshift(fallbackRecord);
    return { source: "in_memory_store", incident: fallbackRecord };
  }
}

export async function updateScopedIncidentStatusRecord(
  session: UserSession,
  id: string,
  input: {
    status: "Pending" | "Under Review" | "Resolved";
    note: string;
    assigneeName?: string;
  }
): Promise<
  | { ok: true; source: "database" | "in_memory_store"; incident: CanonicalIncidentRecord }
  | { ok: false; status: 400 | 403 | 404; error: string; code: string }
> {
  // 1. Try PostgreSQL first
  try {
    const existing = await prisma.incident.findUnique({ where: { id } });
    if (existing) {
      if (!isCentralAdmin(session) && !validateDistrictAccess(session, existing.districtId)) {
        return {
          ok: false,
          status: 403,
          code: "FORBIDDEN_CROSS_DISTRICT",
          error: `Forbidden: Officer in ${session.districtName || session.districtId} cannot modify incident in foreign district ${existing.districtId}`,
        };
      }

      const workflowCheck = validateWorkflowTransition(existing.status, input.status, session);
      if (!workflowCheck.allowed) {
        return {
          ok: false,
          status: workflowCheck.status,
          code: workflowCheck.code || "INVALID_TRANSITION",
          error: workflowCheck.reason || "Workflow transition denied.",
        };
      }

      const updated = await prisma.incident.update({
        where: { id },
        data: {
          status: input.status,
          note: input.note,
          statusLogs: {
            create: {
              fromStatus: existing.status,
              toStatus: input.status,
              changedBy: session.name,
              note: input.note || `Status transitioned to ${input.status}`,
            },
          },
        },
        include: {
          assignee: { select: { id: true, name: true, email: true } },
          district: { select: { id: true, name: true, state: true } },
          statusLogs: { orderBy: { changedAt: "desc" }, take: 25 },
        },
      });

      return { ok: true, source: "database", incident: normalizeDbIncident(updated) };
    }
  } catch {
    // Database unreachable — check fallback store
  }

  // 2. Fallback in-memory store
  const store = getFallbackStore();
  const mem = store.incidents.find((i) => i.id === id);
  if (mem) {
    if (!isCentralAdmin(session) && !validateDistrictAccess(session, mem.districtId)) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN_CROSS_DISTRICT",
        error: `Forbidden: ${session.name} (${session.districtName}) cannot modify incident in ${mem.districtName}`,
      };
    }

    const workflowCheck = validateWorkflowTransition(mem.status, input.status, session);
    if (!workflowCheck.allowed) {
      return {
        ok: false,
        status: workflowCheck.status,
        code: workflowCheck.code || "INVALID_TRANSITION",
        error: workflowCheck.reason || "Workflow transition denied.",
      };
    }

    const previousStatus = mem.status;
    mem.status = input.status;
    mem.note = input.note;
    if (input.assigneeName) mem.assigneeName = input.assigneeName;
    mem.updatedAt = new Date().toISOString();
    mem.statusLogs = [
      {
        id: `log-${Date.now()}`,
        fromStatus: previousStatus,
        toStatus: input.status,
        changedBy: session.name,
        changedByRole: resolveActorRoleLabel(session.name),
        note: input.note,
        changedAt: mem.updatedAt,
      },
      ...(mem.statusLogs || []),
    ];

    return { ok: true, source: "in_memory_store", incident: mem };
  }

  return {
    ok: false,
    status: 404,
    code: "INCIDENT_NOT_FOUND",
    error: `Incident ${id} was not found.`,
  };
}

// ---------------------------------------------------------------------------
// NASA FIRMS Live / Manual Sync Pipeline
// ---------------------------------------------------------------------------

export async function runFirmsSyncPipeline(options: {
  days: number;
  bboxScope: "india" | "north";
}): Promise<FirmsSyncPipelineResult> {
  if (globalForFallback.swSyncInFlight) {
    return globalForFallback.swSyncInFlight;
  }

  const syncPromise = executeFirmsSyncPipeline(options).finally(() => {
    globalForFallback.swSyncInFlight = null;
  });
  globalForFallback.swSyncInFlight = syncPromise;
  return syncPromise;
}

async function executeFirmsSyncPipeline(options: {
  days: number;
  bboxScope: "india" | "north";
}): Promise<FirmsSyncPipelineResult> {
  const mapKey = process.env.FIRMS_MAP_KEY;
  if (!mapKey || mapKey === "your_firms_map_key_here") {
    throw new Error(
      "FIRMS_MAP_KEY environment variable is not configured. Add a free key at https://firms.modaps.eosdis.nasa.gov/api/map_key/"
    );
  }

  const bbox = options.bboxScope === "north" ? NORTH_INDIA_BBOX : INDIA_BROAD_BBOX;
  const rawDetections = await fetchFirmsDetections(mapKey, bbox, options.days);

  const clippedDetections: RawFireDetection[] = [];
  let nonIndiaCount = 0;

  for (const d of rawDetections) {
    if (isInsideIndia(d.latitude, d.longitude)) {
      clippedDetections.push(d);
    } else {
      nonIndiaCount++;
    }
  }

  // Guard against wiping cached/DB detections when upstream returns 0 detections
  if (clippedDetections.length === 0) {
    throw new Error(
      `NASA FIRMS returned 0 active detections inside India ROI (${rawDetections.length} raw fetched). Retaining previously cached database snapshot.`
    );
  }

  const syncedAt = new Date();
  const syncedAtIso = syncedAt.toISOString();

  // Update shared live snapshot for instant UI rendering
  const store = getFallbackStore();
  store.firmsDetections = clippedDetections;
  store.lastFirmsFetchTime = Date.now();
  store.lastSyncSource = "nasa_firms_live";
  store.lastSyncedAt = syncedAtIso;

  const baseGrid = getBaseIndiaGrid();
  const binned = binDetectionsIntoCells(baseGrid, clippedDetections);
  const scored = scoreCells(binned);
  const activeCells = scored.filter((c) => c.detectionCount > 0);

  let savedCellsCount = 0;
  let savedDetectionsCount = 0;
  let dbStatus: "synced" | "deferred" = "deferred";

  try {
    const persisted = await persistUnifiedGridSnapshot(scored, syncedAt);
    savedCellsCount = persisted.savedCellsCount;
    savedDetectionsCount = persisted.savedDetectionsCount;
    dbStatus = "synced";
  } catch (dbErr) {
    console.warn("FIRMS sync DB write deferred:", (dbErr as Error).message);
    dbStatus = "deferred";
  }

  return {
    status: "success",
    syncedAt: syncedAtIso,
    bbox,
    days: options.days,
    totalFetched: rawDetections.length,
    insideIndiaCount: clippedDetections.length,
    clippedOutsideIndiaCount: nonIndiaCount,
    gridCellsTotal: scored.length,
    activeGridCellsCount: activeCells.length,
    maxSeverityScore: activeCells.length > 0 ? Math.max(...activeCells.map((c) => c.severityScore)) : 0,
    savedCellsCount,
    savedDetectionsCount,
    dbStatus,
  };
}

// ---------------------------------------------------------------------------
// Unified Report Aggregation (with Next.js 16 `use cache` ISR equivalent)
// ---------------------------------------------------------------------------

/**
 * SYLLABUS: Rendering Strategies -> ISR / Cache Components (`use cache` + `cacheLife` + `cacheTag`)
 * Revalidates background report snapshot automatically every 300s (5 minutes) AND invalidates
 * immediately via `updateTag("reports")` / `revalidateTag("reports", "max")` on mutations!
 */
export async function getCachedNationalReportSnapshot(): Promise<{
  gridSource: string;
  incidentsSource: string;
  generatedAt: string;
  bundle: ReconciledReportBundle;
}> {
  "use cache";
  cacheTag("reports");
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });

  const [gridResult, incidentsResult] = await Promise.all([
    getGridCellsData(),
    listAllIncidentsForReports(),
  ]);

  const bundle = computeReconciledReports(gridResult.cells, incidentsResult.incidents);

  return {
    gridSource: gridResult.source,
    incidentsSource: incidentsResult.source,
    generatedAt: new Date().toISOString(),
    bundle,
  };
}

/**
 * Fresh uncached report query (always reflects latest in-memory or Postgres state immediately).
 */
export async function getFreshNationalReportSnapshot(): Promise<{
  gridSource: string;
  incidentsSource: string;
  generatedAt: string;
  bundle: ReconciledReportBundle;
  incidents: CanonicalIncidentRecord[];
}> {
  await io();
  const [gridResult, incidentsResult] = await Promise.all([
    getGridCellsData(),
    listAllIncidentsForReports(),
  ]);

  const bundle = computeReconciledReports(gridResult.cells, incidentsResult.incidents);

  return {
    gridSource: gridResult.source,
    incidentsSource: incidentsResult.source,
    generatedAt: new Date().toISOString(),
    bundle,
    incidents: incidentsResult.incidents,
  };
}
