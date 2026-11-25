// Primary Reconciled District & Central Command Reports Page (/reports)
import { Suspense } from "react";
import ReportsClient from "@/components/reports-client";

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 bg-white border border-slate-300 text-xs text-slate-500 animate-pulse">
          Loading District &amp; Central Reports...
        </div>
      }
    >
      <ReportsClient />
    </Suspense>
  );
}
