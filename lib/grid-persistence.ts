// Shared Bulk PostgreSQL Persistence for Unified Multi-Satellite Grid & Detections
// Imported cleanly by both Next.js DAL (lib/monitoring-data.ts) and CLI seeder (prisma/seed.ts)
// without repeating multi-query bulk insert/update logic.

import type { Prisma } from "@prisma/client";
import prisma from "./prisma";
import { DEMO_USERS } from "./auth";
import {
  CANONICAL_DISTRICTS,
  UNIFIED_BASELINE_SATELLITE_LABEL,
  normalizeDistrictId,
} from "./demo-baseline";
import { getLocationDetails } from "./gazetteer";
import type { ScoredGridCell } from "./severity";

export interface UnifiedPersistenceResult {
  districtCount: number;
  userCount: number;
  savedCellsCount: number;
  savedDetectionsCount: number;
}

/**
 * Summarizes unique contributing satellite names for a grid sector (ordered stably).
 */
export function formatUnifiedSectorSatellites(
  detections: { satellite: string }[]
): string {
  const unique = Array.from(
    new Set(detections.map((d) => d.satellite.trim()).filter(Boolean))
  );
  return unique.length > 0 ? unique.join(" / ") : UNIFIED_BASELINE_SATELLITE_LABEL;
}

/**
 * Bulk-persists districts, RBAC personas, canonical grid cells, and child detections into Neon Postgres
 * using createMany + single-statement jsonb_to_recordset updates to avoid pooler/WebSocket stalls.
 */
