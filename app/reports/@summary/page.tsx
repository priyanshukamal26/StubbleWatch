// SYLLABUS: Parallel Route Slot + ISR Cache Components (`use cache` + `cacheLife` + `cacheTag`)
import { Suspense } from "react";
import { getCachedNationalReportSnapshot } from "@/lib/monitoring-data";

async function SummaryBannerInner() {
  const snapshot = await getCachedNationalReportSnapshot();
  const cs = snapshot.bundle.centralSummary;

  return (
    <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xs flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="px-1.5 py-0.5 bg-[#1F7A74] text-white font-bold rounded-xs text-[10px]">
          NATIONAL ISR BASELINE (ALL-INDIA CACHE)
        </span>
        <span>
          India Totals: {cs.activeSectors} active sectors &bull; {cs.totalDetections} detections &bull;{" "}
          {cs.incidentsTotal} tracked cases ({cs.incidentsResolved} resolved)
        </span>
      </div>
      <span className="text-slate-300 text-[10px]">
        Tag: reports &bull; Reconciled: {cs.reconciled ? "TRUE" : "FALSE"}
      </span>
    </div>
  );
}

export default function ReportsSummarySlot() {
  return (
    <Suspense
      fallback={
        <div className="h-9 bg-slate-200 rounded-xs animate-pulse" />
      }
    >
      <SummaryBannerInner />
    </Suspense>
  );
}
