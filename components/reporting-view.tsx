"use client";

// Incident Workflow & Ground Verification Workbench Component
// Integrates Redux Toolkit dispatch, React Query detections & reports invalidation,
// strict gridCellId sector matching, shared RBAC response controls, and chronological audit history.

import { useState, useEffect, useMemo, useOptimistic } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { DashboardGridCell } from "./grid-cell-layer";
import {
  type UserSession,
  validateDistrictAccess,
  canModifyIncidents,
  isCentralAdmin,
  isDistrictScopedOfficer,
  isReadOnlyUser,
  getLocalDistrictAuthority,
} from "@/lib/auth";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import { IncidentCreateSchema } from "@/lib/schemas";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { createIncidentThunk, selectAllIncidents } from "@/lib/incidents-slice";
import { useCellDetections } from "@/hooks/use-grid-data";
import { useIncidents } from "@/hooks/use-incidents";
import IncidentStatusBadge from "./incident-status-badge";
import IncidentStatusControls from "./incident-status-controls";
import IncidentAuditTimeline from "./incident-audit-timeline";

const DashboardMap = dynamic(() => import("./dashboard-map"), { ssr: false });

interface ReportingViewProps {
  cells: DashboardGridCell[];
  selectedCell: DashboardGridCell | null;
  currentUser: UserSession;
  onClose: () => void;
  onSelectCell?: (cell: DashboardGridCell) => void;
}

