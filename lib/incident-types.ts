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
