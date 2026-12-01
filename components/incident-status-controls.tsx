"use client";

// Shared Incident Workflow Response & Status Transition Controls
// Enforces state-machine rules (Pending -> Under Review -> Resolved), Central Admin audit-reopen power,
// district scoping (SEC-1), and mandatory custom response notes across Drawer, Workbench, and Incident Modals.

import { useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import {
  canModifyIncidents,
  isCentralAdmin,
  isReadOnlyUser,
  validateDistrictAccess,
  validateWorkflowTransition,
  type IncidentWorkflowStatus,
  type UserSession,
} from "@/lib/auth";
import { IncidentStatusUpdateSchema } from "@/lib/schemas";
import { useUser } from "@/lib/user-context";
import { useAppDispatch } from "@/lib/store";
import {
  updateIncidentStatusThunk,
  type ReduxIncidentItem,
} from "@/lib/incidents-slice";
import { useIncidents } from "@/hooks/use-incidents";

interface IncidentStatusControlsProps {
  incidentId: string;
  districtId: string;
  districtName?: string | null;
  currentStatus: IncidentWorkflowStatus;
  assigneeName?: string | null;
  currentUserOverride?: UserSession;
  refreshOnSuccess?: boolean;
  onStatusChanged?: (updated: ReduxIncidentItem) => void;
  onOptimisticStatus?: (nextStatus: IncidentWorkflowStatus) => void;
}

const WORKFLOW_STAGES: readonly IncidentWorkflowStatus[] = [
  "Pending",
  "Under Review",
  "Resolved",
];

export default function IncidentStatusControls({
  incidentId,
  districtId,
  districtName,
  currentStatus,
  assigneeName,
  currentUserOverride,
  refreshOnSuccess = false,
  onStatusChanged,
  onOptimisticStatus,
}: IncidentStatusControlsProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user: contextUser } = useUser();
  const currentUser = currentUserOverride || contextUser;
  const { invalidateIncidents } = useIncidents(currentUser.id);

  const [responseNote, setResponseNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  const readOnly = isReadOnlyUser(currentUser) || !canModifyIncidents(currentUser);
  const inJurisdiction = validateDistrictAccess(currentUser, districtId);
  const isLocked = readOnly || !inJurisdiction;
  const adminUser = isCentralAdmin(currentUser);

  const handleTransition = async (nextStatus: IncidentWorkflowStatus) => {
    setFeedback(null);

    if (isLocked) {
      setFeedback({
        text: readOnly
          ? "Read-only mode: Observer and unassigned accounts cannot respond or update cases."
          : `SEC-1 Restriction: Restricted to ${districtName || districtId} Officer or Central Command.`,
        isError: true,
      });
      return;
    }

    const wfCheck = validateWorkflowTransition(currentStatus, nextStatus, currentUser);
    if (!wfCheck.allowed) {
      setFeedback({
        text: wfCheck.reason || "Workflow transition denied.",
        isError: true,
      });
      return;
    }

    const effectiveNote =
      responseNote.trim() ||
      (nextStatus === "Under Review" && currentStatus === "Resolved"
        ? `Reopened for central compliance re-audit by ${currentUser.name}.`
        : nextStatus === "Under Review"
        ? `Field inspection & verification initiated by ${currentUser.name}.`
        : nextStatus === "Resolved"
        ? `Field containment verified and closed by ${currentUser.name}.`
        : `Returned to Pending dispatch queue by ${currentUser.name}.`);

    const parsed = IncidentStatusUpdateSchema.safeParse({
      status: nextStatus,
      note: effectiveNote,
      assigneeName: assigneeName || undefined,
    });

    if (!parsed.success) {
      setFeedback({
        text: parsed.error.issues[0]?.message || "Invalid response note.",
        isError: true,
      });
      return;
    }

    setSubmitting(true);
    if (onOptimisticStatus) {
      startTransition(() => {
        onOptimisticStatus(nextStatus);
      });
    }

    try {
      const updated = await dispatch(
        updateIncidentStatusThunk({
          userId: currentUser.id,
          incidentId,
          status: parsed.data.status,
          note: parsed.data.note,
          assigneeName: parsed.data.assigneeName,
        })
      ).unwrap();

      setResponseNote("");
      invalidateIncidents();
      setFeedback({
        text: `${incidentId} moved ${currentStatus} -> ${updated.status} and recorded in audit trail.`,
        isError: false,
      });
      onStatusChanged?.(updated);
      if (refreshOnSuccess) {
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        text: (err as Error).message || "Failed to update incident status.",
        isError: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-2.5 border border-slate-200 rounded-xs bg-white p-3 font-sans text-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
          Respond &amp; Transition Lifecycle
        </span>
        <span className="text-[10px] font-mono text-slate-500">
          {adminUser ? "Admin Audit Authority" : inJurisdiction ? "Officer Authority" : "Read-Only Lock"}
        </span>
      </div>

      {isLocked ? (
        <div className="rounded-xs border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-950">
          {readOnly ? (
            <span>
              <strong>Read-Only Account:</strong> {currentUser.name} ({currentUser.roleLabel}) can inspect audit logs but cannot dispatch or transition incidents (HTTP 403 enforced).
            </span>
          ) : (
            <span>
              <strong>SEC-1 Jurisdiction Lock:</strong> Case belongs to{" "}
              <strong>{districtName || districtId}</strong>. Signed in as{" "}
              <strong>{currentUser.districtName}</strong> authority.
            </span>
          )}
        </div>
      ) : (
        <div>
          <label
            htmlFor={`response-note-${incidentId}`}
            className="block text-[11px] font-semibold text-slate-700 mb-1"
          >
            Response / Field Action Note
          </label>
          <textarea
            id={`response-note-${incidentId}`}
            rows={2}
            value={responseNote}
            onChange={(e) => setResponseNote(e.target.value)}
            placeholder={
              currentStatus === "Pending"
                ? "Log inspection start or escalation note (optional default if left blank)..."
                : currentStatus === "Under Review"
                ? "Log verification findings, challan/containment outcome, or escalation..."
                : adminUser
                ? "Provide central audit reason to reopen this Resolved incident..."
                : "Resolved — audit reopening reserved for Central Command."
            }
            disabled={submitting || (currentStatus === "Resolved" && !adminUser)}
            className="w-full rounded-xs border border-slate-300 p-2 text-xs text-slate-900 bg-white focus:border-[#1F7A74] focus:outline-hidden disabled:bg-slate-50 disabled:text-slate-500"
          />
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {WORKFLOW_STAGES.map((nextSt) => {
          const isCurrent = currentStatus === nextSt;
          const wf = validateWorkflowTransition(currentStatus, nextSt, currentUser);
          const disabled = submitting || isLocked || !wf.allowed;

          let buttonLabel: string = nextSt;
          if (currentStatus === "Resolved" && nextSt === "Under Review") {
            buttonLabel = adminUser ? "Reopen Audit" : "Admin Reopen";
          } else if (nextSt === "Resolved") {
            buttonLabel = "Mark Resolved";
          }

          return (
            <button
              key={nextSt}
              type="button"
              disabled={disabled}
              title={isCurrent ? `Currently ${nextSt}` : wf.reason || `Transition to ${nextSt}`}
              onClick={() => handleTransition(nextSt)}
              className={`px-2 py-1.5 rounded-xs text-[11px] font-semibold border transition-colors ${
                isCurrent
                  ? nextSt === "Resolved"
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-slate-900 text-white border-slate-900"
                  : !disabled
                  ? "bg-white border-slate-300 text-slate-800 hover:border-[#1F7A74] hover:text-[#1F7A74] cursor-pointer"
                  : "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              {buttonLabel}
            </button>
          );
        })}
      </div>

      {/* Explicit State-Machine Guidance */}
      {!isLocked && (
        <p className="text-[10px] text-slate-500 leading-tight">
          {currentStatus === "Pending" &&
            "Workflow guard: Move to 'Under Review' before marking Resolved."}
          {currentStatus === "Under Review" &&
            "Active field review: Mark Resolved after verification, or return to Pending."}
          {currentStatus === "Resolved" &&
            (adminUser
              ? "Central Command privilege: Reopen to 'Under Review' if field verification is disputed."
              : "Closed case: Only Central Command / Regional Admin can reopen Resolved cases.")}
        </p>
      )}

      {feedback && (
        <div
          role={feedback.isError ? "alert" : "status"}
          className={`p-2 rounded-xs text-[11px] border ${
            feedback.isError
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
}