export async function persistUnifiedGridSnapshot(
  scoredCells: ScoredGridCell[],
  syncedAt: Date = new Date()
): Promise<UnifiedPersistenceResult> {
  const syncedAtIso = syncedAt.toISOString();
  const activeCells = scoredCells.filter((c) => c.detectionCount > 0);
  const canonicalCellIds = scoredCells.map((c) => c.cellId);
  const activeCellIds = activeCells.map((c) => c.cellId);

  // 1. Insert any missing Districts and Users in bulk
  const distinctDistricts = new Map<
    string,
    { id: string; name: string; state: string; centroidLat: number; centroidLng: number }
  >();
  for (const d of CANONICAL_DISTRICTS) {
    distinctDistricts.set(d.id, d);
  }
  for (const c of scoredCells) {
    const loc = getLocationDetails(c.centerLat, c.centerLng);
    const id = normalizeDistrictId(loc.district);
    if (!distinctDistricts.has(id)) {
      distinctDistricts.set(id, {
        id,
        name: loc.district,
        state: loc.state,
        centroidLat: c.centerLat,
        centroidLng: c.centerLng,
      });
    }
  }

  const districtRows = Array.from(distinctDistricts.values());
  await prisma.district.createMany({
    data: districtRows,
    skipDuplicates: true,
  });

  const uniqueUsers = new Map<string, (typeof DEMO_USERS)[string]>();
  for (const u of Object.values(DEMO_USERS)) {
    if (!uniqueUsers.has(u.id)) {
      uniqueUsers.set(u.id, u);
    }
  }
  const userRows = Array.from(uniqueUsers.values());
  await prisma.user.createMany({
    data: userRows.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      districtId: u.districtId,
    })),
    skipDuplicates: true,
  });

  // 2. Ensure all canonical GridCells exist without transmitting geometry on existing cells
  const existingGridRows = await prisma.gridCell.findMany({
    select: { id: true },
  });
  const existingGridIdSet = new Set(existingGridRows.map((r) => r.id));
  const missingCells = scoredCells.filter((cell) => !existingGridIdSet.has(cell.cellId));

  if (missingCells.length > 0) {
    for (let i = 0; i < missingCells.length; i += 150) {
      await prisma.gridCell.createMany({
        data: missingCells.slice(i, i + 150).map((cell) => {
          const loc = getLocationDetails(cell.centerLat, cell.centerLng);
          const distId = normalizeDistrictId(loc.district);
          return {
            id: cell.cellId,
            geometry: cell.geometry as unknown as Prisma.InputJsonValue,
            syncedAt,
            satellite: UNIFIED_BASELINE_SATELLITE_LABEL,
            detectionCount: 0,
            maxFrp: 0,
            severityScore: 0,
            severityBucket: 0,
            districtId: distId,
            districtName: loc.district,
            state: loc.state,
            centerLat: cell.centerLat,
            centerLng: cell.centerLng,
          };
        }),
        skipDuplicates: true,
      });
    }
  }

  // 3. Prune unreferenced non-canonical cells & reset inactive cells cleanly
  await prisma.gridCell.deleteMany({
    where: {
      id: { notIn: canonicalCellIds },
      incidents: { none: {} },
    },
  });

  await prisma.gridCell.updateMany({
    where: { id: { notIn: activeCellIds } },
    data: {
      syncedAt,
      detectionCount: 0,
      maxFrp: 0,
      severityScore: 0,
      severityBucket: 0,
      satellite: UNIFIED_BASELINE_SATELLITE_LABEL,
    },
  });

  // 4. Bulk-update active cells in ONE SQL statement without transferring GeoJSON geometry
  const detectionRows: Prisma.DetectionCreateManyInput[] = [];
  const activeCellUpdates = activeCells.map((cell) => {
    const loc = getLocationDetails(cell.centerLat, cell.centerLng);
    const distId = normalizeDistrictId(loc.district);
    const satSummary = formatUnifiedSectorSatellites(cell.detections);

    for (const d of cell.detections) {
      detectionRows.push({
        gridCellId: cell.cellId,
        latitude: d.latitude,
        longitude: d.longitude,
        frp: d.frp,
        confidenceNormalized: d.confidenceNormalized,
        satellite: d.satellite,
        acqDatetime: d.acqDatetime,
      });
    }

    return {
      id: cell.cellId,
      syncedAt: syncedAtIso,
      satellite: satSummary,
      detectionCount: cell.detectionCount,
      maxFrp: cell.maxFrp,
      severityScore: cell.severityScore,
      severityBucket: cell.severityBucket,
      districtId: distId,
      districtName: loc.district,
      state: loc.state,
      centerLat: cell.centerLat,
      centerLng: cell.centerLng,
    };
  });

  if (activeCellUpdates.length > 0) {
    await prisma.$executeRaw`
      UPDATE "GridCell" AS g
      SET
        "syncedAt" = v."syncedAt"::timestamptz,
        "satellite" = v."satellite",
        "detectionCount" = v."detectionCount",
        "maxFrp" = v."maxFrp",
        "severityScore" = v."severityScore",
        "severityBucket" = v."severityBucket",
        "districtId" = v."districtId",
        "districtName" = v."districtName",
        "state" = v."state",
        "centerLat" = v."centerLat",
        "centerLng" = v."centerLng"
      FROM jsonb_to_recordset(${JSON.stringify(activeCellUpdates)}::jsonb) AS v(
        "id" text,
        "syncedAt" text,
        "satellite" text,
        "detectionCount" int,
        "maxFrp" double precision,
        "severityScore" double precision,
        "severityBucket" int,
        "districtId" text,
        "districtName" text,
        "state" text,
        "centerLat" double precision,
        "centerLng" double precision
      )
      WHERE g."id" = v."id"
    `;
  }

  // 5. Replace child Detection rows in 1,000-row bulk chunks
  await prisma.detection.deleteMany({});
  const detChunkSize = 1000;
  for (let i = 0; i < detectionRows.length; i += detChunkSize) {
    await prisma.detection.createMany({
      data: detectionRows.slice(i, i + detChunkSize),
    });
  }

  return {
    districtCount: districtRows.length,
    userCount: userRows.length,
    savedCellsCount: activeCells.length,
    savedDetectionsCount: detectionRows.length,
  };
}
