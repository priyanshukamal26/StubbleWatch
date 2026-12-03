"use client";

// SYLLABUS: Forms, Server Actions, Zod Validation, Optimistic UI, & Custom Hooks
// Implements SPEC FR-4 (cell detection list), FR-7 (district scoping), FR-8 (status transitions & audit history).

import { useState, useEffect, useMemo, useOptimistic } from "react";
import Link from "next/link";
import type { DashboardGridCell } from "./grid-cell-layer";
import type { IncidentRecord } from "@/app/api/incidents/route";
import {
  validateDistrictAccess,
  getLocalDistrictAuthority,
  isReadOnlyUser,
  canModifyIncidents,
  resolveActorRoleLabel,
  type UserSession,
} from "@/lib/auth";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import {
  buildSectorHistoryFeed,
  filterSectorIncidents,
  type SectorCaseFilter,
} from "@/lib/incident-types";
import { EvidenceFileSchema, IncidentCreateSchema } from "@/lib/schemas";
import { useCellDetections } from "@/hooks/use-grid-data";
import { useCreateIncident, useIncidents } from "@/hooks/use-incidents";
import IncidentStatusBadge from "./incident-status-badge";
import IncidentStatusControls from "./incident-status-controls";
import IncidentAuditTimeline from "./incident-audit-timeline";

interface IncidentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCell: DashboardGridCell | null;
  initialIncidentId?: string | null;
  currentUser: UserSession;
  onIncidentCreated?: (incident: IncidentRecord) => void;
  onIncidentUpdated?: (incident: IncidentRecord) => void;
}

