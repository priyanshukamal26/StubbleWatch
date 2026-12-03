// Server-Rendered Incident Detail & Audit Log Dossier (/reports/incident/[id])

import Link from "next/link";
import { getIncidentById } from "@/lib/monitoring-data";
import { getServerSession } from "@/lib/server-auth";
import { canViewAllDistricts, validateDistrictAccess } from "@/lib/auth";
import IncidentStatusBadge from "./incident-status-badge";
import IncidentAuditTimeline from "./incident-audit-timeline";
import IncidentStatusControls from "./incident-status-controls";

export async function IncidentDetailContent({
  incidentId,
}: {
  incidentId: string;
}) {
  const [session, result] = await Promise.all([
    getServerSession(),
    getIncidentById(incidentId),
  ]);

  if (!result.incident) {
    return (
      <div className="p-4 border border-[#DEDCD1] bg-[#FAF9F5] rounded-md text-xs space-y-2">
        <div className="font-bold text-[#141413]">Incident Not Found</div>
        <p className="text-[#5E5D59]">
          No incident exists matching ID <code>{incidentId}</code>.
        </p>
      </div>
    );
  }

  const inc = result.incident;

  if (
    session &&
    !canViewAllDistricts(session) &&
    !validateDistrictAccess(session, inc.districtId)
  ) {
    return (
      <div
        role="alert"
        className="p-5 border border-red-300 bg-red-50 rounded-md text-xs text-red-900 space-y-2"
      >
        <div className="font-mono font-bold uppercase tracking-wider">
          403 Forbidden &bull; Cross-District Access Blocked (SEC-1)
        </div>
        <p>
          Authenticated as <strong>{session.name}</strong> ({session.districtName}).
          Incidents belonging to <strong>{inc.districtName}</strong> cannot be inspected across district boundaries.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2DFD5] pb-3">
        <div>
          <div className="font-mono text-[11px] text-[#87867F]">
            Source: {result.source} &bull; Sector {inc.gridCellId.toUpperCase()}
          </div>
          <h2 className="text-lg font-bold text-[#141413] mt-0.5">
            Incident ID: {inc.id} &mdash; {inc.districtName}, {inc.state}
          </h2>
        </div>
        <IncidentStatusBadge status={inc.status} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 bg-[#FAF9F5] border border-[#E2DFD5] rounded-md">
          <span className="text-[10px] uppercase tracking-[0.08em] text-[#87867F] font-semibold block">
            Assigned Authority
          </span>
          <span className="text-xs font-bold text-[#141413]">{inc.assigneeName}</span>
        </div>
        <div className="p-3 bg-[#FAF9F5] border border-[#E2DFD5] rounded-md">
          <span className="text-[10px] uppercase tracking-[0.08em] text-[#87867F] font-semibold block">
            Jurisdiction ID
          </span>
          <span className="text-xs font-mono font-semibold text-[#141413]">{inc.districtId}</span>
        </div>
      </div>

      <div className="p-3.5 border border-[#DEDCD1] rounded-md bg-white space-y-1.5">
        <span className="text-[10px] uppercase tracking-[0.08em] text-[#87867F] font-semibold block">
          Field Inspection Notes
        </span>
        <p className="text-[#141413] leading-relaxed">{inc.note || "No notes logged."}</p>
        {inc.evidenceName && (
          <div className="pt-2 text-[11px] font-mono text-[#B85A3A]">
            Evidence Attachment: {inc.evidenceName}{" "}
            {inc.evidenceSize ? `(${Math.round(inc.evidenceSize / 1024)} KB)` : ""}
          </div>
        )}
      </div>

      {/* Live RBAC-Enforced Response & Status Transition Controls */}
      <IncidentStatusControls
        incidentId={inc.id}
        districtId={inc.districtId}
        districtName={inc.districtName}
        currentStatus={inc.status}
        assigneeName={inc.assigneeName}
        currentUserOverride={session ?? undefined}
        refreshOnSuccess={true}
      />

      {/* Full Audit Timeline (IncidentStatusLog - SPEC FR-8) */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
          Incident History ({inc.statusLogs?.length || 0})
        </h3>
        <IncidentAuditTimeline
          logs={inc.statusLogs}
          fallbackCreatedAt={inc.createdAt}
          fallbackActor={inc.assigneeName}
          maxHeightClass="max-h-64"
        />
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[#E2DFD5]">
        <Link
          href={`/reports?district=${encodeURIComponent(inc.districtId)}`}
          className="text-xs font-semibold text-[#B85A3A] hover:underline"
        >
          View {inc.districtName} in Reports &rarr;
        </Link>
        <Link
          href="/reports"
          className="text-xs font-semibold text-[#5E5D59] hover:text-[#141413]"
        >
          &larr; Back to Reports Ledger
        </Link>
      </div>
    </div>
  );
}
