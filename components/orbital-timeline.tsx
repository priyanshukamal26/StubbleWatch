"use client";

// Satellite Overpass Timeline Component
// Selects discrete satellite passes for observation filtering (SPEC FR-5).

export interface OrbitalPass {
  id: string;
  timeUtc: string;
  status: "ARCHIVED" | "CURRENT ACTIVE" | "SCHEDULED" | "QUEUED";
  satellite: string;
  sensor: string;
  detail: string;
}

export const DEFAULT_ORBITAL_PASSES: OrbitalPass[] = [
  {
    id: "pass-n21-0614",
    timeUtc: "06:14 UTC (Morning)",
    status: "ARCHIVED",
    satellite: "NOAA-21",
    sensor: "VIIRS 375m",
    detail: "National Morning Pass",
  },
  {
    id: "pass-n20-0828",
    timeUtc: "08:28 UTC (Midday)",
    status: "CURRENT ACTIVE",
    satellite: "NOAA-20",
    sensor: "VIIRS 375m",
    detail: "Peak Harvest Overpass",
  },
  {
    id: "pass-aqua-1105",
    timeUtc: "11:05 UTC (Afternoon)",
    status: "SCHEDULED",
    satellite: "AQUA",
    sensor: "MODIS 1km",
    detail: "Thermal Survey Pass",
  },
  {
    id: "pass-composite",
    timeUtc: "24-Hour Composite",
    status: "CURRENT ACTIVE",
    satellite: "ALL CONSTELLATIONS",
    sensor: "VIIRS + MODIS",
    detail: "All India Daily Summary",
  },
];

interface OrbitalTimelineProps {
  selectedPassId: string;
  onSelectPass: (pass: OrbitalPass) => void;
}

export default function OrbitalTimeline({
  selectedPassId,
  onSelectPass,
}: OrbitalTimelineProps) {
  return (
    <div className="bg-white border border-slate-300 p-3 font-sans space-y-2.5 shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-between text-xs text-slate-600 border-b border-slate-200 pb-1.5">
        <span className="font-semibold text-slate-800 uppercase tracking-wide">
          Satellite Overpass Selection &bull; Discrete Observation Timeline
        </span>
        <span className="text-[11px] text-slate-500 font-mono">IST (UTC+5:30)</span>
      </div>

      {/* 4 Overpass Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {DEFAULT_ORBITAL_PASSES.map((pass) => {
          const isSelected = selectedPassId === pass.id || (selectedPassId === "pass-n20-0828" && pass.id === "pass-n20-0828");
          const isActiveCard = isSelected;

          return (
            <button
              key={pass.id}
              type="button"
              onClick={() => onSelectPass(pass)}
              className={`p-2.5 text-left border rounded-xs transition-all cursor-pointer flex flex-col justify-between h-20 ${
                isActiveCard
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-white text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-xs font-mono">{pass.timeUtc}</span>
                <span
                  className={`px-1.5 py-0.2 text-[9px] font-bold rounded-xs font-mono ${
                    isActiveCard
                      ? "bg-white text-slate-900"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {pass.status}
                </span>
              </div>

              <div>
                <div className="text-xs font-bold tracking-tight">
                  {pass.satellite} &bull; {pass.sensor}
                </div>
                <div
                  className={`text-[10px] ${
                    isActiveCard ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {pass.detail}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
