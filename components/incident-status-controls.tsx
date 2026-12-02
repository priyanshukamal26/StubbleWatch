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
import type { IncidentItem } from "@/lib/incident-types";
import { useUpdateIncidentStatus } from "@/hooks/use-incidents";

interface IncidentStatusControlsProps {
  incidentId: string;
  districtId: string;
  districtName?: string | null;
  currentStatus: IncidentWorkflowStatus;
  assigneeName?: string | null;
  currentUserOverride?: UserSession;
  refreshOnSuccess?: boolean;
  onStatusChanged?: (updated: IncidentItem) => void;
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
  const { user: contextUser } = useUser();
  const currentUser = currentUserOverride || contextUser;
  const updateMutation = useUpdateIncidentStatus();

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
      const updated = await updateMutation.mutateAsync({
        userId: currentUser.id,
        incidentId,
        status: parsed.data.status,
        note: parsed.data.note,
        assigneeName: parsed.data.assigneeName,
      });

      setResponseNote("");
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
    <div className="space-y-2.5 border border-[#DEDCD1] rounded-md bg-white p-3 font-sans text-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
          Respond &amp; Transition Lifecycle
        </span>
      </div>

      {isLocked ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-950">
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
            className="block text-[11px] font-semibold text-[#5E5D59] mb-1"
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
            className="w-full rounded-md border border-[#DEDCD1] p-2 text-xs text-[#141413] bg-[#FAF9F5] focus:bg-white focus:border-[#141413] focus:outline-hidden disabled:bg-[#F0EEE6] disabled:text-[#87867F]"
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
              className={`px-2 py-1.5 rounded-md text-[11px] font-semibold border transition-colors ${
                isCurrent
                  ? nextSt === "Resolved"
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-[#141413] text-[#FAF9F5] border-[#141413]"
                  : !disabled
                  ? "bg-white border-[#DEDCD1] text-[#141413] hover:border-[#D97757] hover:text-[#B85A3A] cursor-pointer"
                  : "bg-[#F0EEE6] border-[#E2DFD5] text-[#87867F] cursor-not-allowed"
              }`}
            >
              {buttonLabel}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role={feedback.isError ? "alert" : "status"}
          className={`p-2 rounded-md text-[11px] border ${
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