export default function IncidentDrawer({
  isOpen,
  onClose,
  selectedCell,
  initialIncidentId,
  currentUser,
  onIncidentCreated,
  onIncidentUpdated,
}: IncidentDrawerProps) {
  const incidentsQuery = useIncidents(currentUser.id);
  const createIncidentMutation = useCreateIncident();
  const allIncidents = useMemo(
    () => incidentsQuery.data?.incidents || [],
    [incidentsQuery.data?.incidents]
  );
  const detectionsQuery = useCellDetections(isOpen ? selectedCell?.id : null);

  const [note, setNote] = useState("");
  const [clientNoteError, setClientNoteError] = useState<string | null>(null);
  const [evidenceFile, setEvidenceFile] = useState<{ name: string; size: number; type: string } | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<{
    status: "idle" | "success" | "error";
    message?: string;
  }>({ status: "idle" });
  const [selectionState, setSelectionState] = useState<{
    cellId: string | null;
    incidentId: string | null;
    createMode: boolean;
  }>({ cellId: null, incidentId: null, createMode: false });
  const [sectorCaseFilter, setSectorCaseFilter] = useState<SectorCaseFilter>("All");
  const [drawerTab, setDrawerTab] = useState<"case" | "sector_history">("case");

  // Close drawer on Escape key press (a11y)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const activeCellKey = selectedCell?.id || null;
  const createMode =
    selectionState.cellId === activeCellKey ? selectionState.createMode : false;
  const selectedIncidentId =
    selectionState.cellId === activeCellKey
      ? selectionState.incidentId
      : initialIncidentId || null;

  // Strict gridCellId matching (zero cross-sector district fallback collision)
  const sectorIncidents = useMemo(() => {
    if (!selectedCell) return [];
    const matches = allIncidents.filter(
      (inc) => inc.gridCellId.toLowerCase() === selectedCell.id.toLowerCase()
    );
    const rank = { Pending: 0, "Under Review": 1, Resolved: 2 } as const;
    return [...matches].sort((a, b) => {
      const rDiff = rank[a.status] - rank[b.status];
      if (rDiff !== 0) return rDiff;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [allIncidents, selectedCell]);

  const filteredSectorIncidents = useMemo(
    () => filterSectorIncidents(sectorIncidents, sectorCaseFilter),
    [sectorIncidents, sectorCaseFilter]
  );

  const sectorHistoryFeed = useMemo(
    () => buildSectorHistoryFeed(sectorIncidents),
    [sectorIncidents]
  );

  const cellIncident = useMemo(() => {
    if (sectorIncidents.length === 0) return undefined;
    if (selectedIncidentId) {
      const chosen = sectorIncidents.find((i) => i.id === selectedIncidentId);
      if (chosen) return chosen;
    }
    return sectorIncidents[0];
  }, [sectorIncidents, selectedIncidentId]);

  // SYLLABUS: Optimistic UI Updates -> React 19 useOptimistic
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(
    cellIncident?.status || "Pending",
    (_current, next: "Pending" | "Under Review" | "Resolved") => next
  );

  if (!isOpen || !selectedCell) {
    return null;
  }

  const districtName = selectedCell.district || "Sangrur";
  const stateName = selectedCell.state || "Punjab";
  const effectiveDistrictId =
    selectedCell.districtId || normalizeDistrictId(districtName);
  const localAuthority = getLocalDistrictAuthority(districtName, stateName);

  const readOnly = isReadOnlyUser(currentUser) || !canModifyIncidents(currentUser);
  const hasAccess = validateDistrictAccess(currentUser, effectiveDistrictId);
  const isCrossDistrict = !readOnly && !hasAccess;
  const canDispatchHere = !readOnly && hasAccess;

  // Unified API dispatch handler (POST /api/incidents) with Zod & Evidence validation
  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitState({ status: "idle" });
    setClientNoteError(null);
    setEvidenceError(null);

    if (evidenceFile) {
      const fileValidation = EvidenceFileSchema.safeParse(evidenceFile);
      if (!fileValidation.success) {
        setEvidenceError(fileValidation.error.issues[0]?.message || "Invalid evidence file.");
        return;
      }
    }

    const check = IncidentCreateSchema.safeParse({
      gridCellId: selectedCell.id,
      districtId: effectiveDistrictId,
      districtName,
      state: stateName,
      assigneeId: localAuthority.userId || currentUser.id,
      note,
      evidenceName: evidenceFile?.name || null,
      evidenceSize: evidenceFile?.size ?? null,
    });
    if (!check.success) {
      const noteErr = check.error.issues.find((i) => i.path[0] === "note");
      setClientNoteError(noteErr?.message || check.error.issues[0]?.message || "Invalid input.");
      return;
    }

    try {
      const created = await createIncidentMutation.mutateAsync({
        userId: currentUser.id,
        gridCellId: check.data.gridCellId,
        districtId: check.data.districtId || effectiveDistrictId,
        districtName: check.data.districtName || districtName,
        state: check.data.state || stateName,
        assigneeId: check.data.assigneeId || localAuthority.userId || currentUser.id,
        note: check.data.note,
        evidenceName: check.data.evidenceName ?? null,
        evidenceSize: check.data.evidenceSize ?? null,
      });

      setNote("");
      setEvidenceFile(null);
      setSelectionState({ cellId: activeCellKey, incidentId: created.id, createMode: false });
      setSubmitState({
        status: "success",
        message: `Incident ${created.id} created and recorded in sector audit ledger.`,
      });
      onIncidentCreated?.(created as IncidentRecord);
    } catch (err) {
      setSubmitState({
        status: "error",
        message: (err as Error).message || "Failed to dispatch incident.",
      });
    }
  };

  const detections = detectionsQuery.data?.detections || [];
  const showCreateForm = canDispatchHere && (createMode || !cellIncident);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Incident Management Drawer"
      className="fixed inset-0 z-50 overflow-hidden font-sans"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#141413]/45 backdrop-blur-xs transition-opacity"
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-8">
        <div className="w-screen max-w-md bg-[#FAF9F5] border-l border-[#DEDCD1] shadow-2xl flex flex-col justify-between">
          {/* Header */}
          <div className="p-4 border-b border-[#E2DFD5] flex items-center justify-between bg-[#F0EEE6]">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#B85A3A]">
                  Sector Incident History
                </span>
                <span className="text-[10px] rounded-xs bg-[#141413] text-[#FAF9F5] px-1.5 py-0.5 font-mono">
                  {selectedCell.id.toUpperCase()}
                </span>
              </div>
              <h2 className="text-base font-bold text-[#141413] mt-0.5">
                {districtName}, {stateName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close incident drawer"
              className="rounded-md p-1.5 text-[#5E5D59] hover:text-[#141413] hover:bg-[#E2DFD5]/60 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* Alerts */}
            {submitState.status === "error" && (
              <div
                role="alert"
                className="rounded-md bg-red-50 border border-red-200 p-3 text-red-800"
              >
                <div className="font-bold mb-0.5">Action Denied / Validation Error</div>
                {submitState.message}
              </div>
            )}

            {submitState.status === "success" && (
              <div
                role="status"
                className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-emerald-900"
              >
                {submitState.message}
              </div>
            )}

            {/* Telemetry Summary */}
            <div className="border border-[#DEDCD1] bg-[#F0EEE6]/70 p-3 rounded-md space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#5E5D59]">
                Cell Satellite Telemetry
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white p-2 border border-[#E2DFD5] rounded-md">
                  <span className="text-[10px] text-[#87867F] block">Fire Count</span>
                  <span className="font-mono text-sm font-bold text-[#141413]">
                    {selectedCell.realFireCount ?? selectedCell.detectionCount}
                  </span>
                </div>
                <div className="bg-white p-2 border border-[#E2DFD5] rounded-md">
                  <span className="text-[10px] text-[#87867F] block">Peak FRP</span>
                  <span className="font-mono text-sm font-bold text-[#B85A3A]">
                    {selectedCell.maxFrp.toFixed(1)} MW
                  </span>
                </div>
                <div className="bg-white p-2 border border-[#E2DFD5] rounded-md">
                  <span className="text-[10px] text-[#87867F] block">Severity</span>
                  <span className="font-mono text-sm font-bold text-[#141413]">
                    {(selectedCell.severityScore * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Individual Detections List (SPEC FR-4) */}
            <div className="border border-[#DEDCD1] rounded-md p-3 space-y-2 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
                  Individual Detections ({detections.length})
                </span>
              </div>
              {detectionsQuery.isLoading ? (
                <p className="text-[11px] text-[#5E5D59] animate-pulse">
                  Loading detection rows from telemetry store...
                </p>
              ) : detections.length === 0 ? (
                <p className="text-[11px] text-[#5E5D59]">
                  Baseline sector — zero confirmed fire detections in current pass.
                </p>
              ) : (
                <div className="max-h-32 overflow-y-auto divide-y divide-[#E2DFD5] border-t border-[#E2DFD5]">
                  {detections.map((det) => (
                    <div key={det.id} className="py-1.5 flex items-center justify-between font-mono text-[10px]">
                      <div>
                        <span className="font-semibold text-[#141413]">
                          {det.latitude.toFixed(3)}°N, {det.longitude.toFixed(3)}°E
                        </span>
                        <span className="block text-[#87867F]">
                          Source: {det.satellite}
                        </span>
                      </div>
                      <span className="font-bold text-[#B85A3A]">{det.frp.toFixed(1)} MW</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Scalable Multi-Incident Sector Selector + Sector History Toggle */}
            {sectorIncidents.length > 0 && (
              <div className="border border-[#DEDCD1] rounded-md bg-white overflow-hidden">
                <div className="px-3 py-2 bg-[#F0EEE6]/70 border-b border-[#E2DFD5] flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
                    Sector Incidents ({sectorIncidents.length})
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="flex items-center border border-[#DEDCD1] rounded-md bg-white p-0.5">
                      {(["All", "Open", "Resolved"] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setSectorCaseFilter(f)}
                          className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-xs cursor-pointer transition-colors ${
                            sectorCaseFilter === f
                              ? "bg-[#141413] text-[#FAF9F5]"
                              : "text-[#5E5D59] hover:text-[#141413]"
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                    {canDispatchHere && (
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerTab("case");
                          setSelectionState({
                            cellId: activeCellKey,
                            incidentId: selectedIncidentId,
                            createMode: !createMode,
                          });
                        }}
                        className="px-2 py-1 rounded-md text-[10px] font-semibold border border-[#D97757] text-[#B85A3A] hover:bg-[#FDF2EE] cursor-pointer transition-colors"
                      >
                        {createMode ? "← View Tracked Case" : "+ Report New Incident"}
                      </button>
                    )}
                  </div>
                </div>

                {filteredSectorIncidents.length === 0 ? (
                  <div className="p-3 text-[11px] text-[#87867F]">
                    No {sectorCaseFilter.toLowerCase()} cases on this sector.
                  </div>
                ) : (
                  <ul className="max-h-40 overflow-y-auto divide-y divide-[#E2DFD5]">
                    {filteredSectorIncidents.map((item) => {
                      const active = !createMode && drawerTab === "case" && cellIncident?.id === item.id;
                      const updatedLabel = new Date(item.updatedAt || item.createdAt).toLocaleDateString(
                        "en-IN",
                        { day: "2-digit", month: "short" }
                      );
                      const lastNote = item.statusLogs?.[0]?.note || item.note || "No notes logged.";
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setDrawerTab("case");
                              setSelectionState({
                                cellId: activeCellKey,
                                incidentId: item.id,
                                createMode: false,
                              });
                            }}
                            className={`w-full text-left px-3 py-2 transition-colors cursor-pointer space-y-0.5 ${
                              active ? "bg-[#FDF2EE]" : "hover:bg-[#FAF9F5]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono font-bold text-[11px] text-[#141413]">
                                  {item.id}
                                </span>
                                <IncidentStatusBadge status={item.status} compact />
                              </div>
                              <span className="font-mono text-[10px] text-[#87867F] shrink-0">
                                {updatedLabel} &bull; {item.statusLogs?.length || 0} log
                                {(item.statusLogs?.length || 0) === 1 ? "" : "s"}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5E5D59] line-clamp-1">{lastNote}</p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {!showCreateForm && (
                  <div className="px-3 py-1.5 bg-[#F0EEE6]/70 border-t border-[#E2DFD5] flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDrawerTab("case")}
                      className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer transition-colors ${
                        drawerTab === "case"
                          ? "bg-[#141413] text-[#FAF9F5]"
                          : "text-[#5E5D59] hover:text-[#141413] bg-white border border-[#DEDCD1]"
                      }`}
                    >
                      Selected Case &amp; Actions
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerTab("sector_history")}
                      className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer transition-colors ${
                        drawerTab === "sector_history"
                          ? "bg-[#141413] text-[#FAF9F5]"
                          : "text-[#5E5D59] hover:text-[#141413] bg-white border border-[#DEDCD1]"
                      }`}
                    >
                      All Sector History ({sectorHistoryFeed.length})
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Unified Sector-Wide Chronological History Rollup */}
            {!showCreateForm && sectorIncidents.length > 0 && drawerTab === "sector_history" ? (
              <div className="rounded-md border border-[#DEDCD1] bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#E2DFD5] pb-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
                    Chronological Incident History ({sectorHistoryFeed.length} events)
                  </span>
                  <span className="text-[10px] font-mono text-[#87867F]">
                    Across {sectorIncidents.length} case{sectorIncidents.length > 1 ? "s" : ""}
                  </span>
                </div>
                <ul className="max-h-72 overflow-y-auto space-y-2 pr-0.5">
                  {sectorHistoryFeed.map((entry) => {
                    const actorName = entry.changedBy || "District Authority";
                    const roleLabel = entry.changedByRole || resolveActorRoleLabel(actorName);
                    const ts = new Date(entry.changedAt).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    });
                    return (
                      <li
                        key={entry.id}
                        className="p-2.5 border border-[#E2DFD5] rounded-md bg-[#FAF9F5] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap font-mono text-[10px]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                setDrawerTab("case");
                                setSelectionState({
                                  cellId: activeCellKey,
                                  incidentId: entry.incidentId,
                                  createMode: false,
                                });
                              }}
                              className="font-bold text-[#B85A3A] hover:underline cursor-pointer"
                            >
                              Incident ID: {entry.incidentId}
                            </button>
                            <span className="text-[#141413] font-semibold">
                              Status Change: {entry.fromStatus} &rarr; {entry.toStatus}
                            </span>
                          </div>
                          <span className="text-[#87867F]">{ts}</span>
                        </div>
                        {entry.note && (
                          <p className="text-[11px] text-[#5E5D59] leading-snug">
                            <span className="font-semibold text-[#141413]">Note:</span> {entry.note}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="text-[#5E5D59]">
                            Responder: <strong className="text-[#141413]">{actorName}</strong> ({roleLabel})
                          </span>
                          <Link
                            href={`/reports/incident/${entry.incidentId}`}
                            onClick={onClose}
                            className="inline-flex items-center rounded-full px-3 py-0.5 text-[10px] font-semibold bg-[#FDF2EE] text-[#B85A3A] border border-[#EAC3B5] hover:bg-[#F9E3DA] transition-colors shrink-0"
                          >
                            Detailed View
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : cellIncident && !showCreateForm ? (
              <div className="rounded-md border border-[#DEDCD1] bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="font-mono font-bold text-[#141413] block">
                      Incident ID: {cellIncident.id}
                    </span>
                    <span className="text-[10px] text-[#87867F] block">
                      Assignee: {cellIncident.assigneeName || localAuthority.name}
                    </span>
                  </div>
                  <IncidentStatusBadge status={optimisticStatus} />
                </div>

                <p className="text-[#5E5D59] leading-relaxed bg-[#FAF9F5] p-2.5 border border-[#E2DFD5] rounded-md">
                  <span className="font-semibold text-[#141413]">Current Update: </span>
                  {cellIncident.note}
                </p>

                {cellIncident.evidenceName && (
                  <p className="text-[11px] font-mono text-[#B85A3A]">
                    Attachment: {cellIncident.evidenceName}
                  </p>
                )}

                <IncidentStatusControls
                  incidentId={cellIncident.id}
                  districtId={cellIncident.districtId}
                  districtName={cellIncident.districtName || districtName}
                  currentStatus={optimisticStatus}
                  assigneeName={localAuthority.name}
                  currentUserOverride={currentUser}
                  onOptimisticStatus={setOptimisticStatus}
                  onStatusChanged={(updated) => onIncidentUpdated?.(updated as IncidentRecord)}
                />

                {/* Full Audit Trail inside Drawer */}
                <div className="pt-2 border-t border-[#E2DFD5] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
                      Incident History ({cellIncident.statusLogs?.length || 0})
                    </span>
                    <Link
                      href={`/reports/incident/${cellIncident.id}`}
                      onClick={onClose}
                      className="inline-flex items-center rounded-full px-3 py-1 text-[10px] font-semibold bg-[#FDF2EE] text-[#B85A3A] border border-[#EAC3B5] hover:bg-[#F9E3DA] transition-colors shrink-0"
                    >
                      Open Detailed View
                    </Link>
                  </div>
                  <IncidentAuditTimeline
                    logs={cellIncident.statusLogs}
                    fallbackCreatedAt={cellIncident.createdAt}
                    fallbackActor={cellIncident.assigneeName || localAuthority.name}
                    maxHeightClass="max-h-44"
                    compact
                  />
                </div>
              </div>
            ) : readOnly ? (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-950 space-y-1">
                <span className="font-bold block">
                  {currentUser.role === "observer"
                    ? "Public Observer Mode (Read-Only)"
                    : "Unassigned Officer Mode (Read-Only)"}
                </span>
                <p className="text-[11px] leading-relaxed">
                  {currentUser.name} ({currentUser.roleLabel}) has zero incident creation or transition permissions. All dispatch actions are enforced read-only (HTTP 403).
                </p>
              </div>
            ) : isCrossDistrict ? (
              <div className="rounded-md border border-red-300 bg-red-50 p-3 text-red-900 space-y-1">
                <span className="font-bold block">Jurisdiction Restricted (SEC-1)</span>
                <p className="text-[11px]">
                  This sector belongs to <strong>{districtName}</strong>. Your active officer scope is{" "}
                  <strong>{currentUser.districtName}</strong> only.
                </p>
              </div>
            ) : (
              /* Dispatch Form via unified /api/incidents endpoint */
              <form
                onSubmit={handleCreateSubmit}
                className="space-y-3 border border-[#DEDCD1] p-3.5 rounded-md bg-white"
              >
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
                  Dispatch Field Inspection Incident
                </div>

                <div>
                  <label
                    htmlFor="drawer-note"
                    className="block text-[11px] font-semibold text-[#5E5D59] mb-1"
                  >
                    Inspection Order Directives
                  </label>
                  <textarea
                    id="drawer-note"
                    name="note"
                    rows={3}
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      if (clientNoteError) setClientNoteError(null);
                    }}
                    aria-invalid={Boolean(clientNoteError)}
                    placeholder="Enter field instructions (min 5 characters)..."
                    className="w-full rounded-md border border-[#DEDCD1] bg-[#FAF9F5] p-2 text-xs text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-hidden"
                  />
                  {clientNoteError && (
                    <p role="alert" className="text-[11px] text-red-600 mt-1">
                      {clientNoteError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="drawer-evidence"
                    className="block text-[11px] font-semibold text-[#5E5D59] mb-1"
                  >
                    Optional Field Evidence Log / Photo (Max 2 MB)
                  </label>
                  <input
                    id="drawer-evidence"
                    name="evidence"
                    type="file"
                    accept=".csv,.txt,.json,.png,.jpg,.jpeg,.pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      setEvidenceError(null);
                      setEvidenceFile(
                        f
                          ? { name: f.name, size: f.size, type: f.type || "application/octet-stream" }
                          : null
                      );
                    }}
                    className="block w-full text-[11px] text-[#5E5D59] file:mr-2 file:py-1 file:px-2.5 file:border file:border-[#DEDCD1] file:rounded-md file:text-[11px] file:font-semibold file:bg-[#F0EEE6] file:text-[#141413] hover:file:bg-[#E2DFD5]"
                  />
                  {evidenceFile && (
                    <span className="text-[10px] font-mono text-[#B85A3A] mt-1 block">
                      Selected: {evidenceFile.name}
                    </span>
                  )}
                  {evidenceError && (
                    <p role="alert" className="text-[11px] text-red-600 mt-1">
                      {evidenceError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={createIncidentMutation.isPending}
                  className="w-full rounded-md bg-[#141413] hover:bg-[#2A2A27] px-4 py-2 text-xs font-semibold text-[#FAF9F5] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {createIncidentMutation.isPending ? "Creating & Syncing Ledger..." : "Create & Dispatch Incident"}
                </button>
              </form>
            )}
          </div>

          {/* Footer */}
          <div className="p-3.5 border-t border-[#E2DFD5] bg-[#F0EEE6] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-1.5 text-xs font-semibold border border-[#DEDCD1] bg-white hover:bg-[#FAF9F5] text-[#141413] cursor-pointer"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
