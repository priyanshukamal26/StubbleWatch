"use client";

// Incident Dossier & Priority Queue Component
// Connects directly to React Query (incidents & dispatch mutations) and /reports links.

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
import { filterSectorIncidents, type SectorCaseFilter } from "@/lib/incident-types";
import { useCreateIncident, useIncidents } from "@/hooks/use-incidents";
import IncidentStatusBadge from "./incident-status-badge";

interface IncidentDossierProps {
  selectedCell: DashboardGridCell | null;
  cells?: DashboardGridCell[];
  currentUser: UserSession;
  onSelectCellById: (cellId: string) => void;
  onOpenDrawer: (incidentId?: string) => void;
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
  onSelectCellById,
  onOpenDrawer,
}: IncidentDossierProps) {
  const incidentsQuery = useIncidents(currentUser.id);
  const createIncidentMutation = useCreateIncident();
  const allIncidents = useMemo(
    () => incidentsQuery.data?.incidents || [],
    [incidentsQuery.data?.incidents]
  );

  const [actionNotice, setActionNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [dispatching, setDispatching] = useState(false);
  const [caseFilter, setCaseFilter] = useState<SectorCaseFilter>("All");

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
    const matches = allIncidents.filter(
      (i) => i.gridCellId.toLowerCase() === cellId.toLowerCase()
    );
    const rank = { Pending: 0, "Under Review": 1, Resolved: 2 } as const;
    return [...matches].sort((a, b) => {
      const rDiff = rank[a.status] - rank[b.status];
      if (rDiff !== 0) return rDiff;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [allIncidents, cellId]);

  const existingIncident = sectorIncidents[0];
  const filteredSectorIncidents = useMemo(
    () => filterSectorIncidents(sectorIncidents, caseFilter),
    [sectorIncidents, caseFilter]
  );
  const openCount = useMemo(
    () => sectorIncidents.filter((i) => i.status !== "Resolved").length,
    [sectorIncidents]
  );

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
    const sorted = [...activeList].sort((a, b) => b.maxFrp - a.maxFrp).slice(0, 5);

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
      const created = await createIncidentMutation.mutateAsync({
        userId: currentUser.id,
        gridCellId: cellId,
        districtId: targetDistrictId,
        districtName,
        state: stateName,
        assigneeId: localAuthority.userId || currentUser.id,
        note: `Rapid patrol dispatched to ${cityName}, ${districtName} (${fireCount} detections, ${frp.toFixed(1)} MW peak FRP).`,
      });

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
    <div className="flex flex-col gap-3.5 font-mono text-xs">
      {/* CARD 1: INCIDENT OVERVIEW & ACTION */}
      <div className="bg-white border border-[#DEDCD1] rounded-md p-4 space-y-3.5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#E2DFD5] pb-2.5">
          <span className="text-[11px] font-bold text-[#5E5D59] uppercase tracking-[0.1em] font-sans">
            Sector Incident Dossier
          </span>
          <span className="text-[10px] font-mono bg-[#141413] text-[#FAF9F5] px-2 py-0.5 rounded-xs font-semibold">
            {cellId.toUpperCase()}
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#141413] font-sans">
              {cityName} Sector, {districtName}
            </h2>
            <div className="text-[11px] text-[#5E5D59] font-sans">
              State: <span className="font-semibold text-[#141413]">{stateName}</span> &bull; {lat}° N, {lng}° E
            </div>
          </div>
          {existingIncident && <IncidentStatusBadge status={existingIncident.status} compact />}
        </div>

        {/* Data Matrix */}
        <div className="grid grid-cols-2 gap-2 text-[11px] font-sans">
          <div className="p-2.5 bg-[#FAF9F5] border border-[#E2DFD5] rounded-md">
            <span className="text-[#87867F] text-[10px] block uppercase font-medium tracking-wide">Thermal Intensity</span>
            <span className="text-base font-bold text-[#141413] font-mono">
              {frp.toFixed(1)} <span className="text-xs font-normal text-[#5E5D59]">MW</span>
            </span>
          </div>

          <div className="p-2.5 bg-[#FAF9F5] border border-[#E2DFD5] rounded-md">
            <span className="text-[#87867F] text-[10px] block uppercase font-medium tracking-wide">Detected Clusters</span>
            <span className="text-base font-bold text-[#141413] font-mono">
              {fireCount > 0 ? `${fireCount} active` : "Baseline clear"}
            </span>
          </div>

          <div className="p-2.5 bg-[#FAF9F5] border border-[#E2DFD5] rounded-md">
            <span className="text-[#87867F] text-[10px] block uppercase font-medium tracking-wide">Local Authority</span>
            <span
              className="font-semibold text-[#141413] text-xs block truncate"
              title={`${localAuthority.name} (${localAuthority.designation})`}
            >
              {localAuthority.name}
            </span>
          </div>

          <div className="p-2.5 bg-[#FAF9F5] border border-[#E2DFD5] rounded-md">
            <span className="text-[#87867F] text-[10px] block uppercase font-medium tracking-wide">Access Status</span>
            <span
              className={`text-xs font-semibold ${
                hasDistrictJurisdiction ? "text-emerald-700" : "text-[#B85A3A]"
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

        {/* Sector Cases List (scales cleanly for 5+ incidents in a sector) */}
        {sectorIncidents.length > 0 ? (
          <div className="bg-[#FAF9F5] border border-[#DEDCD1] rounded-md font-sans overflow-hidden">
            <div className="px-2.5 py-2 border-b border-[#E2DFD5] flex items-center justify-between gap-2 flex-wrap bg-[#F0EEE6]/70">
              <div className="text-[10px] font-mono font-bold text-[#141413]">
                {sectorIncidents.length} Case{sectorIncidents.length > 1 ? "s" : ""} on Sector
                <span className="font-normal text-[#5E5D59]">
                  {" "}({openCount} open, {sectorIncidents.length - openCount} resolved)
                </span>
              </div>
              {sectorIncidents.length > 1 && (
                <div className="flex items-center gap-0.5 border border-[#DEDCD1] bg-white rounded-md p-0.5">
                  {(["All", "Open", "Resolved"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCaseFilter(f)}
                      className={`px-1.5 py-0.5 text-[9px] font-semibold rounded-xs cursor-pointer transition-colors ${
                        caseFilter === f
                          ? "bg-[#141413] text-[#FAF9F5]"
                          : "text-[#5E5D59] hover:text-[#141413]"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {filteredSectorIncidents.length === 0 ? (
              <div className="p-2.5 text-[11px] text-[#87867F]">
                No {caseFilter.toLowerCase()} cases on this sector.
              </div>
            ) : (
              <ul className="max-h-52 overflow-y-auto divide-y divide-[#E2DFD5]">
                {filteredSectorIncidents.map((inc) => {
                  const lastLog = inc.statusLogs?.[0];
                  const snippet = lastLog?.note || inc.note || "No notes logged.";
                  const dateStr = new Date(inc.updatedAt || inc.createdAt).toLocaleDateString(
                    "en-IN",
                    { day: "2-digit", month: "short" }
                  );
                  return (
                    <li key={inc.id}>
                      <button
                        type="button"
                        onClick={() => onOpenDrawer(inc.id)}
                        className="w-full text-left p-2.5 hover:bg-white transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono font-bold text-[11px] text-[#141413] truncate">
                              {inc.id}
                            </span>
                            <IncidentStatusBadge status={inc.status} compact />
                          </div>
                          <span className="font-mono text-[10px] text-[#87867F] shrink-0">
                            {dateStr} &bull; {inc.statusLogs?.length || 0} log
                            {(inc.statusLogs?.length || 0) === 1 ? "" : "s"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5E5D59] line-clamp-1">{snippet}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
          <div className="p-2.5 bg-[#FAF9F5] border border-dashed border-[#DEDCD1] rounded-md text-[11px] text-[#5E5D59] font-sans">
            No field incident logged yet for <strong className="text-[#141413]">{cellId.toUpperCase()}</strong>.
          </div>
        )}

        {actionNotice && (
          <div
            role={actionNotice.isError ? "alert" : "status"}
            className={`p-2 rounded-md text-[11px] font-sans border ${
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
            onClick={() => onOpenDrawer(existingIncident?.id)}
            className="w-full bg-[#141413] hover:bg-[#2A2A27] text-[#FAF9F5] text-xs py-2.5 px-4 font-semibold rounded-md flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
          >
            <span>Inspect Detections, History &amp; Respond</span>
          </button>

          <button
            type="button"
            disabled={dispatching}
            onClick={handleQuickDispatch}
            className={`w-full p-2 border rounded-md text-xs font-medium transition-colors cursor-pointer text-center ${
              canAct
                ? "border-[#DEDCD1] hover:border-[#141413] text-[#141413] bg-white hover:bg-[#FAF9F5]"
                : "border-[#E2DFD5] text-[#87867F] bg-[#F0EEE6]"
            }`}
          >
            {dispatching ? "Dispatching..." : "Quick Dispatch Field Squad"}
          </button>

          <Link
            href={
              !isCentralAdmin(currentUser) && currentUser.districtId && !hasDistrictJurisdiction
                ? `/reports?district=${encodeURIComponent(currentUser.districtId)}`
                : `/reports?district=${encodeURIComponent(targetDistrictId)}`
            }
            className="block w-full text-center py-1.5 text-[11px] font-semibold text-[#5E5D59] hover:text-[#B85A3A] border border-[#E2DFD5] rounded-md bg-[#FAF9F5] hover:bg-white transition-colors"
          >
            {!isCentralAdmin(currentUser) && currentUser.districtId && !hasDistrictJurisdiction
              ? `Open My District Report (${currentUser.districtName})`
              : `Open ${districtName} District Report`}
          </Link>
        </div>
      </div>

      {/* CARD 2: PRIORITY HOTSPOT QUEUE (Strictly District-Scoped for Officers; National for Central/Observer) */}
      <div className="bg-white border border-[#DEDCD1] rounded-md p-4 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#E2DFD5] pb-2.5 gap-2">
          <div>
            <div className="text-xs font-bold text-[#141413] uppercase tracking-[0.08em] font-sans">
              {districtScoped
                ? `${currentUser.districtName} Priority Sectors`
                : "High Priority Hotspots"}
            </div>
            <div className="text-[10px] text-[#87867F] font-sans">
              {districtScoped
                ? `Scoped strictly to ${currentUser.districtName} jurisdiction`
                : "Ranked by Thermal Radiation Power"}
            </div>
          </div>
          <span
            className={`px-2 py-0.5 text-[10px] font-semibold rounded-full font-mono ${
              districtScoped
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-[#F0EEE6] text-[#5E5D59] border border-[#E2DFD5]"
            }`}
          >
            {prioritySectors.length} {districtScoped ? "In-District" : "Active"}
          </span>
        </div>

        {prioritySectors.length === 0 ? (
          <div className="p-4 bg-[#FAF9F5] border border-[#E2DFD5] rounded-md text-[11px] text-[#5E5D59] font-sans space-y-1">
            <div className="font-semibold text-[#141413]">
              All {currentUser.districtName} sectors nominal
            </div>
            <p>No active thermal hotspots above baseline currently detected in {currentUser.districtName}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-xs text-left font-sans">
            <thead>
              <tr className="border-b border-[#E2DFD5] text-[#87867F] text-[10px] uppercase tracking-wider">
                <th className="py-1.5 pr-2 font-medium">District &bull; Sector</th>
                <th className="py-1.5 px-2 font-medium text-right">Fires</th>
                <th className="py-1.5 px-2 font-medium text-right">Intensity</th>
                <th className="py-1.5 pl-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD5]/70 font-mono text-[11px]">
              {prioritySectors.map((sector) => {
                const isCurrent = cellId.toLowerCase() === sector.id.toLowerCase();
                return (
                  <tr
                    key={sector.id}
                    onClick={() => onSelectCellById(sector.id)}
                    className={`cursor-pointer transition-colors ${
                      isCurrent
                        ? "bg-[#F0EEE6] font-bold"
                        : "hover:bg-[#FAF9F5] text-[#141413]"
                    }`}
                  >
                    <td className="py-2 pr-2">
                      <div className="font-semibold text-[#141413] font-sans text-xs">
                        {sector.name}
                      </div>
                      <div className="text-[10px] text-[#87867F] font-sans">
                        {sector.district}, {sector.state}
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-[#5E5D59] tabular-nums">
                      {sector.fireCount.toLocaleString()}
                    </td>
                    <td className="py-2 px-2 text-right font-bold text-[#141413]">
                      {sector.frp.toFixed(1)} MW
                    </td>
                    <td className="py-2 pl-2 text-right font-sans">
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-[#FDF2EE] text-[#B85A3A] border border-[#EAC3B5] hover:bg-[#F9E3DA] transition-colors">
                        View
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
