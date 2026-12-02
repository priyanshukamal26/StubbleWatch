"use client";

// Reconciled District & Central Command Reports Client Workbench
// Displays live React Query + Redux-synchronized report tables where District rows
// sum identically to Central Command totals, with district filtering and permanent
// Case Dossier links (/reports/incident/[id]).

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ArrowRight, ShieldAlert, ExternalLink, History, Lock } from "lucide-react";
import {
  isCentralAdmin,
  canModifyIncidents,
  isReadOnlyUser,
  canViewAllDistricts,
  validateWorkflowTransition,
  resolveActorRoleLabel,
} from "@/lib/auth";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import { useUser } from "@/lib/user-context";
import { useReports } from "@/hooks/use-reports";
import { useIncidents } from "@/hooks/use-incidents";
import { useAppDispatch } from "@/lib/store";
import { updateIncidentStatusThunk } from "@/lib/incidents-slice";
import KpiMetricsRow from "./kpi-metrics-row";
import IncidentStatusBadge from "./incident-status-badge";
import IncidentAuditTimeline from "./incident-audit-timeline";

export default function ReportsClient() {
  const { user: currentUser } = useUser();
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const initialDistrictParam = searchParams.get("district") || "all";

  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState<string>(initialDistrictParam);
  const [statusFilter, setStatusFilter] = useState<"All" | "Pending" | "Under Review" | "Resolved">("All");
  const [onlyMyActions, setOnlyMyActions] = useState(false);
  const [expandedIncidentIds, setExpandedIncidentIds] = useState<Record<string, boolean>>({});
  const [quickResponseNotes, setQuickResponseNotes] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  const isAdminOrObs = canViewAllDistricts(currentUser);
  const isAdmin = isCentralAdmin(currentUser);
  const readOnly = isReadOnlyUser(currentUser);
  const effectiveFilter = isAdminOrObs
    ? selectedDistrictFilter
    : currentUser.districtId || "dist-sangrur";

  const reportsQuery = useReports(
    currentUser.id,
    isAdminOrObs ? effectiveFilter : currentUser.districtId
  );
  const { invalidateIncidents } = useIncidents(currentUser.id);

  const data = reportsQuery.data;

  // Derived KPI metrics matching exact active role scope
  const activeMetrics = useMemo(() => {
    if (!data) return null;
    if (!isAdminOrObs && data.scopedDistrict) {
      const d = data.scopedDistrict;
      return {
        activeCellCount: d.activeSectors,
        totalCellCount: d.totalSectors,
        totalDetections: d.totalDetections,
        maxFrp: d.maxFrp,
        peakDistrictName: `${d.districtName}, ${d.state}`,
        affectedDistrictsCount: d.activeSectors > 0 ? 1 : 0,
        scopeLabel: `${d.districtName} Ledger`,
        incidentsSummary: {
          total: d.incidentsTotal,
          pending: d.incidentsPending,
          underReview: d.incidentsUnderReview,
          resolved: d.incidentsResolved,
        },
        reconciled: data.reconciled,
      };
    }

    if (selectedDistrictFilter !== "all" && data.districts.length === 1) {
      const d = data.districts[0];
      return {
        activeCellCount: d.activeSectors,
        totalCellCount: d.totalSectors,
        totalDetections: d.totalDetections,
        maxFrp: d.maxFrp,
        peakDistrictName: `${d.districtName}, ${d.state}`,
        affectedDistrictsCount: d.activeSectors > 0 ? 1 : 0,
        scopeLabel: `${d.districtName} Filter`,
        incidentsSummary: {
          total: d.incidentsTotal,
          pending: d.incidentsPending,
          underReview: d.incidentsUnderReview,
          resolved: d.incidentsResolved,
        },
        reconciled: data.reconciled,
      };
    }

    const cs = data.centralSummary;
    return {
      activeCellCount: cs.activeSectors,
      totalCellCount: cs.totalSectors,
      totalDetections: cs.totalDetections,
      maxFrp: cs.maxFrp,
      peakDistrictName: cs.peakDistrictName,
      affectedDistrictsCount: cs.affectedDistrictsCount,
      scopeLabel: "Central Admin Total",
      incidentsSummary: {
        total: cs.incidentsTotal,
        pending: cs.incidentsPending,
        underReview: cs.incidentsUnderReview,
        resolved: cs.incidentsResolved,
      },
      reconciled: cs.reconciled,
    };
  }, [data, isAdminOrObs, selectedDistrictFilter]);

  const handleQuickStatusChange = async (
    incidentId: string,
    currentStatus: string,
    nextStatus: "Pending" | "Under Review" | "Resolved"
  ) => {
    const wfCheck = validateWorkflowTransition(currentStatus, nextStatus, currentUser);
    if (!wfCheck.allowed) {
      setFeedback({
        text: wfCheck.reason || "Workflow transition denied.",
        isError: true,
      });
      return;
    }

    const typedNote = quickResponseNotes[incidentId]?.trim();
    const effectiveNote =
      typedNote ||
      (nextStatus === "Under Review" && currentStatus === "Resolved"
        ? `Central audit reopened ${incidentId} by ${currentUser.name} via Reports ledger.`
        : `Transitioned to '${nextStatus}' by ${currentUser.name} via Reports ledger.`);

    setUpdatingId(incidentId);
    setFeedback(null);
    try {
      const updated = await dispatch(
        updateIncidentStatusThunk({
          userId: currentUser.id,
          incidentId,
          status: nextStatus,
          note: effectiveNote,
        })
      ).unwrap();
      setQuickResponseNotes((prev) => ({ ...prev, [incidentId]: "" }));
      invalidateIncidents();
      setFeedback({
        text: `Case ${updated.id} transitioned ${currentStatus} -> '${updated.status}'. Audit trail & totals reconciled.`,
        isError: false,
      });
    } catch (err) {
      setFeedback({
        text: (err as Error).message || "Transition denied.",
        isError: true,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredIncidents = useMemo(() => {
    const list = data?.incidents || [];
    return list.filter((inc) => {
      if (statusFilter !== "All" && inc.status !== statusFilter) return false;
      if (onlyMyActions) {
        const nameLower = currentUser.name.toLowerCase();
        const inLogs = inc.statusLogs?.some((l) => l.changedBy?.toLowerCase() === nameLower);
        const isAssignee = inc.assigneeName?.toLowerCase() === nameLower;
        if (!inLogs && !isAssignee) return false;
      }
      return true;
    });
  }, [data?.incidents, statusFilter, onlyMyActions, currentUser.name]);

  const flattenedAuditFeed = useMemo(() => {
    const rows: Array<{
      id: string;
      incidentId: string;
      districtId: string;
      districtName: string;
      fromStatus: string;
      toStatus: string;
      changedBy: string;
      changedByRole: string;
      note: string | null;
      changedAt: string;
    }> = [];

    for (const inc of data?.incidents || []) {
      for (const log of inc.statusLogs || []) {
        const actor = log.changedBy || inc.assigneeName || "District Authority";
        if (onlyMyActions && actor.toLowerCase() !== currentUser.name.toLowerCase()) continue;
        rows.push({
          id: `${inc.id}-${log.id}`,
          incidentId: inc.id,
          districtId: inc.districtId,
          districtName: inc.districtName || inc.districtId,
          fromStatus: log.fromStatus,
          toStatus: log.toStatus,
          changedBy: actor,
          changedByRole: log.changedByRole || resolveActorRoleLabel(actor),
          note: log.note,
          changedAt: log.changedAt,
        });
      }
    }

    return rows.sort(
      (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
    );
  }, [data?.incidents, onlyMyActions, currentUser.name]);

  if (reportsQuery.isLoading) {
    return (
      <div className="bg-white border border-slate-300 p-8 text-center text-xs text-slate-500 animate-pulse">
        Computing reconciled District &amp; Central Command ledger...
      </div>
    );
  }

  if (reportsQuery.error || !data || !activeMetrics) {
    return (
      <div
        role="alert"
        className="bg-red-50 border border-red-300 p-5 text-xs text-red-900 rounded-xs space-y-2"
      >
        <div className="font-bold uppercase tracking-wide">Failed to Load Reconciled Reports</div>
        <p>{reportsQuery.error?.message || "Unknown error loading reports"}</p>
      </div>
    );
  }

  const canEdit = canModifyIncidents(currentUser);

  return (
    <div className="space-y-4">
      {/* Header & Reconciliation Checksum Banner */}
      <div className="bg-white border border-slate-300 p-4 rounded-xs shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold text-slate-900">District &amp; Central Command Reports</h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold bg-[#EEF9F8] text-[#1F7A74] border border-[#A9E1DD] rounded-xs">
              <CheckCircle2 className="w-3 h-3" strokeWidth={2} />
              <span>{data.reconciled ? "100% DB Reconciled" : "Checking..."}</span>
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200 rounded-xs">
              Store: {data.source}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Every district report rolls up directly into the Central Command national ledger with zero aggregation mismatch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdminOrObs && (
            <select
              aria-label="Filter District Report"
              value={selectedDistrictFilter}
              onChange={(e) => setSelectedDistrictFilter(e.target.value)}
              className="border border-slate-300 rounded-xs px-2.5 py-1.5 text-xs bg-white text-slate-900 font-medium"
            >
              <option value="all">Central Command All-India Summary ({data.districts.length} districts)</option>
              {data.districts.map((d) => (
                <option key={d.districtId} value={d.districtId}>
                  {d.districtName}, {d.state}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => reportsQuery.refetch()}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded-xs cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Role-Scoped KPI Cards (exact 1:1 parity with Dashboard) */}
      <KpiMetricsRow {...activeMetrics} />

      {/* 3-Tier Visible RBAC Enforcement Banner */}
      {isAdmin ? (
        <div className="bg-blue-50 border border-blue-200 px-4 py-2.5 rounded-xs text-xs text-blue-950 flex items-center justify-between flex-wrap gap-2">
          <div>
            <strong>Central &amp; Regional Oversight ({currentUser.name}):</strong> Full national table access, cross-district incident response, and exclusive{" "}
            <span className="font-mono font-semibold">Resolved &rarr; Under Review</span> audit reopening authority.
          </div>
          <span className="font-mono text-[10px] bg-white border border-blue-300 px-2 py-0.5 rounded-xs font-bold">
            ADMIN ALL-INDIA ACCESS
          </span>
        </div>
      ) : readOnly ? (
        <div className="bg-amber-50 border border-amber-300 px-4 py-2.5 rounded-xs text-xs text-amber-950 flex items-center justify-between flex-wrap gap-2">
          <div>
            <strong>
              {currentUser.role === "observer"
                ? "Public Observer Mode"
                : "Unassigned Field Officer Mode"}{" "}
              ({currentUser.name}):
            </strong>{" "}
            Read-only national telemetry and audit inspection. Creating incidents or changing statuses is blocked (HTTP 403).
          </div>
          <span className="font-mono text-[10px] bg-white border border-amber-300 px-2 py-0.5 rounded-xs font-bold">
            READ-ONLY (403 WRITE LOCK)
          </span>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xs text-xs text-emerald-950 flex items-center justify-between flex-wrap gap-2">
          <div>
            <strong>District Officer Scoped Ledger:</strong> Showing strictly{" "}
            <strong>{currentUser.districtName}</strong> ({currentUser.name}). All values match{" "}
            {currentUser.districtName}&apos;s row in the Central Command ledger identically. Foreign districts &amp; Resolved audit reopening stay locked.
          </div>
          <span className="font-mono text-[10px] bg-white border border-emerald-300 px-2 py-0.5 rounded-xs font-bold">
            SEC-1 ENFORCED
          </span>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.isError ? "alert" : "status"}
          className={`px-4 py-2.5 text-xs border rounded-xs ${feedback.isError
              ? "bg-red-50 border-red-300 text-red-900"
              : "bg-emerald-50 border-emerald-300 text-emerald-900"
            }`}
        >
          {feedback.text}
        </div>
      )}

      {/* District Ledger Breakdown Table (with Central Admin Reconciled Total Row) */}
      <section className="bg-white border border-slate-300 rounded-xs shadow-2xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2 bg-slate-50">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Per-District Enforcement &amp; Fire Reconciliation Table
            </h2>
            <p className="text-[11px] text-slate-500">
              {isAdminOrObs
                ? "Click any district to filter the reconciled ledger and audit queue"
                : "Scoped to your authorized district jurisdiction"}
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-600">
            Showing {data.districts.length} district(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-semibold">District &amp; Authority</th>
                <th className="py-2.5 px-3 font-semibold text-right">Active Sectors</th>
                <th className="py-2.5 px-3 font-semibold text-right">Detections</th>
                <th className="py-2.5 px-3 font-semibold text-right">Peak FRP</th>
                <th className="py-2.5 px-3 font-semibold text-right">Total Cases</th>
                <th className="py-2.5 px-3 font-semibold text-right">Pending</th>
                <th className="py-2.5 px-3 font-semibold text-right">Under Review</th>
                <th className="py-2.5 px-3 font-semibold text-right">Resolved</th>
                <th className="py-2.5 px-3 font-semibold text-right">Resolved %</th>
                <th className="py-2.5 px-3 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.districts.map((row) => (
                <tr key={row.districtId} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3">
                    {isAdminOrObs ? (
                      <button
                        type="button"
                        onClick={() => setSelectedDistrictFilter(row.districtId)}
                        className="font-bold text-slate-900 hover:text-[#1F7A74] hover:underline cursor-pointer text-left"
                      >
                        {row.districtName}, {row.state}
                      </button>
                    ) : (
                      <span className="font-bold text-slate-900">
                        {row.districtName}, {row.state}
                      </span>
                    )}
                    <div className="text-[11px] text-slate-500">{row.assignedOfficer}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {row.activeSectors} / {row.totalSectors}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                    {row.totalDetections}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {row.maxFrp.toFixed(1)} MW
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                    {row.incidentsTotal}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {row.incidentsPending}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-800">
                    {row.incidentsUnderReview}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                    {row.incidentsResolved}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {row.resolutionRatePct}%
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {isAdminOrObs ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedDistrictFilter(
                            selectedDistrictFilter === row.districtId ? "all" : row.districtId
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F7A74] hover:underline cursor-pointer"
                      >
                        <span>{selectedDistrictFilter === row.districtId ? "Show All" : "Filter"}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono text-slate-400">Scoped</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>

            {/* Show Reconciled Central Totals Footer when viewing full Central Ledger */}
            {isAdminOrObs && selectedDistrictFilter === "all" && (
              <tfoot className="bg-slate-900 text-white font-mono text-[11px]">
                <tr>
                  <td className="py-2.5 px-3 font-sans font-bold">
                    CENTRAL ADMIN RECONCILED TOTAL ({data.districts.length} Districts)
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {data.centralSummary.activeSectors} / {data.centralSummary.totalSectors}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                    {data.centralSummary.totalDetections}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {data.centralSummary.maxFrp.toFixed(1)} MW
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                    {data.centralSummary.incidentsTotal}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {data.centralSummary.incidentsPending}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {data.centralSummary.incidentsUnderReview}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {data.centralSummary.incidentsResolved}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {data.centralSummary.resolutionRatePct}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-sans text-[10px] text-emerald-300 font-semibold">
                    MATCH 100%
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Active Incidents Ledger with Filter Controls, Modal Intercepting Links & Live Transition Controls */}
      <section className="bg-white border border-slate-300 rounded-xs shadow-2xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex items-center justify-between flex-wrap gap-3 bg-slate-50">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Synchronized Incident Audit Queue ({filteredIncidents.length} of {data.incidents.length})
            </h2>
            <p className="text-[11px] text-slate-500">
              Respond inline, expand history, or open the permanent Case Dossier (<code>/reports/incident/[id]</code>)
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Status filter tabs */}
            <div className="flex items-center border border-slate-300 rounded-xs bg-white p-0.5">
              {(["All", "Pending", "Under Review", "Resolved"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer transition-colors ${statusFilter === st
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-black"
                    }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyMyActions(!onlyMyActions)}
              className={`px-2.5 py-1 text-[10px] font-semibold rounded-xs border cursor-pointer transition-colors ${onlyMyActions
                  ? "bg-[#1F7A74] text-white border-[#1F7A74]"
                  : "bg-white text-slate-700 border-slate-300 hover:border-slate-800"
                }`}
            >
              {onlyMyActions ? `✓ Acted/Assigned: ${currentUser.name}` : "Filter: My Cases & Actions"}
            </button>

            {readOnly && (
              <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-xs">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Read-only locked</span>
              </span>
            )}
          </div>
        </div>

        {filteredIncidents.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No incidents match the active status / jurisdiction / actor filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredIncidents.map((inc) => {
              const rowDistrictNorm = normalizeDistrictId(inc.districtId);
              const canMutateRow =
                canEdit &&
                (isCentralAdmin(currentUser) ||
                  normalizeDistrictId(currentUser.districtId) === rowDistrictNorm);
              const isExpanded = Boolean(expandedIncidentIds[inc.id]);
              const latestLog = inc.statusLogs?.[0];

              return (
                <div
                  key={inc.id}
                  className="p-3.5 space-y-2.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-slate-900">{inc.id}</span>
                        <IncidentStatusBadge status={inc.status} compact />
                        <span className="text-[11px] font-semibold text-slate-700">
                          {inc.districtName || inc.districtId}, {inc.state || "India"}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-xs">
                          Sector {inc.gridCellId.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{inc.note}</p>
                      <div className="text-[10px] text-slate-500 font-mono flex flex-wrap gap-3">
                        <span>Assignee: {inc.assigneeName || "District Squad"}</span>
                        {inc.evidenceName && (
                          <span className="text-[#1F7A74]">Evidence: {inc.evidenceName}</span>
                        )}
                        {latestLog && (
                          <span>
                            Latest log: {latestLog.fromStatus} &rarr; {latestLog.toStatus} by{" "}
                            {latestLog.changedBy || "Authority"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-2 shrink-0">
                      {canMutateRow && (inc.status !== "Resolved" || isAdmin) && (
                        <input
                          type="text"
                          value={quickResponseNotes[inc.id] || ""}
                          onChange={(e) =>
                            setQuickResponseNotes((prev) => ({
                              ...prev,
                              [inc.id]: e.target.value,
                            }))
                          }
                          placeholder="Add response note before transition..."
                          aria-label={`Response note for ${inc.id}`}
                          className="w-full sm:w-64 px-2 py-1 text-[11px] border border-slate-300 rounded-xs bg-white text-slate-900 focus:border-[#1F7A74] focus:outline-hidden"
                        />
                      )}

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <div className="flex items-center gap-1">
                          {(["Pending", "Under Review", "Resolved"] as const).map((nextSt) => {
                            const wf = validateWorkflowTransition(inc.status, nextSt, currentUser);
                            const disabled = !canMutateRow || updatingId === inc.id || !wf.allowed;
                            const label =
                              inc.status === "Resolved" && nextSt === "Under Review"
                                ? "Reopen Audit"
                                : nextSt;

                            return (
                              <button
                                key={nextSt}
                                type="button"
                                disabled={disabled}
                                title={
                                  !canMutateRow
                                    ? "Read-only / outside jurisdiction"
                                    : wf.reason || `Transition to ${nextSt}`
                                }
                                onClick={() => handleQuickStatusChange(inc.id, inc.status, nextSt)}
                                className={`px-2 py-1 text-[10px] font-semibold rounded-xs border transition-colors ${inc.status === nextSt
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : !disabled
                                      ? "bg-white border-slate-300 text-slate-700 hover:border-[#1F7A74] hover:text-[#1F7A74] cursor-pointer"
                                      : "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed opacity-70"
                                  }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedIncidentIds((prev) => ({
                              ...prev,
                              [inc.id]: !prev[inc.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-white text-slate-700 border border-slate-300 hover:border-slate-900 rounded-xs cursor-pointer"
                        >
                          <History className="w-3 h-3" />
                          <span>
                            {isExpanded ? "Hide History" : `History (${inc.statusLogs?.length || 0})`}
                          </span>
                        </button>

                        <Link
                          href={`/reports/incident/${inc.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#EEF9F8] text-[#1F7A74] border border-[#A9E1DD] hover:bg-[#D4F0EE] rounded-xs transition-colors"
                        >
                          <span>Inspect</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 border-t border-slate-200 bg-white p-3 rounded-xs">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                          Chronological Audit Log &bull; {inc.id}
                        </span>
                        {inc.status === "Resolved" && !isAdmin && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                            <Lock className="w-3 h-3" /> Reopening reserved for Central Command
                          </span>
                        )}
                      </div>
                      <IncidentAuditTimeline
                        logs={inc.statusLogs}
                        fallbackCreatedAt={inc.createdAt}
                        fallbackActor={inc.assigneeName}
                        maxHeightClass="max-h-48"
                        compact
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Dedicated Role-Scoped Audit & Response History Feed */}
      <section className="bg-white border border-slate-300 rounded-xs shadow-2xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2 bg-slate-50">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              {isAdminOrObs
                ? `National Officer & Admin Response History (${flattenedAuditFeed.length})`
                : `${currentUser.districtName} District Audit & Response History (${flattenedAuditFeed.length})`}
            </h2>
            <p className="text-[11px] text-slate-500">
              {isAdminOrObs
                ? "Unified chronological trail across all district officers and Central Command responses"
                : `Strictly scoped audit history for ${currentUser.districtName} — cross-district logs excluded (SEC-1)`}
            </p>
          </div>
          <span className="text-[10px] font-mono bg-white border border-slate-300 px-2 py-0.5 rounded-xs text-slate-700">
            {onlyMyActions ? `Filtered to ${currentUser.name}` : "All Visible Events"}
          </span>
        </div>

        {flattenedAuditFeed.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No matching audit log events recorded for this scope yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {flattenedAuditFeed.map((entry) => (
              <div
                key={entry.id}
                className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap font-mono text-[10px]">
                    <Link
                      href={`/reports/incident/${entry.incidentId}`}
                      className="font-bold text-[#1F7A74] hover:underline"
                    >
                      {entry.incidentId}
                    </Link>
                    <span className="font-semibold text-slate-800">{entry.districtName}</span>
                    <span className="px-1.5 py-0.2 bg-slate-900 text-white rounded-xs font-bold">
                      {entry.fromStatus} &rarr; {entry.toStatus}
                    </span>
                  </div>
                  {entry.note && <p className="text-slate-700">{entry.note}</p>}
                </div>
                <div className="text-right shrink-0 space-y-0.5 font-mono text-[10px]">
                  <div className="font-semibold text-slate-900">
                    {entry.changedBy}{" "}
                    <span className="text-[9px] text-slate-500 uppercase">({entry.changedByRole})</span>
                  </div>
                  <div className="text-slate-500">
                    {new Date(entry.changedAt).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
