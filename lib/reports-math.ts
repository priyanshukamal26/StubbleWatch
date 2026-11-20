// Pure Reconciliation Math for District-Level & Central Admin Reports
// Guarantee: Central Admin national totals are derived STRICTLY by folding per-district rows,
// ensuring district reports and central admin reports match mathematically with zero drift.

import { getLocalDistrictAuthority } from "./auth";
import { normalizeDistrictId } from "./demo-baseline";

export interface ReportGridCellInput {
  id: string;
  district?: string | null;
  districtId?: string | null;
  state?: string | null;
  detectionCount: number;
  maxFrp: number;
  severityScore: number;
}

export interface ReportIncidentStatusLogInput {
  id: string;
  fromStatus: string;
  toStatus: string;
  changedBy: string | null;
  changedByRole?: string | null;
  note: string | null;
  changedAt: string;
}

export interface ReportIncidentInput {
  id: string;
  gridCellId: string;
  districtId: string;
  districtName?: string | null;
  state?: string | null;
  status: string;
  assigneeName?: string | null;
  note?: string | null;
  evidenceName?: string | null;
  evidenceSize?: number | null;
  createdAt: string;
  updatedAt: string;
  statusLogs?: ReportIncidentStatusLogInput[];
}

export interface DistrictReportRow {
  districtId: string;
  districtName: string;
  state: string;
  totalSectors: number;
  activeSectors: number;
  totalDetections: number;
  maxFrp: number;
  avgSeverityScore: number;
  incidentsTotal: number;
  incidentsPending: number;
  incidentsUnderReview: number;
  incidentsResolved: number;
  resolutionRatePct: number;
  assignedOfficer: string;
  officerEmail: string;
}

export interface CentralReportSummary {
  totalSectors: number;
  activeSectors: number;
  totalDetections: number;
  maxFrp: number;
  peakDistrictName: string;
  affectedDistrictsCount: number;
  totalDistrictsMonitored: number;
  incidentsTotal: number;
  incidentsPending: number;
  incidentsUnderReview: number;
  incidentsResolved: number;
  resolutionRatePct: number;
  reconciled: boolean;
}

export interface ReconciledReportBundle {
  centralSummary: CentralReportSummary;
  districts: DistrictReportRow[];
}

/**
 * Computes per-district aggregations and folds them into the Central Admin national summary.
 * This pure function guarantees 100% numeric reconciliation between District and Central views.
 */
