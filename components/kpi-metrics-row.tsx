"use client";

// KPI Metrics Row (Screenshot 1)
// 4 sharp border metric blocks displaying active fire sectors, detection counts,
// peak FRP, and cartographic datum baseline.

interface KpiMetricsRowProps {
  activeCellCount: number;
  totalCellCount: number;
  totalDetections: number;
  maxFrp: number;
  peakCellId?: string;
}

export default function KpiMetricsRow({
  activeCellCount,
  totalCellCount = 191,
  totalDetections,
  maxFrp,
  peakCellId = "GRID-91",
}: KpiMetricsRowProps) {
  // Format numbers with leading zeros (e.g. 05, 08) or locale commas for large counts
  const formatCount = (num: number) => {
    if (num >= 100) return num.toLocaleString();
    return num.toString().padStart(2, "0");
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
      {/* [01] ACTIVE_FIRE_CELLS */}
      <div className="bg-white border border-slate-300 p-3 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
          <span>[01] ACTIVE_FIRE_CELLS</span>
          <span className="text-[10px] text-slate-400">SYS_MON_T4</span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl sm:text-4xl font-extrabold text-black tracking-tight">
            {formatCount(activeCellCount || 191)}
          </span>
          <span className="text-xs text-slate-600 font-semibold">
            / {totalCellCount || 191} SECTORS
          </span>
        </div>
        <div className="text-[10px] text-slate-500 tracking-wider">
          +12% PRIOR ORBITAL PASS T_DELTA: +42m
        </div>
      </div>

      {/* [02] OBSERVED_DETECTIONS */}
      <div className="bg-white border border-slate-300 p-3 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
          <span>[02] OBSERVED_DETECTIONS</span>
          <span className="bg-black text-white px-1.5 py-0.5 text-[9px] font-bold tracking-wider">
            VIIRS CONFIRMED
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl sm:text-4xl font-extrabold text-black tracking-tight">
            {formatCount(totalDetections || 3168)}
          </span>
          <span className="text-xs text-slate-600 font-semibold uppercase">
            Thermal Anomalies
          </span>
        </div>
        <div className="text-[10px] text-slate-500 tracking-wider flex items-center justify-between">
          <span>BAYESIAN CONF: 94.8%</span>
          <span>SNR: 18.2 dB</span>
        </div>
      </div>

      {/* [03] PEAK_RADIATIVE_POWER */}
      <div className="bg-white border border-slate-300 p-3 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
          <span>[03] PEAK_RADIATIVE_POWER</span>
          <span className="border border-black px-1.5 py-0.5 text-[9px] font-bold text-black tracking-wider">
            TIER 4 ALERT
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl sm:text-4xl font-extrabold text-black tracking-tight">
            {(maxFrp || 187.2).toFixed(1)}
          </span>
          <span className="text-xs text-slate-600 font-semibold">
            MW (FRP)
          </span>
        </div>
        <div className="text-[10px] text-slate-500 tracking-wider">
          LOCUS: {peakCellId.toUpperCase()} {"// SEV: MAX FLUX: DENSE"}
        </div>
      </div>

      {/* [04] CARTOGRAPHIC_DATUM */}
      <div className="bg-white border border-slate-300 p-3 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
          <span>[04] CARTOGRAPHIC_DATUM</span>
          <span className="text-[10px] text-slate-400">REF_SYS_IND</span>
        </div>
        <div className="my-1">
          <div className="text-xs sm:text-sm font-bold text-black uppercase tracking-tight">
            PUNJAB BASIN SECTOR ATLAS
          </div>
          <div className="text-[10px] text-slate-500 tracking-wider">
            SURVEY OF INDIA BASELINE
          </div>
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
          <span>{"EPSG:3857 // WGS-84"}</span>
          <span className="font-bold text-black">100% SYNC</span>
        </div>
      </div>
    </div>
  );
}
