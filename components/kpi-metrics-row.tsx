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
}: KpiMetricsRowProps) {
  const formatCount = (num: number) => num.toLocaleString();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
      {/* 01: Active Burning Sectors */}
      <div className="bg-white border border-[#DEDCD1] rounded-md p-4 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-[#87867F] mb-1 font-sans">
          <span className="font-semibold uppercase tracking-[0.08em] text-[#5E5D59]">
            Active Fire Sectors
          </span>
          <span className="text-[10px] bg-[#FDF2EE] text-[#B85A3A] border border-[#EAC3B5] px-2 py-0.5 rounded-full font-mono font-bold">
            {scopeLabel}
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-[#141413] tracking-tight tabular-nums">
            {formatCount(activeCellCount)}
          </span>
          <span className="text-xs text-[#87867F] font-medium">
            / {formatCount(totalCellCount)} sectors
          </span>
        </div>
        <div className="text-[11px] text-[#5E5D59] font-sans">
          Sectors with confirmed thermal anomalies
        </div>
      </div>

      {/* 02: Observed Satellite Detections */}
      <div className="bg-white border border-[#DEDCD1] rounded-md p-4 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-[#87867F] mb-1 font-sans">
          <span className="font-semibold uppercase tracking-[0.08em] text-[#5E5D59]">
            Observed Detections
          </span>
          <span className="text-[10px] bg-[#F0EEE6] text-[#5E5D59] border border-[#E2DFD5] px-2 py-0.5 rounded-full font-mono font-semibold">
            VIIRS &bull; MODIS
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-[#141413] tracking-tight tabular-nums">
            {formatCount(totalDetections)}
          </span>
          <span className="text-xs text-[#87867F] font-medium font-sans">
            fire detections
          </span>
        </div>
        <div className="text-[11px] text-[#5E5D59] font-sans">
          Total fires detected
        </div>
      </div>

      {/* 03: Peak Thermal Radiative Power */}
      <div className="bg-white border border-[#DEDCD1] rounded-md p-4 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-[#87867F] mb-1 font-sans">
          <span className="font-semibold uppercase tracking-[0.08em] text-[#5E5D59]">
            Peak Thermal Intensity
          </span>
          <span className="text-[10px] border border-[#EAC3B5] bg-[#FDF2EE] text-[#B85A3A] px-2 py-0.5 rounded-full font-mono font-bold">
            MAX FRP
          </span>
        </div>
        <div className="flex items-baseline gap-2 my-1">
          <span className="text-3xl font-extrabold text-[#141413] tracking-tight tabular-nums">
            {maxFrp.toFixed(1)}
          </span>
          <span className="text-xs text-[#5E5D59] font-bold">MW</span>
        </div>
        <div className="text-[11px] text-[#5E5D59] font-sans truncate" title={peakDistrictName}>
          Highest in <span className="font-semibold text-[#141413]">{peakDistrictName}</span>
        </div>
      </div>

      {/* 04: Reconciled Incidents & Jurisdictions */}
      <div className="bg-white border border-[#DEDCD1] rounded-md p-4 flex flex-col justify-between shadow-2xs">
        <div className="flex items-center justify-between text-[11px] text-[#87867F] mb-1 font-sans">
          <span className="font-semibold uppercase tracking-[0.08em] text-[#5E5D59]">
            {incidentsSummary ? "Incident Workflow" : "Affected Districts"}
          </span>
        </div>
        {incidentsSummary ? (
          <>
            <div className="flex items-baseline gap-2 my-1">
              <span className="text-3xl font-extrabold text-[#141413] tracking-tight tabular-nums">
                {incidentsSummary.total}
              </span>
              <span className="text-xs text-[#87867F] font-medium font-sans">
                tracked incidents
              </span>
            </div>
            <div className="text-[11px] text-[#5E5D59] font-sans flex items-center gap-2">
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
              <span className="text-3xl font-extrabold text-[#141413] tracking-tight tabular-nums">
                {affectedDistrictsCount}
              </span>
              <span className="text-xs text-[#87867F] font-medium font-sans">
                districts flagged
              </span>
            </div>
            <div className="text-[11px] text-[#5E5D59] font-sans">
              Jurisdictions with active enforcement needs
            </div>
          </>
        )}
      </div>
    </div>
  );
}
