"use client";

// Incident Dossier & Priority Queue (Screenshot 1 Right Column)
// Displays active cell telemetry, parcel metadata, dispatch action,
// and the sector priority queue table.

import { useState, useMemo } from "react";
import type { DashboardGridCell } from "./grid-cell-layer";

interface IncidentDossierProps {
  selectedCell: DashboardGridCell | null;
  cells?: DashboardGridCell[];
  onOpenReportView: () => void;
  onSelectCellById: (cellId: string) => void;
}

interface PrioritySector {
  id: string;
  name: string;
  frp: number;
  tier: string;
  tierNum: number;
}

const KNOWN_SECTOR_NAMES: Record<string, { name: string; region: string; parcel: string }> = {
  "grid-91": { name: "SANGRUR EAST SECTOR", region: "Dhuri Tehsil • Sangrur District • Punjab Agricultural Belt", parcel: "Benra Rural Link" },
  "grid-92": { name: "DHURI BORDER SECTOR", region: "Dhuri Tehsil • Sangrur District • Punjab", parcel: "Kakarwal Farm Tract" },
  "grid-63": { name: "LUDHIANA WEST SECTOR", region: "Jagraon Tehsil • Ludhiana District • Punjab", parcel: "Raikot Agricultural Corridor" },
  "grid-77": { name: "PATIALA CENTRAL SECTOR", region: "Nabha Tehsil • Patiala District • Punjab", parcel: "Bhadson Agro Belt" },
  "grid-50": { name: "FIROZPUR EAST SECTOR", region: "Zira Tehsil • Firozpur District • Punjab", parcel: "Makhu Basin Field" },
  "grid-118": { name: "SUNAM TEHSIL SECTOR", region: "Sunam Tehsil • Sangrur District • Punjab", parcel: "Dirba Canal Boundary" },
  "grid-66": { name: "PATIALA NORTH SECTOR", region: "Rajpura Tehsil • Patiala District • Punjab", parcel: "Ghanour Rural Range" },
  "grid-48": { name: "AMRITSAR SOUTH SECTOR", region: "Tarn Taran Road • Amritsar District • Punjab", parcel: "Jandiala Guru Sector" },
  "grid-89": { name: "BARNALA CENTRAL SECTOR", region: "Mehal Kalan • Barnala District • Punjab", parcel: "Sehna Crop Belt" },
  "grid-105": { name: "BATHINDA NORTH SECTOR", region: "Rampura Phul • Bathinda District • Punjab", parcel: "Bhagta Bhaika Zone" },
  "grid-135": { name: "KARNAL NORTH SECTOR", region: "Nilokheri Tehsil • Karnal District • Haryana", parcel: "Taraori Rice Corridor" },
};

const DEFAULT_PRIORITY_SECTORS: PrioritySector[] = [
  { id: "grid-91", name: "SANGRUR EAST", frp: 35.1, tier: "T4", tierNum: 4 },
  { id: "grid-63", name: "LUDHIANA WEST", frp: 22.0, tier: "T3", tierNum: 3 },
  { id: "grid-118", name: "SUNAM TEHSIL", frp: 19.8, tier: "T2", tierNum: 2 },
  { id: "grid-92", name: "DHURI BORDER", frp: 16.5, tier: "T2", tierNum: 2 },
  { id: "grid-66", name: "PATIALA NORTH", frp: 12.0, tier: "T1", tierNum: 1 },
];

