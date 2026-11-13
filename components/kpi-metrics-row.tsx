"use client";

// KPI Metrics Row Component
// Displays clean, essential administrative statistics:
// Active fire sectors, observed satellite detections, peak radiative power, and coverage.

interface KpiMetricsRowProps {
  activeCellCount: number;
  totalCellCount: number;
  totalDetections: number;
  maxFrp: number;
  peakDistrictName?: string;
  affectedDistrictsCount?: number;
}

export default function KpiMetricsRow({
  activeCellCount,
  totalCellCount = 500,
  totalDetections,
  maxFrp,
  peakDistrictName = "Sangrur, Punjab",
  affectedDistrictsCount = 12,
}: KpiMetricsRowProps) {
  const formatCount = (num: number) => {
    return num.toLocaleString();
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
      {/* 01: Active Burning Sectors */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">Active Fire Sectors</span>
          <span className="text-[10px] bg-red-100 text-red-800 px-1.5 py-0.2 rounded-xs font-mono font-bold">
            LIVE
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {formatCount(activeCellCount)}
          </span>
          <span className="text-xs text-slate-500 font-medium">
            / {totalCellCount} national sectors
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-sans">
          Sectors with confirmed thermal hotspots
        </div>
      </div>

      {/* 02: Total Fire Detections */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">Observed Detections</span>
          <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded-xs font-mono font-semibold">
            VIIRS &bull; MODIS
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {formatCount(totalDetections)}
          </span>
          <span className="text-xs text-slate-500 font-medium font-sans">
            fire clusters
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-sans">
          Satellite sensor detections in current window
        </div>
      </div>

      {/* 03: Peak Thermal Radiative Power */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">Peak Thermal Intensity</span>
          <span className="text-[10px] border border-red-300 text-red-700 px-1.5 py-0.2 rounded-xs font-mono font-bold">
            HIGH FLUX
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {maxFrp.toFixed(1)}
          </span>
          <span className="text-xs text-slate-600 font-bold">
            MW (FRP)
          </span>
        </div>
        <div className="text-[11px] text-slate-600 font-sans truncate" title={peakDistrictName}>
          Highest intensity in <span className="font-semibold text-slate-900">{peakDistrictName}</span>
        </div>
      </div>

      {/* 04: Affected Districts */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">Affected Districts</span>
          <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-xs font-mono font-bold">
            ACTION QUEUE
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {affectedDistrictsCount}
          </span>
          <span className="text-xs text-slate-500 font-medium font-sans">
            districts flagged
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-sans">
          Jurisdictions with active enforcement needs
        </div>
      </div>
    </div>
  );
}
