"use client";

// Incident Dossier & Priority Queue Component
// Connects directly to Redux Toolkit (dispatching real incidents), Zustand UI drawer toggle,
// React Query report/incidents invalidation, and /reports links.

import { useState, useMemo } from "react";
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
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { createIncidentThunk, selectAllIncidents } from "@/lib/incidents-slice";
import { useIncidents } from "@/hooks/use-incidents";
import { useDashboardUiStore } from "@/lib/ui-store";
import IncidentStatusBadge from "./incident-status-badge";

interface IncidentDossierProps {
  selectedCell: DashboardGridCell | null;
  cells?: DashboardGridCell[];
  currentUser: UserSession;
  onOpenReportView: () => void;
  onSelectCellById: (cellId: string) => void;
}

interface PrioritySector {
  id: string;
  name: string;
  district: string;
  state: string;
  frp: number;
  fireCount: number;
}

export default function IncidentDossier({
  selectedCell,
  cells = [],
  currentUser,
  onOpenReportView,
  onSelectCellById,
}: IncidentDossierProps) {
  const dispatch = useAppDispatch();
  const reduxIncidents = useAppSelector(selectAllIncidents);
  const { invalidateIncidents } = useIncidents(currentUser.id);
  const setDrawerOpen = useDashboardUiStore((s) => s.setDrawerOpen);

  const [actionNotice, setActionNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [dispatching, setDispatching] = useState(false);

  const cellId = selectedCell?.id || cells[0]?.id || "grid-91";
  const frp = selectedCell?.maxFrp && selectedCell.maxFrp > 0 ? selectedCell.maxFrp : 0;
  const fireCount = selectedCell?.realFireCount ?? (selectedCell?.detectionCount || 0);
  const districtName = selectedCell?.district || "Sangrur";
  const stateName = selectedCell?.state || "Punjab";
  const cityName = selectedCell?.city || districtName;
  const targetDistrictId = selectedCell?.districtId || normalizeDistrictId(districtName);
  const lat = selectedCell?.centerLat ? selectedCell.centerLat.toFixed(4) : "30.2458";
  const lng = selectedCell?.centerLng ? selectedCell.centerLng.toFixed(4) : "75.8421";

  const localAuthority = getLocalDistrictAuthority(districtName, stateName);
  const readOnly = isReadOnlyUser(currentUser);
  const districtScoped = isDistrictScopedOfficer(currentUser);
  const hasDistrictJurisdiction = validateDistrictAccess(currentUser, targetDistrictId);
  const canAct = canModifyIncidents(currentUser) && hasDistrictJurisdiction;

  // Strictly match incidents belonging to THIS sector (fixes cross-sector district fallback collision)
  const sectorIncidents = useMemo(() => {
    const matches = reduxIncidents.filter(
      (i) => i.gridCellId.toLowerCase() === cellId.toLowerCase()
    );
    const rank = { Pending: 0, "Under Review": 1, Resolved: 2 } as const;
    return [...matches].sort((a, b) => {
      const rDiff = rank[a.status] - rank[b.status];
      if (rDiff !== 0) return rDiff;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [reduxIncidents, cellId]);

  const existingIncident = sectorIncidents[0];
  const latestAuditLog = existingIncident?.statusLogs?.[0] || null;

  // Visible RBAC differentiation: District Officers see strictly their district's sectors;
  // Central Command & Read-Only Monitors see All-India top hotspots by FRP.
  const prioritySectors: PrioritySector[] = useMemo(() => {
    const scopedPool =
      districtScoped && currentUser.districtId
        ? cells.filter(
            (c) =>
              normalizeDistrictId(c.districtId || c.district) ===
              normalizeDistrictId(currentUser.districtId)
          )
        : cells;

    const activeList = scopedPool.filter(
      (c) => (c.realFireCount && c.realFireCount > 0) || c.detectionCount > 0
    );
    const sorted = [...activeList].sort((a, b) => b.maxFrp - a.maxFrp).slice(0, 6);

    if (sorted.length === 0) {
      if (districtScoped) return [];
      return [
        { id: cellId, name: `${cityName} Sector`, district: districtName, state: stateName, frp, fireCount },
      ];
    }

    return sorted.map((c) => ({
      id: c.id,
      name: c.shortLabel || `${c.city || c.district}`,
      district: c.district || "District",
      state: c.state || "State",
      frp: c.maxFrp,
      fireCount: c.realFireCount || c.detectionCount || 1,
    }));
  }, [cells, districtScoped, currentUser.districtId, cellId, cityName, districtName, stateName, frp, fireCount]);

  // Creates a real incident in PostgreSQL / Redux Store & updates District + Central Reports
  const handleQuickDispatch = async () => {
    if (!canAct) {
      setActionNotice({
        text: readOnly
          ? "Action Restricted: Read-only observer / unassigned account cannot dispatch incidents."
          : `Action Restricted: Sector is in ${districtName}. You are authorized for ${currentUser.districtName} only.`,
        isError: true,
      });
      return;
    }

    setDispatching(true);
    setActionNotice(null);
    try {
      const created = await dispatch(
        createIncidentThunk({
          userId: currentUser.id,
          gridCellId: cellId,
          districtId: targetDistrictId,
          districtName,
          state: stateName,
          assigneeId: localAuthority.userId || currentUser.id,
          note: `Rapid patrol dispatched to ${cityName}, ${districtName} (${fireCount} detections, ${frp.toFixed(1)} MW peak FRP).`,
        })
      ).unwrap();

      invalidateIncidents();
      setActionNotice({
        text: `Incident ${created.id} created & assigned to ${localAuthority.name}.`,
        isError: false,
      });
    } catch (err) {
      setActionNotice({
        text: (err as Error).message || "Dispatch failed.",
        isError: true,
      });
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 font-mono text-xs">
      {/* CARD 1: INCIDENT OVERVIEW & ACTION */}
      <div className="bg-white border border-slate-300 p-4 space-y-3.5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-sans">
            Sector Incident Dossier
          </span>
          <span className="text-[10px] font-mono bg-slate-900 text-white px-2 py-0.5 rounded-xs font-semibold">
            {cellId.toUpperCase()}
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-sans">
              {cityName} Sector, {districtName}
            </h2>
            <div className="text-[11px] text-slate-500 font-sans">
              State: <span className="font-semibold text-slate-700">{stateName}</span> &bull; {lat}° N, {lng}° E
            </div>
          </div>
          {existingIncident && <IncidentStatusBadge status={existingIncident.status} compact />}
        </div>

        {/* Data Matrix */}
        <div className="grid grid-cols-2 gap-2 text-[11px] font-sans">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xs">
            <span className="text-slate-500 text-[10px] block uppercase font-medium">Thermal Intensity</span>
            <span className="text-base font-bold text-slate-900 font-mono">
              {frp.toFixed(1)} <span className="text-xs font-normal">MW</span>
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xs">
            <span className="text-slate-500 text-[10px] block uppercase font-medium">Detected Clusters</span>
            <span className="text-base font-bold text-slate-900 font-mono">
              {fireCount > 0 ? `${fireCount} active` : "Baseline clear"}
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xs">
            <span className="text-slate-500 text-[10px] block uppercase font-medium">Local Authority</span>
            <span
              className="font-semibold text-slate-800 text-xs block truncate"
              title={`${localAuthority.name} (${localAuthority.designation})`}
            >
              {localAuthority.name}
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xs">
            <span className="text-slate-500 text-[10px] block uppercase font-medium">Access Status</span>
            <span
              className={`text-xs font-semibold ${
                hasDistrictJurisdiction ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {isCentralAdmin(currentUser)
                ? "Full Central Access"
                : readOnly
                ? "Observer Read-Only"
                : hasDistrictJurisdiction
                ? "Authorized District"
                : "Foreign (403 Lock)"}
            </span>
          </div>
        </div>

        {/* Sector Case Snapshot & Latest Response */}
        {existingIncident ? (
          <div className="p-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xs space-y-1 font-sans">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="font-bold text-slate-800">
                {existingIncident.id} ({sectorIncidents.length} case
                {sectorIncidents.length > 1 ? "s" : ""} on sector)
              </span>
              <span className="text-slate-500">
                {existingIncident.statusLogs?.length || 0} log{(existingIncident.statusLogs?.length || 0) === 1 ? "" : "s"}
              </span>
            </div>
            {latestAuditLog ? (
              <div className="text-[11px] text-slate-600 line-clamp-2">
                <span className="font-semibold text-slate-800">Last response ({latestAuditLog.changedBy}):</span>{" "}
                {latestAuditLog.note}
              </div>
            ) : (
              <div className="text-[11px] text-slate-600 line-clamp-2">{existingIncident.note}</div>
            )}
          </div>
        ) : (
          <div className="p-2 bg-slate-50 border border-dashed border-slate-300 rounded-xs text-[11px] text-slate-500 font-sans">
            No field incident logged yet for <strong>{cellId.toUpperCase()}</strong>.
          </div>
        )}

        {actionNotice && (
          <div
            role={actionNotice.isError ? "alert" : "status"}
            className={`p-2 rounded-xs text-[11px] font-sans border ${
              actionNotice.isError
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-emerald-50 border-emerald-300 text-emerald-900"
            }`}
          >
            {actionNotice.text}
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pt-1 font-sans">
          <button
            type="button"
            onClick={onOpenReportView}
            className="w-full bg-slate-900 hover:bg-black text-white text-xs py-2.5 px-4 font-semibold rounded-xs flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs"
          >
            <span>Review &amp; Track Incident Workflow</span>
            <span>&rarr;</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={dispatching}
              onClick={handleQuickDispatch}
              className={`p-2 border rounded-xs text-xs font-medium transition-colors cursor-pointer text-center ${
                canAct
                  ? "border-slate-300 hover:border-black text-slate-900 bg-white"
                  : "border-slate-200 text-slate-400 bg-slate-50"
              }`}
            >
              {dispatching ? "Dispatching..." : "Dispatch Squad"}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="p-2 border border-[#1F7A74] hover:bg-[#EEF9F8] text-[#1F7A74] bg-white rounded-xs text-xs font-semibold transition-colors cursor-pointer text-center"
            >
              Detections &amp; Form
            </button>
          </div>

          <Link
            href={
              !isCentralAdmin(currentUser) && currentUser.districtId && !hasDistrictJurisdiction
                ? `/reports/${currentUser.districtId}`
                : `/reports/${targetDistrictId}`
            }
            className="block w-full text-center py-1.5 text-[11px] font-semibold text-slate-600 hover:text-[#1F7A74] border border-slate-200 rounded-xs bg-slate-50 hover:bg-white transition-colors"
          >
            {!isCentralAdmin(currentUser) && currentUser.districtId && !hasDistrictJurisdiction
              ? `Open My District Report (${currentUser.districtName}) →`
              : `Open ${districtName} District Report →`}
          </Link>
        </div>
      </div>

      {/* CARD 2: PRIORITY HOTSPOT QUEUE (Strictly District-Scoped for Officers; National for Central/Observer) */}
      <div className="bg-white border border-slate-300 p-4 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 gap-2">
          <div>
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wide font-sans">
              {districtScoped
                ? `${currentUser.districtName} Priority Sectors`
                : "High Priority Hotspots"}
            </div>
            <div className="text-[10px] text-slate-500 font-sans">
              {districtScoped
                ? `Scoped strictly to ${currentUser.districtName} jurisdiction`
                : "All-India Ranked by Thermal Radiative Power"}
            </div>
          </div>
          <span
            className={`px-2 py-0.5 text-[10px] font-semibold rounded-xs font-mono ${
              districtScoped
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {prioritySectors.length} {districtScoped ? "In-District" : "Active"}
          </span>
        </div>

        {prioritySectors.length === 0 ? (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xs text-[11px] text-slate-600 font-sans space-y-1">
            <div className="font-semibold text-slate-800">
              All {currentUser.districtName} sectors nominal
            </div>
            <p>No active thermal hotspots above baseline currently detected in {currentUser.districtName}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-xs text-left font-sans">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-[10px]">
                <th className="py-1.5 pr-2 font-medium">District &bull; Sector</th>
                <th className="py-1.5 px-2 font-medium text-right">Intensity</th>
                <th className="py-1.5 pl-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {prioritySectors.map((sector) => {
                const isCurrent = cellId.toLowerCase() === sector.id.toLowerCase();
                return (
                  <tr
                    key={sector.id}
                    onClick={() => onSelectCellById(sector.id)}
                    className={`cursor-pointer transition-colors ${
                      isCurrent
                        ? "bg-slate-100 font-bold"
                        : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <td className="py-2 pr-2">
                      <div className="font-semibold text-slate-900 font-sans text-xs">
                        {sector.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-sans">
                        {sector.district}, {sector.state}
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right font-bold text-slate-900">
                      {sector.frp.toFixed(1)} MW
                    </td>
                    <td className="py-2 pl-2 text-right font-sans">
                      <span className="text-[10px] text-[#1F7A74] font-semibold hover:underline">
                        View &rarr;
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
