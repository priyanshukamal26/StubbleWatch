"use client";

// Orbital Receptivity Timeline (Screenshot 1)
// 4-card cadence controller snapping strictly to discrete satellite passes.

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
    timeUtc: "06:14 UTC",
    status: "ARCHIVED",
    satellite: "NOAA-21",
    sensor: "VIIRS",
    detail: "375m • 909 Detections",
  },
  {
    id: "pass-n20-0828",
    timeUtc: "08:28 UTC",
    status: "CURRENT ACTIVE",
    satellite: "NOAA-20",
    sensor: "VIIRS",
    detail: "375m • 1,495 Detections",
  },
  {
    id: "pass-aqua-1105",
    timeUtc: "11:05 UTC",
    status: "SCHEDULED",
    satellite: "AQUA",
    sensor: "MODIS",
    detail: "1000m • 1,836 Detections",
  },
  {
    id: "pass-s3-1440",
    timeUtc: "14:40 UTC",
    status: "QUEUED",
    satellite: "SENTINEL-3",
    sensor: "SLSTR",
    detail: "500m • Night Track",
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
    <div className="bg-white border border-slate-300 p-3 font-mono space-y-2.5">
      {/* Header */}
      <div className="flex items-center justify-between text-[11px] text-slate-600 border-b border-slate-200 pb-1.5">
        <span className="font-semibold text-black uppercase tracking-wider">
          ORBITAL RECEPTIVITY TIMELINE // LEO MULTI-CONSTELLATION OVERPASS CADENCE
        </span>
        <span className="text-[10px] text-slate-500">UTC+05:30 IST REF</span>
      </div>

      {/* 4 Overpass Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {DEFAULT_ORBITAL_PASSES.map((pass) => {
          const isSelected = selectedPassId === pass.id || (selectedPassId === "pass-n20-0828" && pass.status === "CURRENT ACTIVE");
          const isActiveCard = isSelected;

          return (
            <button
              key={pass.id}
              type="button"
              onClick={() => onSelectPass(pass)}
              className={`p-2.5 text-left border transition-all cursor-pointer flex flex-col justify-between h-20 ${
                isActiveCard
                  ? "bg-black text-white border-black shadow-xs ring-1 ring-black"
                  : "bg-white text-black border-slate-200 hover:border-black"
              }`}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-xs">{pass.timeUtc}</span>
                <span
                  className={`px-1 py-0.5 text-[8px] font-bold tracking-wider ${
                    isActiveCard
                      ? "bg-white text-black"
                      : "border border-slate-300 text-slate-600"
                  }`}
                >
                  {pass.status}
                </span>
              </div>

              <div>
                <div className="text-xs font-bold tracking-tight">
                  {pass.satellite} / {pass.sensor}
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

