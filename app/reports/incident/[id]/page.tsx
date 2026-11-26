// Standalone Incident Audit Detail Page (/reports/incident/[id])
// Rendered on hard navigation / page refresh / direct deep link.

import { Suspense } from "react";
import type { Metadata } from "next";
import { IncidentDetailContent } from "@/components/incident-detail-card";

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
    <div className="bg-white border border-slate-300 p-5 rounded-xs shadow-2xs">
      <IncidentDetailContent incidentId={id} isModal={false} />
    </div>
  );
}

export default function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-300 p-6 text-xs text-slate-500 animate-pulse">
          Loading incident audit dossier...
        </div>
      }
    >
      <IncidentPageInner params={params} />
    </Suspense>
  );
}