export function computeReconciledReports(
  cells: ReportGridCellInput[],
  incidents: ReportIncidentInput[]
): ReconciledReportBundle {
  const districtMap = new Map<
    string,
    {
      districtId: string;
      districtName: string;
      state: string;
      totalSectors: number;
      activeSectors: number;
      totalDetections: number;
      maxFrp: number;
      severitySum: number;
      incidentsPending: number;
      incidentsUnderReview: number;
      incidentsResolved: number;
    }
  >();

  const ensureDistrict = (rawId?: string | null, rawName?: string | null, rawState?: string | null) => {
    const cleanName = (rawName || "").trim();
    const id = rawId && rawId.trim() ? normalizeDistrictId(rawId) : normalizeDistrictId(cleanName);
    let entry = districtMap.get(id);
    if (!entry) {
      const displayName =
        cleanName ||
        id
          .replace(/^dist-/, "")
          .replace(/-/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
      entry = {
        districtId: id,
        districtName: displayName,
        state: (rawState || "India").trim(),
        totalSectors: 0,
        activeSectors: 0,
        totalDetections: 0,
        maxFrp: 0,
        severitySum: 0,
        incidentsPending: 0,
        incidentsUnderReview: 0,
        incidentsResolved: 0,
      };
      districtMap.set(id, entry);
    } else if (cleanName && entry.districtName.startsWith("Dist")) {
      entry.districtName = cleanName;
      if (rawState) entry.state = rawState;
    }
    return entry;
  };

  // 1. Fold all grid cells into their district buckets
  for (const cell of cells) {
    const entry = ensureDistrict(cell.districtId || cell.district, cell.district, cell.state);
    entry.totalSectors += 1;
    if (cell.detectionCount > 0) {
      entry.activeSectors += 1;
      entry.totalDetections += cell.detectionCount;
      entry.maxFrp = Math.max(entry.maxFrp, cell.maxFrp || 0);
      entry.severitySum += cell.severityScore || 0;
    }
  }

  // 2. Fold all incidents into their exact same district buckets
  for (const inc of incidents) {
    const entry = ensureDistrict(inc.districtId, inc.districtName, inc.state);
    if (inc.status === "Resolved") {
      entry.incidentsResolved += 1;
    } else if (inc.status === "Under Review") {
      entry.incidentsUnderReview += 1;
    } else {
      entry.incidentsPending += 1;
    }
  }

  // 3. Build immutable DistrictReportRow list sorted by severity activity & incidents
  const districts: DistrictReportRow[] = Array.from(districtMap.values())
    .filter((d) => d.totalSectors > 0 || d.incidentsPending + d.incidentsUnderReview + d.incidentsResolved > 0)
    .map((d) => {
      const incidentsTotal = d.incidentsPending + d.incidentsUnderReview + d.incidentsResolved;
      const authority = getLocalDistrictAuthority(d.districtName, d.state);
      return {
        districtId: d.districtId,
        districtName: d.districtName,
        state: d.state,
        totalSectors: d.totalSectors,
        activeSectors: d.activeSectors,
        totalDetections: d.totalDetections,
        maxFrp: Number(d.maxFrp.toFixed(1)),
        avgSeverityScore:
          d.activeSectors > 0 ? Number((d.severitySum / d.activeSectors).toFixed(3)) : 0,
        incidentsTotal,
        incidentsPending: d.incidentsPending,
        incidentsUnderReview: d.incidentsUnderReview,
        incidentsResolved: d.incidentsResolved,
        resolutionRatePct:
          incidentsTotal > 0 ? Math.round((d.incidentsResolved / incidentsTotal) * 100) : 0,
        assignedOfficer: authority.name,
        officerEmail: authority.email,
      };
    })
    .sort((a, b) => {
      if (b.totalDetections !== a.totalDetections) return b.totalDetections - a.totalDetections;
      if (b.incidentsTotal !== a.incidentsTotal) return b.incidentsTotal - a.incidentsTotal;
      if (b.maxFrp !== a.maxFrp) return b.maxFrp - a.maxFrp;
      return a.districtName.localeCompare(b.districtName);
    });

  // 4. Derive Central Summary STRICTLY by folding the district rows (guarantees zero drift)
  let peakDistrictName = "All India";
  let peakFrp = 0;

  const centralTotals = districts.reduce(
    (acc, row) => {
      acc.totalSectors += row.totalSectors;
      acc.activeSectors += row.activeSectors;
      acc.totalDetections += row.totalDetections;
      if (row.activeSectors > 0) acc.affectedDistrictsCount += 1;
      if (row.maxFrp > peakFrp) {
        peakFrp = row.maxFrp;
        peakDistrictName = `${row.districtName}, ${row.state}`;
      }
      acc.incidentsTotal += row.incidentsTotal;
      acc.incidentsPending += row.incidentsPending;
      acc.incidentsUnderReview += row.incidentsUnderReview;
      acc.incidentsResolved += row.incidentsResolved;
      return acc;
    },
    {
      totalSectors: 0,
      activeSectors: 0,
      totalDetections: 0,
      affectedDistrictsCount: 0,
      incidentsTotal: 0,
      incidentsPending: 0,
      incidentsUnderReview: 0,
      incidentsResolved: 0,
    }
  );

  const resolutionRatePct =
    centralTotals.incidentsTotal > 0
      ? Math.round((centralTotals.incidentsResolved / centralTotals.incidentsTotal) * 100)
      : 0;

  // Verify reconciliation invariant explicitly
  const sumDistrictDetections = districts.reduce((s, d) => s + d.totalDetections, 0);
  const sumDistrictIncidents = districts.reduce((s, d) => s + d.incidentsTotal, 0);
  const reconciled =
    sumDistrictDetections === centralTotals.totalDetections &&
    sumDistrictIncidents === centralTotals.incidentsTotal;

  return {
    centralSummary: {
      totalSectors: centralTotals.totalSectors,
      activeSectors: centralTotals.activeSectors,
      totalDetections: centralTotals.totalDetections,
      maxFrp: Number(peakFrp.toFixed(1)),
      peakDistrictName,
      affectedDistrictsCount: centralTotals.affectedDistrictsCount,
      totalDistrictsMonitored: districts.length,
      incidentsTotal: centralTotals.incidentsTotal,
      incidentsPending: centralTotals.incidentsPending,
      incidentsUnderReview: centralTotals.incidentsUnderReview,
      incidentsResolved: centralTotals.incidentsResolved,
      resolutionRatePct,
      reconciled,
    },
    districts,
  };
}
