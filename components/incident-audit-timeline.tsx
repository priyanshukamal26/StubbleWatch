// Shared Chronological Incident Audit Timeline Component
// Renders immutable IncidentStatusLog transitions, actor role badges, notes, and timestamps
// across Dashboard Drawer, Verification Workbench, Reports Queue, and Incident Detail views.

import { resolveActorRoleLabel } from "@/lib/auth";
import type { IncidentStatusLog } from "@/lib/incident-types";

interface IncidentAuditTimelineProps {
  logs?: IncidentStatusLog[] | null;
  fallbackCreatedAt?: string;
  fallbackActor?: string | null;
  maxHeightClass?: string;
  compact?: boolean;
}

function formatAuditTimestamp(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
}

function getRoleBadgeStyle(roleTag: string): string {
  const lower = roleTag.toLowerCase();
  if (lower.includes("central")) return "bg-[#FDF2EE] text-[#B85A3A] border-[#EAC3B5]";
  if (lower.includes("regional")) return "bg-[#F0EEE6] text-[#141413] border-[#DEDCD1]";
  if (lower.includes("observer") || lower.includes("unassigned")) {
    return "bg-[#FAF9F5] text-[#5E5D59] border-[#DEDCD1]";
  }
  return "bg-emerald-50 text-emerald-800 border-emerald-200";
}

export default function IncidentAuditTimeline({
  logs,
  fallbackCreatedAt,
  fallbackActor,
  maxHeightClass = "max-h-56",
  compact = false,
}: IncidentAuditTimelineProps) {
  const safeLogs = logs && logs.length > 0 ? logs : [];

  if (safeLogs.length === 0) {
    return (
      <div className="p-2.5 border border-[#E2DFD5] rounded-md bg-[#FAF9F5] text-[11px] text-[#5E5D59] font-sans">
        Initial dispatch recorded
        {fallbackCreatedAt ? ` on ${formatAuditTimestamp(fallbackCreatedAt)}` : ""}
        {fallbackActor ? ` • Assigned to ${fallbackActor}` : ""}. No subsequent transitions logged yet.
      </div>
    );
  }

  return (
    <ul className={`space-y-1.5 overflow-y-auto pr-0.5 ${maxHeightClass}`}>
      {safeLogs.map((log) => {
        const actorName = log.changedBy || fallbackActor || "District Authority";
        const roleTag = log.changedByRole || resolveActorRoleLabel(actorName);

        return (
          <li
            key={log.id}
            className={`${
              compact ? "p-2" : "p-2.5"
            } border border-[#E2DFD5] rounded-md bg-[#FAF9F5] flex flex-col gap-1 font-sans`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap font-mono text-[10px]">
              <span className="font-bold text-[#141413]">
                Status Change: {log.fromStatus} &rarr; {log.toStatus}
              </span>
              <span className="text-[#87867F]">{formatAuditTimestamp(log.changedAt)}</span>
            </div>

            {log.note && (
              <p className="text-[11px] text-[#5E5D59] leading-snug">
                <span className="font-semibold text-[#141413]">Note:</span> {log.note}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap text-[10px]">
              <span className="text-[#5E5D59] font-medium">
                Responder: <strong className="text-[#141413]">{actorName}</strong>
              </span>
              <span
                className={`px-1.5 py-0.2 border rounded-xs font-mono font-semibold text-[9px] uppercase ${getRoleBadgeStyle(
                  roleTag
                )}`}
              >
                {roleTag}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
