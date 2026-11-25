// SYLLABUS: Intercepting + Parallel Routes Modal (Next.js Unit VI)
// Soft-navigating from /reports to /reports/incident/[id] opens this modal overlay
// while preserving /reports underneath and keeping the shareable URL intact.

import { Suspense } from "react";
import ReportModal from "@/components/report-modal";
import { IncidentDetailContent } from "@/components/incident-detail-card";

async function InterceptedIncidentInner({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <ReportModal title={`Incident Audit Dossier • ${id}`}>
      <IncidentDetailContent incidentId={id} isModal={true} />
    </ReportModal>
  );
}

export default function InterceptedIncidentModalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <InterceptedIncidentInner params={params} />
    </Suspense>
  );
}
