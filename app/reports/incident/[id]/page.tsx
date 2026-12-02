// Standalone Incident Audit Detail Page (/reports/incident/[id])
// Rendered on hard navigation / page refresh / direct deep link.

import { Suspense } from "react";
import type { Metadata } from "next";
import { IncidentDetailContent } from "@/components/incident-detail-card";
import GlobalLoadingView from "@/components/global-loading";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Incident ${id} Audit Trail`,
    description: `Detailed inspection telemetry and lifecycle log for incident ${id}.`,
  };
}

async function IncidentPageInner({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="bg-white border border-[#DEDCD1] p-5 rounded-md shadow-2xs">
      <IncidentDetailContent incidentId={id} />
    </div>
  );
}

export default function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<GlobalLoadingView label="Loading Incident Dossier..." />}>
      <IncidentPageInner params={params} />
    </Suspense>
  );
}