export default function ReportingView({
  cells,
  selectedCell,
  currentUser,
  onClose,
  onSelectCell,
}: ReportingViewProps) {
  const dispatch = useAppDispatch();
  const reduxIncidents = useAppSelector(selectAllIncidents);
  const { invalidateIncidents } = useIncidents(currentUser.id);
  const detectionsQuery = useCellDetections(selectedCell?.id);

  const [creating, setCreating] = useState(false);
  const [selectionState, setSelectionState] = useState<{
    cellId: string | null;
    incidentId: string | null;
    createMode: boolean;
  }>({ cellId: null, incidentId: null, createMode: false });
  const [dispatchNotes, setDispatchNotes] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const targetCellId = selectedCell?.id || cells[0]?.id || "grid-463";
  const createMode =
    selectionState.cellId === targetCellId ? selectionState.createMode : false;
  const selectedIncidentId =
    selectionState.cellId === targetCellId ? selectionState.incidentId : null;
  const frp = selectedCell?.maxFrp && selectedCell.maxFrp > 0 ? selectedCell.maxFrp : 0;
  const fireCount = selectedCell?.realFireCount ?? (selectedCell?.detectionCount || 0);
  const districtName = selectedCell?.district || "Sangrur";
  const stateName = selectedCell?.state || "Punjab";
  const cityName = selectedCell?.city || districtName;
  const targetDistrictId = selectedCell?.districtId || normalizeDistrictId(districtName);
  const lat = selectedCell?.centerLat ? selectedCell.centerLat.toFixed(4) : "30.2458";
  const lng = selectedCell?.centerLng ? selectedCell.centerLng.toFixed(4) : "75.8421";

  const localAuthority = getLocalDistrictAuthority(districtName, stateName);
  const readOnly = isReadOnlyUser(currentUser) || !canModifyIncidents(currentUser);
  const hasDistrictJurisdiction = validateDistrictAccess(currentUser, targetDistrictId);
  const canAct = !readOnly && hasDistrictJurisdiction;
  const authorizedMapDistrict = isDistrictScopedOfficer(currentUser)
    ? currentUser.districtId
    : null;

  // Strictly locate incidents for THIS grid sector only (no cross-sector district fallback collision)
  const sectorIncidents = useMemo(() => {
    const matches = reduxIncidents.filter(
      (inc) => inc.gridCellId.toLowerCase() === targetCellId.toLowerCase()
    );
    const rank = { Pending: 0, "Under Review": 1, Resolved: 2 } as const;
    return [...matches].sort((a, b) => {
      const rDiff = rank[a.status] - rank[b.status];
      if (rDiff !== 0) return rDiff;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [reduxIncidents, targetCellId]);

  const matchingIncident = useMemo(() => {
    if (sectorIncidents.length === 0) return undefined;
    if (selectedIncidentId) {
      const chosen = sectorIncidents.find((i) => i.id === selectedIncidentId);
      if (chosen) return chosen;
    }
    return sectorIncidents[0];
  }, [sectorIncidents, selectedIncidentId]);

  const resolvedStatus = matchingIncident?.status || "Pending";
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(
    resolvedStatus,
    (_prev, next: "Pending" | "Under Review" | "Resolved") => next
  );

  const handleDispatchNewIncident = async () => {
    if (!canAct) {
      setActionFeedback({
        message: readOnly
          ? "Action Denied: Read-only observer / unassigned account cannot dispatch incidents."
          : `Action Denied (SEC-1): Officer in ${currentUser.districtName} cannot dispatch in ${districtName}.`,
        isError: true,
      });
      return;
    }

    const effectiveNote =
      dispatchNotes.trim() ||
      `Ground verification squad dispatched to ${cityName}, ${districtName} sector (${fireCount} detections, ${frp.toFixed(1)} MW peak FRP).`;

    const validation = IncidentCreateSchema.safeParse({
      gridCellId: targetCellId,
      districtId: targetDistrictId,
      districtName,
      state: stateName,
      assigneeId: localAuthority.userId || currentUser.id,
      note: effectiveNote,
    });
    if (!validation.success) {
      setNoteError(validation.error.issues[0]?.message || "Invalid inspection notes.");
      return;
    }

    setNoteError(null);
    setCreating(true);
    setActionFeedback(null);

    try {
      const created = await dispatch(
        createIncidentThunk({
          userId: currentUser.id,
          gridCellId: targetCellId,
          districtId: targetDistrictId,
          districtName,
          state: stateName,
          assigneeId: localAuthority.userId || currentUser.id,
          note: validation.data.note,
        })
      ).unwrap();

      setDispatchNotes("");
      setSelectionState({
        cellId: targetCellId,
        incidentId: created.id,
        createMode: false,
      });
      invalidateIncidents();
      setActionFeedback({
        message: `Created ${created.id} for ${districtName} in Pending queue. District & Central Reports synchronized.`,
        isError: false,
      });
    } catch (err) {
      setActionFeedback({
        message: (err as Error).message || "Failed to dispatch incident.",
        isError: true,
      });
    } finally {
      setCreating(false);
    }
  };

  const detections = detectionsQuery.data?.detections || [];
  const showDispatchForm = createMode || !matchingIncident;

  return (
    <div className="w-full flex-1 flex flex-col bg-white font-sans text-xs select-none">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm tracking-wide">
            Incident Management &amp; Ground Verification
          </span>
          <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-xs font-mono font-semibold">
            {cityName.toUpperCase()} SECTOR &bull; {targetCellId.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={
              !isCentralAdmin(currentUser) && currentUser.districtId && !hasDistrictJurisdiction
                ? `/reports/${currentUser.districtId}`
                : `/reports/${targetDistrictId}`
            }
            className="bg-[#1F7A74] hover:bg-[#1A625D] text-white px-2.5 py-1 text-xs font-semibold rounded-xs transition-colors"
          >
            {!isCentralAdmin(currentUser) && currentUser.districtId && !hasDistrictJurisdiction
              ? `Open My Report (${currentUser.districtName}) →`
              : `Open ${districtName} Report →`}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 text-xs font-semibold rounded-xs transition-colors cursor-pointer"
          >
            &larr; Back to Map
          </button>
        </div>
      </div>

      {/* Split Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* LEFT 6 COLS: Map View */}
        <div className="lg:col-span-6 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-300 bg-slate-50">
          <div className="p-3 border-b border-slate-200 bg-white flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900 text-sm">
                {cityName}, {districtName} District
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                {stateName} &bull; {lat}° N, {lng}° E
              </div>
            </div>
            <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-xs">
              {detections.length} Detections in Sector
            </span>
          </div>

          <div className="flex-1 w-full min-h-[400px] lg:min-h-[550px] relative">
            <DashboardMap
              cells={cells}
              selectedCellId={targetCellId}
              authorizedDistrictId={authorizedMapDistrict}
              onSelectCell={onSelectCell}
              telemetryMode={true}
              targetCellLabel={`${cityName} (${districtName})`}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* RIGHT 6 COLS: Incident Details, Response Controls & Verification History */}
        <div className="lg:col-span-6 flex flex-col p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2">
            <div>
              <div className="text-[11px] font-mono text-slate-500">
                {matchingIncident && !createMode
                  ? `Tracked Case: ${matchingIncident.id}`
                  : `Dispatch New Case (${targetCellId.toUpperCase()})`}
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                Stubble Burning Alert &bull; {cityName}
              </h2>
            </div>
            {matchingIncident && !createMode && <IncidentStatusBadge status={optimisticStatus} />}
          </div>

          {actionFeedback && (
            <div
              role={actionFeedback.isError ? "alert" : "status"}
              className={`p-3 rounded-xs text-xs font-medium border ${
                actionFeedback.isError
                  ? "bg-red-50 border-red-300 text-red-800"
                  : "bg-emerald-50 border-emerald-300 text-emerald-800"
              }`}
            >
              {actionFeedback.message}
            </div>
          )}

          {/* Telemetry Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="border border-slate-200 p-3 rounded-xs bg-slate-50">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                Fire Clusters
              </span>
              <span className="text-2xl font-bold text-slate-900 font-mono">{fireCount}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Satellite observations</span>
            </div>

            <div className="border border-slate-200 p-3 rounded-xs bg-slate-50">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                Peak FRP
              </span>
              <span className="text-2xl font-bold text-slate-900 font-mono">
                {frp.toFixed(1)} <span className="text-xs font-normal">MW</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Radiative power</span>
            </div>

            <div className="border border-slate-200 p-3 rounded-xs bg-slate-50">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                Jurisdiction
              </span>
              <span className="text-sm font-bold text-slate-900 block truncate">{districtName}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">{stateName}</span>
            </div>
          </div>

          {/* Authority Profile */}
          <div className="border border-slate-200 p-3.5 rounded-xs space-y-2 bg-white">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Active Officer Profile</span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-xs font-bold ${
                  isCentralAdmin(currentUser)
                    ? "bg-blue-100 text-blue-800"
                    : hasDistrictJurisdiction && !readOnly
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {isCentralAdmin(currentUser)
                  ? "CENTRAL COMMAND"
                  : readOnly
                  ? "READ-ONLY OBSERVER"
                  : hasDistrictJurisdiction
                  ? "AUTHORIZED DISTRICT"
                  : "OUT OF JURISDICTION (403)"}
              </span>
            </div>
            <div className="text-xs text-slate-800">
              <strong>{currentUser.name}</strong> &bull; {currentUser.designation}
            </div>
            <div className="text-[11px] text-slate-500">
              Local Squad Authority:{" "}
              <span className="font-semibold text-slate-700">{localAuthority.name}</span> (
              {localAuthority.email})
            </div>
          </div>

          {/* Sector Incidents Picker + New Dispatch Switch */}
          {sectorIncidents.length > 0 && (
            <div className="flex items-center justify-between gap-2 flex-wrap border-t border-slate-200 pt-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {sectorIncidents.map((inc) => {
                  const active = !createMode && matchingIncident?.id === inc.id;
                  return (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() =>
                        setSelectionState({
                          cellId: targetCellId,
                          incidentId: inc.id,
                          createMode: false,
                        })
                      }
                      className={`px-2.5 py-1 rounded-xs font-mono text-[11px] font-semibold border cursor-pointer transition-colors ${
                        active
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-300 hover:border-slate-900"
                      }`}
                    >
                      {inc.id} &bull; {inc.status}
                    </button>
                  );
                })}
              </div>
              {canAct && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectionState({
                      cellId: targetCellId,
                      incidentId: selectedIncidentId,
                      createMode: !createMode,
                    })
                  }
                  className="px-2.5 py-1 rounded-xs text-[11px] font-semibold border border-[#1F7A74] text-[#1F7A74] hover:bg-[#EEF9F8] cursor-pointer"
                >
                  {createMode ? "← Back to Selected Incident" : "+ Dispatch New Incident"}
                </button>
              )}
            </div>
          )}

          {matchingIncident && !showDispatchForm ? (
            <>
              <div className="border border-slate-200 p-3.5 rounded-xs bg-slate-50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Active Dispatch Directive
                  </span>
                  <Link
                    href={`/reports/incident/${matchingIncident.id}`}
                    className="text-[11px] font-semibold text-[#1F7A74] hover:underline"
                  >
                    Open Audit Page &rarr;
                  </Link>
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">{matchingIncident.note}</p>
                {matchingIncident.evidenceName && (
                  <div className="text-[11px] font-mono text-[#1F7A74]">
                    Attachment: {matchingIncident.evidenceName}
                  </div>
                )}
              </div>

              <IncidentStatusControls
                incidentId={matchingIncident.id}
                districtId={matchingIncident.districtId}
                districtName={matchingIncident.districtName || districtName}
                currentStatus={optimisticStatus}
                assigneeName={localAuthority.name}
                currentUserOverride={currentUser}
                onOptimisticStatus={setOptimisticStatus}
              />

              <div className="border border-slate-200 rounded-xs p-3.5 bg-white space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  Response &amp; Verification History ({matchingIncident.statusLogs?.length || 0})
                </h3>
                <IncidentAuditTimeline
                  logs={matchingIncident.statusLogs}
                  fallbackCreatedAt={matchingIncident.createdAt}
                  fallbackActor={matchingIncident.assigneeName || localAuthority.name}
                  maxHeightClass="max-h-60"
                />
              </div>
            </>
          ) : (
            <div className="border border-slate-200 p-4 rounded-xs space-y-3 bg-white">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Dispatch New Inspection Order for {cityName} ({targetCellId.toUpperCase()})
              </div>

              {!canAct ? (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xs text-amber-950 text-xs">
                  {readOnly
                    ? `Read-Only Mode (${currentUser.roleLabel}): You cannot create or modify field dispatches.`
                    : `SEC-1 Territorial Lock: ${targetCellId.toUpperCase()} is in ${districtName}, outside ${currentUser.districtName} jurisdiction.`}
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="workbench-notes"
                      className="text-xs font-semibold text-slate-700 block mb-1"
                    >
                      Ground Inspection Notes &amp; Dispatch Instructions
                    </label>
                    <textarea
                      id="workbench-notes"
                      rows={3}
                      value={dispatchNotes}
                      onChange={(e) => {
                        setDispatchNotes(e.target.value);
                        if (noteError) setNoteError(null);
                      }}
                      placeholder={`Enter field dispatch order for ${localAuthority.name} in ${cityName}...`}
                      className="w-full border border-slate-300 rounded-xs p-2 text-xs text-slate-900 bg-white focus:border-[#1F7A74] focus:outline-hidden"
                    />
                    {noteError && (
                      <p role="alert" className="text-[11px] text-red-600 mt-1">
                        {noteError}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={creating}
                    onClick={handleDispatchNewIncident}
                    className="w-full py-2.5 px-4 bg-[#1F7A74] hover:bg-[#1A625D] text-white font-semibold text-xs rounded-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {creating
                      ? "Creating & Assigning Incident..."
                      : `Create & Dispatch Pending Case to ${localAuthority.name}`}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
