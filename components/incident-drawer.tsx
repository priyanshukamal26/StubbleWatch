"use client";

// Incident Assignment & Status Drawer
// Implements the officer assign -> review -> resolve workflow (SPEC FR-7, FR-8).
// Architecture reference: docs/ARCHITECTURE.md §3, §4
// Design reference: docs/FRONTEND_DESIGN.md §4, §6

import { useState, useEffect } from "react";
import type { DashboardGridCell } from "./grid-cell-layer";
import type { IncidentRecord } from "@/app/api/incidents/route";
import type { UserSession } from "@/lib/auth";

interface IncidentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCell: DashboardGridCell | null;
  currentUser: UserSession;
  onIncidentCreated?: (incident: IncidentRecord) => void;
  onIncidentUpdated?: (incident: IncidentRecord) => void;
}

const STATUS_PILL_CLASSES: Record<string, string> = {
  Pending: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  "Under Review": "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  Resolved: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
};

export default function IncidentDrawer({
  isOpen,
  onClose,
  selectedCell,
  currentUser,
  onIncidentCreated,
  onIncidentUpdated,
}: IncidentDrawerProps) {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [note, setNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Close drawer on Escape key press (a11y)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Fetch existing incidents for this district/officer
  useEffect(() => {
    if (!isOpen) return;

    async function loadIncidents() {
      try {
        setLoading(true);
        const res = await fetch("/api/incidents");
        if (res.ok) {
          const data = await res.json();
          setIncidents(data.incidents || []);
        }
      } catch (err) {
        console.error("Error loading incidents:", err);
      } finally {
        setLoading(false);
      }
    }

    loadIncidents();
  }, [isOpen]);

  if (!isOpen || !selectedCell) {
    return null;
  }

  // Find existing incident associated with this cell
  const cellIncident = incidents.find((inc) => inc.gridCellId === selectedCell.id);

  // Target district associated with this cell (in demo, map grid to district)
  // For demonstration: cell IDs below 60 are Ludhiana, 60-120 are Sangrur, others Punjab
  const cellNumber = parseInt(selectedCell.id.replace("grid-", ""), 10) || 0;
  const inferredDistrictId = cellNumber < 70 ? "dist-ludhiana" : "dist-sangrur";
  const inferredDistrictName = cellNumber < 70 ? "Ludhiana" : "Sangrur";

  // Error Matrix Scenarios 4 & 7: Check jurisdiction access
  const isUnassigned = currentUser.role === "officer" && !currentUser.districtId;
  const isCrossDistrict =
    currentUser.role === "officer" &&
    Boolean(currentUser.districtId) &&
    currentUser.districtId !== inferredDistrictId;

  // Create Incident handler
  const handleCreateIncident = async () => {
    setSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gridCellId: selectedCell.id,
          districtId: inferredDistrictId,
          assigneeId: currentUser.id,
          note: note.trim() || `Dispatched field inspection team to ${selectedCell.id} (${selectedCell.detectionCount} fires, peak ${selectedCell.maxFrp.toFixed(1)} MW FRP).`,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status} Error`);
      }

      setActionSuccess(`Incident ${data.incident.id} created successfully.`);
      setIncidents((prev) => [data.incident, ...prev]);
      onIncidentCreated?.(data.incident);
      setNote("");
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // Status transition handler (Pending -> Under Review -> Resolved)
  const handleUpdateStatus = async (incidentId: string, nextStatus: "Pending" | "Under Review" | "Resolved") => {
    setSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch(`/api/incidents/${incidentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          note: `Officer transitioned status to ${nextStatus}`,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status} Error`);
      }

      setActionSuccess(`Incident marked as ${nextStatus}.`);
      setIncidents((prev) =>
        prev.map((inc) => (inc.id === incidentId ? { ...inc, status: nextStatus, updatedAt: new Date().toISOString() } : inc))
      );
      onIncidentUpdated?.(data.incident);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Incident Management Drawer"
      className="fixed inset-0 z-50 overflow-hidden"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer Panel (slides from right on desktop, bottom sheet on mobile) */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] shadow-2xl flex flex-col justify-between">
          {/* Header */}
          <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                  Incident Workflow
                </span>
                <span className="text-[10px] rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-600 dark:text-slate-400">
                  {selectedCell.id}
                </span>
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {inferredDistrictName} District · Nodal Action
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Feedback Alerts */}
            {actionError && (
              <div
                role="alert"
                className="rounded-md bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 p-3 text-xs text-red-700 dark:text-red-300"
              >
                <div className="font-semibold mb-0.5">Action Denied (Security Constraint)</div>
                {actionError}
              </div>
            )}

            {actionSuccess && (
              <div
                role="status"
                className="rounded-md bg-green-50 dark:bg-green-950/60 border border-green-200 dark:border-green-900 p-3 text-xs text-green-700 dark:text-green-300"
              >
                {actionSuccess}
              </div>
            )}

            {/* Cell Observation Summary */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Satellite Sensor Telemetry
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white dark:bg-slate-800 p-2 rounded border border-[var(--border-subtle)]">
                  <span className="text-[10px] text-slate-500 block">Fire Count</span>
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {selectedCell.detectionCount}
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-800 p-2 rounded border border-[var(--border-subtle)]">
                  <span className="text-[10px] text-slate-500 block">Max FRP</span>
                  <span className="font-mono text-sm font-semibold text-semantic-danger">
                    {selectedCell.maxFrp.toFixed(1)} MW
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-800 p-2 rounded border border-[var(--border-subtle)]">
                  <span className="text-[10px] text-slate-500 block">Severity</span>
                  <span className="font-mono text-sm font-semibold text-brand-600">
                    {(selectedCell.severityScore * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Officer Context Badge */}
            <div className="rounded-md border border-[var(--border-subtle)] p-3 text-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase text-slate-500 block">Current Officer</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{currentUser.name}</span>
              </div>
              <span className="text-[10px] font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950 px-2 py-1 rounded">
                Scope: {currentUser.districtName || "All Districts"}
              </span>
            </div>

            {/* Existing Incident Workflow State */}
            {loading ? (
              <div className="flex items-center justify-center p-6 text-xs text-slate-500 animate-pulse">
                Checking district incident queue...
              </div>
            ) : cellIncident ? (
              <div className="rounded-lg border border-brand-200 dark:border-brand-900 bg-brand-50/50 dark:bg-brand-950/30 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-brand-900 dark:text-brand-200">
                    Active Incident: {cellIncident.id}
                  </span>
                  {/* Status Pill Component (FRONTEND_DESIGN §4) */}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      STATUS_PILL_CLASSES[cellIncident.status] || STATUS_PILL_CLASSES.Pending
                    }`}
                  >
                    {cellIncident.status}
                  </span>
                </div>

                <div className="text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-medium">Officer Notes: </span>
                  {cellIncident.note}
                </div>

                {/* State Transition Actions */}
                <div className="pt-2 border-t border-brand-200 dark:border-brand-900">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-2">
                    Update Workflow Status
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={submitting || isUnassigned || isCrossDistrict || cellIncident.status === "Pending"}
                      onClick={() => handleUpdateStatus(cellIncident.id, "Pending")}
                      className="px-2.5 py-1.5 rounded text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      Pending
                    </button>
                    <button
                      type="button"
                      disabled={submitting || isUnassigned || isCrossDistrict || cellIncident.status === "Under Review"}
                      onClick={() => handleUpdateStatus(cellIncident.id, "Under Review")}
                      className="px-2.5 py-1.5 rounded text-xs font-medium border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      Under Review
                    </button>
                    <button
                      type="button"
                      disabled={submitting || isUnassigned || isCrossDistrict || cellIncident.status === "Resolved"}
                      onClick={() => handleUpdateStatus(cellIncident.id, "Resolved")}
                      className="px-2.5 py-1.5 rounded text-xs font-medium border border-green-300 dark:border-green-700 text-green-800 dark:text-green-300 hover:bg-green-50 dark:hover:bg-green-950 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      Resolve
                    </button>
                  </div>
                  {(isUnassigned || isCrossDistrict) && (
                    <p className="mt-2 text-[10px] text-amber-700 dark:text-amber-300">
                      Status modification disabled: {isUnassigned ? "Unassigned district jurisdiction" : `Restricted to ${inferredDistrictName} officer`}.
                    </p>
                  )}
                </div>
              </div>
            ) : isUnassigned ? (
              /* Scenario 4: User has no district assigned */
              <div className="rounded-md border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                <span className="flex items-center gap-1.5 font-semibold">
                  <span>ℹ️</span> Read-Only Observer Mode (Scenario 4)
                </span>
                <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                  You are signed in as an unassigned state observer without a specific district jurisdiction. You have full read access to monitor satellite detections, but incident creation and team dispatching are disabled.
                </p>
                <div className="pt-1">
                  <span className="inline-block text-[10px] font-mono bg-white dark:bg-amber-900/40 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800">
                    Resolution: Regional Administrator must assign a district ID
                  </span>
                </div>
              </div>
            ) : isCrossDistrict ? (
              /* Scenario 7: Officer tries cross-district action */
              <div className="space-y-3">
                <div className="rounded-md border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-900 dark:text-red-200 space-y-1">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span>🛑</span> Cross-District Boundary Restriction (SPEC FR-7)
                  </span>
                  <p className="text-[11px] text-red-800 dark:text-red-300">
                    This cell belongs to <strong>{inferredDistrictName}</strong> district. As the <strong>{currentUser.districtName}</strong> district officer, your dispatch jurisdiction is strictly restricted to your territory.
                  </p>
                </div>
                <button
                  type="button"
                  disabled
                  className="w-full rounded-md bg-slate-200 dark:bg-slate-800 py-2.5 text-xs font-medium text-slate-500 cursor-not-allowed border border-slate-300 dark:border-slate-700"
                >
                  Dispatch Restricted to {inferredDistrictName} Officer
                </button>
              </div>
            ) : (
              /* Create Incident Form */
              <div className="space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Dispatch Field Inspection Team
                </div>

                <div>
                  <label htmlFor="note" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Inspection Order Directives
                  </label>
                  <textarea
                    id="note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Enter dispatch notes (e.g. notify village sarpanch, coordinate fire tender)..."
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs text-[var(--text-primary)] shadow-xs focus:border-brand-500 focus:outline-hidden focus:ring-1 focus:ring-brand-500"
                  />
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCreateIncident}
                  className="w-full rounded-md bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-brand-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting ? "Creating Incident..." : "Create & Dispatch Incident"}
                </button>
              </div>
            )}

            {/* Security Demonstration Info Box */}
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-0.5">
                Cross-District Security Rule (FR-7)
              </span>
              If this cell belongs to Sangrur and you are signed in as the Ludhiana Officer, clicking dispatch will trigger an authorized server-side denial (<code className="text-red-600">403 Forbidden</code>).
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-1.5 text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-slate-100 dark:hover:bg-slate-800 text-[var(--text-secondary)] transition-colors cursor-pointer"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
