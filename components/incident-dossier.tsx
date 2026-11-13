"use client";

// Incident Dossier & Priority Queue Component
// Clean administrative inspector showing selected sector telemetry,
// district assignment, role-based action controls, and high-priority sectors list.

import { useState, useMemo } from "react";
import type { DashboardGridCell } from "./grid-cell-layer";
import {
  type UserSession,
  validateDistrictAccess,
  canModifyIncidents,
  isCentralAdmin,
  getLocalDistrictAuthority,
} from "@/lib/auth";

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
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const cellId = selectedCell?.id || "grid-91";
  const frp = selectedCell?.maxFrp && selectedCell.maxFrp > 0 ? selectedCell.maxFrp : 35.1;
  const fireCount = selectedCell?.realFireCount ?? (selectedCell?.detectionCount || 0);
  const districtName = selectedCell?.district || "Sangrur";
  const stateName = selectedCell?.state || "Punjab";
  const cityName = selectedCell?.city || districtName;
  const lat = selectedCell?.centerLat ? selectedCell.centerLat.toFixed(4) : "30.2442";
  const lng = selectedCell?.centerLng ? selectedCell.centerLng.toFixed(4) : "75.7920";

  // Automatically determine the designated local administrative authority for this district
  const localAuthority = getLocalDistrictAuthority(districtName, stateName);

  // Check RBAC permission for this sector
  const hasDistrictJurisdiction = validateDistrictAccess(currentUser, selectedCell?.district);
  const canAct = canModifyIncidents(currentUser) && hasDistrictJurisdiction;

  // Deriving top priority sectors across the country from real data
  const prioritySectors: PrioritySector[] = useMemo(() => {
    if (!cells || cells.length === 0) {
      return [
        { id: "grid-91", name: "Sangrur Sector", district: "Sangrur", state: "Punjab", frp: 35.1, fireCount: 2 },
        { id: "grid-63", name: "Ludhiana West", district: "Ludhiana", state: "Punjab", frp: 22.0, fireCount: 1 },
        { id: "grid-135", name: "Karnal Sector", district: "Karnal", state: "Haryana", frp: 19.8, fireCount: 1 },
        { id: "grid-105", name: "Bathinda Core", district: "Bathinda", state: "Punjab", frp: 18.5, fireCount: 1 },
        { id: "grid-143", name: "Bulandshahr Belt", district: "Bulandshahr", state: "Uttar Pradesh", frp: 15.2, fireCount: 1 },
      ];
    }

    const activeList = cells.filter((c) => (c.realFireCount && c.realFireCount > 0) || c.maxFrp > 5);
    const sorted = [...activeList].sort((a, b) => b.maxFrp - a.maxFrp).slice(0, 6);

    if (sorted.length === 0) {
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
  }, [cells, cellId, cityName, districtName, stateName, frp, fireCount]);

  const handleQuickDispatch = () => {
    if (!canAct) {
      if (currentUser.role === "observer") {
        setActionNotice("Action Restricted: Public observer account has read-only access.");
      } else {
        setActionNotice(`Action Restricted: Sector is in ${districtName}. You are authorized for ${currentUser.districtName} only.`);
      }
      return;
    }
    setActionNotice(`Dispatch order routed to ${localAuthority.name} (${districtName} District Squad).`);
  };

  return (
    <div className="flex flex-col gap-3 font-mono text-xs">
      {/* CARD 1: INCIDENT OVERVIEW & ACTION */}
      <div className="bg-white border border-slate-300 p-4 space-y-3.5 shadow-2xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider font-sans">
            Sector Incident Dossier
          </span>
          <span className="text-[10px] font-mono bg-slate-900 text-white px-2 py-0.5 rounded-xs font-semibold">
            {cellId.toUpperCase()}
          </span>
        </div>

        {/* Title */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 font-sans">
            {cityName} Sector, {districtName}
          </h2>
          <div className="text-[11px] text-slate-500 font-sans">
            State: <span className="font-semibold text-slate-700">{stateName}</span> &bull; Coordinates: {lat}° N, {lng}° E
          </div>
        </div>

        {/* Clear Data Matrix */}
        <div className="grid grid-cols-2 gap-2 text-[11px] font-sans">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xs">
            <span className="text-slate-500 text-[10px] block uppercase font-medium">Thermal Intensity</span>
            <span className="text-base font-bold text-slate-900 font-mono">
              {frp.toFixed(1)} <span className="text-xs font-normal">MW (FRP)</span>
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xs">
            <span className="text-slate-500 text-[10px] block uppercase font-medium">Detected Clusters</span>
            <span className="text-base font-bold text-slate-900 font-mono">
              {fireCount > 0 ? `${fireCount} active` : "Baseline nominal"}
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xs">
            <span className="text-slate-500 text-[10px] block uppercase font-medium">Local Authority</span>
            <span className="font-semibold text-slate-800 text-xs block truncate" title={`${localAuthority.name} (${localAuthority.designation})`}>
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
                : hasDistrictJurisdiction
                ? "Local District Authority"
                : "Restricted (Outside Jurisdiction)"}
            </span>
          </div>
        </div>

        {/* Action feedback notice if any */}
        {actionNotice && (
          <div
            className={`p-2 rounded-xs text-[11px] font-sans border ${
              actionNotice.includes("Restricted")
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-emerald-50 border-emerald-300 text-emerald-900"
            }`}
          >
            {actionNotice}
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
              onClick={handleQuickDispatch}
              className={`p-2 border rounded-xs text-xs font-medium transition-colors cursor-pointer text-center ${
                canAct
                  ? "border-slate-300 hover:border-black text-slate-900 bg-white"
                  : "border-slate-200 text-slate-400 bg-slate-50"
              }`}
            >
              Dispatch Squad
            </button>
            <button
              type="button"
              onClick={() => {
                setActionNotice(`Audit report generated for Sector ${cellId.toUpperCase()} (${districtName}).`);
              }}
              className="p-2 border border-slate-300 hover:border-black text-slate-900 bg-white rounded-xs text-xs font-medium transition-colors cursor-pointer text-center"
            >
              Log Observation
            </button>
          </div>
        </div>
      </div>

      {/* CARD 2: PRIORITY HOTSPOT QUEUE */}
      <div className="bg-white border border-slate-300 p-4 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div>
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wide font-sans">
              High Priority Hotspots
            </div>
            <div className="text-[10px] text-slate-500 font-sans">
              Ranked by Thermal Radiative Power
            </div>
          </div>
          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-semibold rounded-xs font-mono">
            {prioritySectors.length} Active
          </span>
        </div>

        {/* Priority Table */}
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
                      <span className="text-[10px] text-blue-700 hover:underline">
                        View &rarr;
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
