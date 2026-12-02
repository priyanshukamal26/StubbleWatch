// Primary Reconciled District & Central Command Reports Page (/reports)
import { Suspense } from "react";
import ReportsClient from "@/components/reports-client";
import GlobalLoadingView from "@/components/global-loading";

export default function ReportsPage() {
  return (
    <Suspense fallback={<GlobalLoadingView label="Loading District & Central Reports..." />}>
      <ReportsClient />
    </Suspense>
  );
}
