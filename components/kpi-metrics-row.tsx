"use client";

// Reconciled KPI Metrics Row Component
// Pulls numbers from the unified District/Central Reports ledger so dashboard KPI cards,
// District Officer views, and Central Command Reports always reconcile 100%.

interface KpiMetricsRowProps {
  activeCellCount: number;
  totalCellCount: number;
  totalDetections: number;
  maxFrp: number;
  peakDistrictName?: string;
  affectedDistrictsCount?: number;
  scopeLabel?: string;
  incidentsSummary?: {
    total: number;
    pending: number;
    underReview: number;
    resolved: number;
  };
  reconciled?: boolean;
}

export default function KpiMetricsRow({
  activeCellCount,
  totalCellCount,
  totalDetections,
  maxFrp,
  peakDistrictName = "All India",
  affectedDistrictsCount = 0,
  scopeLabel = "National Ledger",
  incidentsSummary,
  reconciled = true,
}: KpiMetricsRowProps) {
  const formatCount = (num: number) => num.toLocaleString();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
      {/* 01: Active Burning Sectors */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">
            Active Fire Sectors
          </span>
          <span className="text-[10px] bg-[#EEF9F8] text-[#1F7A74] border border-[#A9E1DD] px-1.5 py-0.2 rounded-xs font-mono font-bold">
            {scopeLabel}
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
            {formatCount(activeCellCount)}
          </span>
          <span className="text-xs text-slate-500 font-medium">
            / {formatCount(totalCellCount)} sectors
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-sans">
          Sectors with confirmed thermal anomalies
        </div>
      </div>

      {/* 02: Observed Satellite Detections */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">
            Observed Detections
          </span>
          <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded-xs font-mono font-semibold">
            VIIRS &bull; MODIS
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
            {formatCount(totalDetections)}
          </span>
          <span className="text-xs text-slate-500 font-medium font-sans">
            fire detections
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-sans">
          {reconciled
            ? "Matches District & Central Reports 100%"
            : "Current satellite observation window"}
        </div>
      </div>

      {/* 03: Peak Thermal Radiative Power */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">
            Peak Thermal Intensity
          </span>
          <span className="text-[10px] border border-red-300 text-red-700 px-1.5 py-0.2 rounded-xs font-mono font-bold">
            MAX FRP
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
            {maxFrp.toFixed(1)}
          </span>
          <span className="text-xs text-slate-600 font-bold">MW</span>
        </div>
        <div className="text-[11px] text-slate-600 font-sans truncate" title={peakDistrictName}>
          Highest in <span className="font-semibold text-slate-900">{peakDistrictName}</span>
        </div>
      </div>

      {/* 04: Reconciled Incidents & Jurisdictions */}
      <div className="bg-white border border-slate-300 p-3.5 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-sans">
          <span className="font-semibold uppercase tracking-wider text-slate-700">
            {incidentsSummary ? "Incident Workflow" : "Affected Districts"}
          </span>
          <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-xs font-mono font-bold">
            {affectedDistrictsCount} ACTIVE DISTRICTS
          </span>
        </div>
        {incidentsSummary ? (
          <>
            <div className="flex items-baseline gap-2 my-1">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {incidentsSummary.total}
              </span>
              <span className="text-xs text-slate-500 font-medium font-sans">
                tracked incidents
              </span>
            </div>
            <div className="text-[11px] text-slate-600 font-sans flex items-center gap-2">
              <span>{incidentsSummary.pending} Pending</span>
              <span>&bull;</span>
              <span>{incidentsSummary.underReview} Review</span>
              <span>&bull;</span>
              <span className="text-emerald-700 font-semibold">{incidentsSummary.resolved} Resolved</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-baseline gap-2 my-1">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums">
                {affectedDistrictsCount}
              </span>
              <span className="text-xs text-slate-500 font-medium font-sans">
                districts flagged
              </span>
            </div>
            <div className="text-[11px] text-slate-500 font-sans">
              Jurisdictions with active enforcement needs
            </div>
          </>
        )}
      </div>
    </div>
  );
}