export default function IncidentDossier({
  selectedCell,
  cells = [],
  onOpenReportView,
  onSelectCellById,
}: IncidentDossierProps) {
  const [taskforceEscalated, setTaskforceEscalated] = useState(false);
  const [inspected, setInspected] = useState(false);

  // Derived metadata from selected cell or fallback to Sangrur East
  const cellId = selectedCell?.id || "grid-91";
  const frp = selectedCell?.maxFrp && selectedCell.maxFrp > 0 ? selectedCell.maxFrp : 35.1;
  const lat = selectedCell?.centerLat ? selectedCell.centerLat.toFixed(4) : "30.2442";
  const lng = selectedCell?.centerLng ? selectedCell.centerLng.toFixed(4) : "75.7920";
  const tierNum = Math.min(Math.max(Math.ceil(frp / 8.5), 1), 7);

  const knownSelected = KNOWN_SECTOR_NAMES[cellId.toLowerCase()];
  const sectorTitle = selectedCell?.district
    ? `${(selectedCell.city || selectedCell.district).toUpperCase()} SECTOR [${(selectedCell.state || "ROI").toUpperCase()}]`
    : (knownSelected?.name || `${cellId.toUpperCase()} SECTOR`);

  const sectorRegion = selectedCell?.subLabel || knownSelected?.region || `Surveillance Sector • Lat ${lat}° N, ${lng}° E • North India ROI`;
  const targetParcel = selectedCell?.parcelName || knownSelected?.parcel || `Rural Agricultural Parcel #${cellId.replace("grid-", "")}`;

  // Dynamically derive top 5 priority sectors from real cells if available
  const prioritySectors: PrioritySector[] = useMemo(() => {
    if (!cells || cells.length === 0) return DEFAULT_PRIORITY_SECTORS;
    const sorted = [...cells]
      .filter((c) => c.maxFrp > 0)
      .sort((a, b) => b.maxFrp - a.maxFrp)
      .slice(0, 5);

    if (sorted.length === 0) return DEFAULT_PRIORITY_SECTORS;

    return sorted.map((c) => {
      const known = KNOWN_SECTOR_NAMES[c.id.toLowerCase()];
      const name = c.shortLabel
        ? `${c.city || c.district} (${c.state === "Punjab" ? "PB" : c.state === "Haryana" ? "HR" : c.state === "Uttar Pradesh" ? "UP" : "ROI"})`
        : (known ? known.name.replace(" SECTOR", "") : `${c.id.toUpperCase()}`);
      const calculatedTier = Math.min(Math.max(Math.ceil(c.maxFrp / 8.5), 1), 7);
      return {
        id: c.id,
        name,
        frp: c.maxFrp,
        tier: `T${calculatedTier}`,
        tierNum: calculatedTier,
      };
    });
  }, [cells]);

  return (
    <div className="flex flex-col gap-3 font-mono text-xs">
      {/* CARD 1: INCIDENT DOSSIER // CELL-XX */}
      <div className="bg-white border border-slate-300 p-4 space-y-3.5 shadow-2xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="text-[11px] font-bold text-black uppercase tracking-wider">
            INCIDENT DOSSIER // {cellId.toUpperCase()}
          </span>
          <span className="bg-black text-white px-2 py-0.5 text-[9px] font-bold tracking-wider">
            CRITICAL
          </span>
        </div>

        {/* Title */}
        <div>
          <h2 className="text-xl font-extrabold text-black tracking-tight font-sans uppercase">
            {sectorTitle}
          </h2>
          <div className="text-[10px] text-slate-500 tracking-wider">
            {sectorRegion}
          </div>
        </div>

        {/* 2x3 Metadata Matrix */}
        <div className="grid grid-cols-2 border border-slate-200 divide-x divide-y divide-slate-200 text-[10px]">
          <div className="p-2 bg-slate-50/50">
            <span className="text-slate-500 block text-[9px]">COORDINATES</span>
            <span className="font-bold text-black">{lat}° N, {lng}° E</span>
          </div>
          <div className="p-2 bg-slate-50/50">
            <span className="text-slate-500 block text-[9px]">TARGET PARCEL</span>
            <span className="font-bold text-black">{targetParcel}</span>
          </div>
          <div className="p-2 bg-slate-50/50">
            <span className="text-slate-500 block text-[9px]">RESIDUE TYPE</span>
            <span className="font-bold text-black">Non-Basmati Paddy</span>
          </div>
          <div className="p-2 bg-slate-50/50">
            <span className="text-slate-500 block text-[9px]">SMOKE CONVECT</span>
            <span className="font-bold text-black">Plume Angle 310°</span>
          </div>
          <div className="p-2 bg-slate-50/50">
            <span className="text-slate-500 block text-[9px]">THERMAL INTENSITY</span>
            <span className="font-bold text-black">{frp.toFixed(1)} MW PEAK FRP</span>
          </div>
          <div className="p-2 bg-slate-50/50">
            <span className="text-slate-500 block text-[9px]">CLASSIFICATION</span>
            <span className="font-bold text-black">Tier {tierNum} of 7 [SEV_MAX]</span>
          </div>
        </div>

        {/* Alert Box with (i) */}
        <div className="border border-slate-200 bg-slate-50 p-2.5 text-[10px] text-slate-700 leading-relaxed flex items-start gap-2">
          <span className="text-black font-bold">ⓘ</span>
          <div>
            Incident <strong className="text-black font-semibold">#INC-2023-91-88</strong> flagged at T-24 min. Automated alert forwarded to Sangrur Deputy Commissioner &amp; Patwari Circle 4. Ground team in transit.
          </div>
        </div>

        {/* Action Controls */}
        <div className="space-y-2 pt-1">
          {/* Primary Action Button */}
          <button
            type="button"
            onClick={onOpenReportView}
            className="w-full bg-black hover:bg-neutral-800 text-white font-mono text-xs py-2.5 px-4 font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>MANAGE / DISPATCH INCIDENT</span>
            <span>&rarr;</span>
          </button>

          {/* Sub Action Buttons */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <button
              type="button"
              onClick={() => setTaskforceEscalated(!taskforceEscalated)}
              className={`p-2 border transition-colors cursor-pointer text-center font-bold tracking-wider ${
                taskforceEscalated
                  ? "bg-black text-white border-black"
                  : "border-slate-300 hover:border-black text-black bg-white"
              }`}
            >
              {taskforceEscalated ? "[ ESCALATED ]" : "TASKFORCE ESCALATE"}
            </button>
            <button
              type="button"
              onClick={() => setInspected(!inspected)}
              className={`p-2 border transition-colors cursor-pointer text-center font-bold tracking-wider ${
                inspected
                  ? "bg-black text-white border-black"
                  : "border-slate-300 hover:border-black text-black bg-white"
              }`}
            >
              {inspected ? "[ INSPECTED ]" : "MARK INSPECTED"}
            </button>
          </div>
        </div>
      </div>

      {/* CARD 2: INDEX 03 // ACTIVE SECTOR PRIORITY QUEUE */}
      <div className="bg-white border border-slate-300 p-4 space-y-2.5 shadow-2xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
          <div>
            <div className="text-[11px] font-bold text-black uppercase tracking-wider">
              INDEX 03 // ACTIVE SECTOR PRIORITY QUEUE
            </div>
            <div className="text-[9px] text-slate-500">
              SORT: FRP_DESCENDING // RUNTIME VERIFIED
            </div>
          </div>
          <span className="border border-slate-300 px-1.5 py-0.5 text-[9px] font-bold text-black">
            {prioritySectors.length} QUEUED
          </span>
        </div>

        {/* Priority Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-[10px] text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-[9px]">
                <th className="py-1 pr-2 font-normal">LOCUS_ID</th>
                <th className="py-1 px-2 font-normal">SECTOR / JURISDICTION</th>
                <th className="py-1 px-2 font-normal text-right">FRP</th>
                <th className="py-1 pl-2 font-normal text-right">TIER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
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
                    <td className="py-1.5 pr-2 font-bold flex items-center gap-1">
                      {isCurrent ? "■" : " "}
                      <span>{sector.id.toUpperCase()}</span>
                    </td>
                    <td className="py-1.5 px-2 text-slate-700">{sector.name}</td>
                    <td className="py-1.5 px-2 text-right font-bold text-black">
                      {sector.frp.toFixed(1)} MW
                    </td>
                    <td className="py-1.5 pl-2 text-right">
                      <span
                        className={`inline-block px-1.5 py-0.2 text-[9px] font-bold ${
                          sector.tierNum >= 4
                            ? "bg-black text-white"
                            : "border border-slate-300 text-slate-700"
                        }`}
                      >
                        {sector.tier}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-[10px]">
          <span className="text-slate-500 text-[9px]">AUDIT BATCH: 2024-10-Q4 // READY</span>
          <button
            type="button"
            onClick={() => window.print()}
            className="border border-black px-2 py-0.5 text-[9px] font-bold text-black hover:bg-black hover:text-white transition-colors cursor-pointer flex items-center gap-1"
          >
            <span>⭳</span>
            <span>EXPORT LEDGER [PDF]</span>
          </button>
        </div>
      </div>
    </div>
  );
}

