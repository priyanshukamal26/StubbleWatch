// Shared Incident Types & Pure Workflow Helpers
// Zero runtime dependencies so both client hooks and standalone unit tests can import cleanly.

import { normalizeDistrictId } from "./demo-baseline";

export interface IncidentStatusLog {
  id: string;
  fromStatus: string;
  toStatus: string;
  changedBy: string | null;
  changedByRole?: string | null;
  note: string | null;
  changedAt: string;
}

export interface IncidentItem {
  id: string;
  gridCellId: string;
  detectionId: string | null;
  assigneeId: string | null;
  assigneeName?: string;
  districtId: string;
  districtName?: string;
  state?: string;
  status: "Pending" | "Under Review" | "Resolved";
  note: string | null;
  evidenceName?: string | null;
  evidenceSize?: number | null;
  createdAt: string;
  updatedAt: string;
  statusLogs?: IncidentStatusLog[];
}

export function computeIncidentStatusCounts(items: IncidentItem[]) {
  let pending = 0;
  let underReview = 0;
  let resolved = 0;
  for (const item of items) {
    if (item.status === "Resolved") resolved++;
    else if (item.status === "Under Review") underReview++;
    else pending++;
  }
  return {
    total: items.length,
    pending,
    underReview,
    resolved,
  };
}

export function filterIncidentsByDistrict(
  items: IncidentItem[],
  districtId?: string | null
): IncidentItem[] {
  if (!districtId || districtId === "all") return items;
  const norm = normalizeDistrictId(districtId);
  return items.filter((item) => normalizeDistrictId(item.districtId) === norm);
}

export type SectorCaseFilter = "All" | "Open" | "Resolved";

export function filterSectorIncidents(
  items: IncidentItem[],
  filter: SectorCaseFilter
): IncidentItem[] {
  if (filter === "Open") {
    return items.filter((i) => i.status === "Pending" || i.status === "Under Review");
  }
  if (filter === "Resolved") {
    return items.filter((i) => i.status === "Resolved");
  }
  return items;
}

export interface SectorAuditLogEntry {
  id: string;
  incidentId: string;
  incidentStatus: IncidentItem["status"];
  fromStatus: string;
  toStatus: string;
  changedBy: string | null;
  changedByRole?: string | null;
  note: string | null;
  changedAt: string;
}

/**
 * Flattens all status logs across every incident in a sector into a single
 * reverse-chronological timeline so government officers can audit sector history
 * across multiple cases in one place.
 */
export function buildSectorHistoryFeed(items: IncidentItem[]): SectorAuditLogEntry[] {
  const entries: SectorAuditLogEntry[] = [];

  for (const inc of items) {
    if (inc.statusLogs && inc.statusLogs.length > 0) {
      for (const log of inc.statusLogs) {
        entries.push({
          id: `${inc.id}-${log.id}`,
          incidentId: inc.id,
          incidentStatus: inc.status,
          fromStatus: log.fromStatus,
          toStatus: log.toStatus,
          changedBy: log.changedBy || inc.assigneeName || "District Authority",
          changedByRole: log.changedByRole,
          note: log.note,
          changedAt: log.changedAt,
        });
      }
    } else {
      entries.push({
        id: `${inc.id}-created`,
        incidentId: inc.id,
        incidentStatus: inc.status,
        fromStatus: "New",
        toStatus: inc.status,
        changedBy: inc.assigneeName || "District Authority",
        changedByRole: null,
        note: inc.note,
        changedAt: inc.createdAt,
      });
    }
  }

  return entries.sort(
    (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
  );
}
