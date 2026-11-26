// SYLLABUS: Dynamic Routes, generateStaticParams, generateMetadata, & SEC-1 District Scoping
// Renders an individual district's reconciled report (/reports/[districtId]).
// Guarantees 1:1 exact numeric parity with that district's row in Central Admin's /reports ledger.

import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CANONICAL_DISTRICTS, normalizeDistrictId } from "@/lib/demo-baseline";
import { getServerSession } from "@/lib/server-auth";
import { canViewAllDistricts, validateDistrictAccess } from "@/lib/auth";
import {
  getFreshNationalReportSnapshot,
  getGridCellsData,
} from "@/lib/monitoring-data";
import KpiMetricsRow from "@/components/kpi-metrics-row";
import IncidentStatusBadge from "@/components/incident-status-badge";

export async function generateStaticParams() {
  return CANONICAL_DISTRICTS.slice(0, 5).map((d) => ({
    districtId: d.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ districtId: string }>;
}): Promise<Metadata> {
  const { districtId } = await params;
  const label = districtId
    .replace(/^dist-/, "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    title: `${label} District Report`,
    description: `Satellite thermal detections and incident reconciliation report for ${label} district.`,
  };
}

async function DistrictReportInner({
  params,
}: {
  params: Promise<{ districtId: string }>;
}) {
  const { districtId } = await params;
  const normalizedTarget = normalizeDistrictId(districtId);

  const session = await getServerSession();
  const [snapshot, gridData] = await Promise.all([
    getFreshNationalReportSnapshot(),
    getGridCellsData(),
  ]);

  // Enforce District Scoping (SEC-1 / FR-7)
  if (
    session &&
    !canViewAllDistricts(session) &&
    !validateDistrictAccess(session, normalizedTarget)
  ) {
    return (
      <div
        role="alert"
        className="bg-red-50 border border-red-300 p-6 rounded-xs space-y-3 text-xs text-red-900"
      >
        <div className="font-mono font-bold uppercase tracking-wider">
          403 Forbidden &bull; Territorial Isolation Enforced (SEC-1)
        </div>
        <h1 className="text-lg font-bold text-red-950">
          Access Restricted to Assigned District
        </h1>
        <p>
          You are authenticated as <strong>{session.name}</strong> ({session.districtName} Authority).
          Viewing district report <code>{normalizedTarget}</code> is restricted to that district&apos;s officer or Central Command.
        </p>
        <div className="flex items-center gap-3 pt-1">
          {session.districtId && (
            <Link
              href={`/reports/${session.districtId}`}
              className="px-3.5 py-2 bg-slate-900 text-white font-semibold rounded-xs hover:bg-black"
            >
              Open My District Report ({session.districtName}) &rarr;
            </Link>
          )}
          <Link
            href="/reports"
            className="px-3.5 py-2 bg-white border border-red-300 text-red-900 font-semibold rounded-xs hover:bg-red-100"
          >
            Return to Reports
          </Link>
        </div>
      </div>
    );
  }

  const row = snapshot.bundle.districts.find(
    (d) => d.districtId === normalizedTarget
  );

  if (!row) {
    return (
      <div className="bg-white border border-slate-300 p-6 rounded-xs space-y-3 text-xs">
        <h1 className="text-base font-bold text-slate-900">
          District Report Not Found ({normalizedTarget})
        </h1>
        <p className="text-slate-600">
          No monitoring sectors or incidents matched <code>{districtId}</code>.
        </p>
        <Link href="/reports" className="text-[#1F7A74] font-semibold hover:underline">
          &larr; Back to All-India Reports
        </Link>
      </div>
    );
  }

  const districtCells = gridData.cells.filter(
    (c) => normalizeDistrictId(c.districtId || c.district) === normalizedTarget
  );
  const districtIncidents = snapshot.incidents.filter(
    (i) => normalizeDistrictId(i.districtId) === normalizedTarget
  );

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="bg-white border border-slate-300 p-4 rounded-xs shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
            <Link href="/reports" className="text-[#1F7A74] hover:underline font-semibold">
              &larr; All Reports
            </Link>
            <span>/</span>
            <span>{row.districtId}</span>
            <span>&bull;</span>
            <span>Store: {snapshot.gridSource}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            {row.districtName}, {row.state} &mdash; District Telemetry &amp; Incident Ledger
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Designated Authority: <strong>{row.assignedOfficer}</strong> ({row.officerEmail})
          </p>
        </div>

        <span className="px-2.5 py-1 text-[11px] font-mono font-bold bg-[#EEF9F8] text-[#1F7A74] border border-[#A9E1DD] rounded-xs">
          EXACT CENTRAL LEDGER MATCH
        </span>
      </div>

      {/* Exact Same Reconciled KPI Row as Dashboard & Central Summary Row */}
      <KpiMetricsRow
        activeCellCount={row.activeSectors}
        totalCellCount={row.totalSectors}
        totalDetections={row.totalDetections}
        maxFrp={row.maxFrp}
        peakDistrictName={`${row.districtName}, ${row.state}`}
        affectedDistrictsCount={row.activeSectors > 0 ? 1 : 0}
        scopeLabel={`${row.districtName} Report`}
        incidentsSummary={{
          total: row.incidentsTotal,
          pending: row.incidentsPending,
          underReview: row.incidentsUnderReview,
          resolved: row.incidentsResolved,
        }}
        reconciled={true}
      />

      {/* Two-Column Breakdown: Sectors & Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-300 rounded-xs overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 font-bold text-xs uppercase tracking-wider text-slate-800">
            Monitored Grid Sectors in {row.districtName} ({districtCells.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {districtCells.map((cell) => (
              <div
                key={cell.id}
                className="p-3 flex items-center justify-between text-xs hover:bg-slate-50"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {cell.id.toUpperCase()} &bull; {cell.city || cell.district}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {cell.centerLat.toFixed(3)}°N, {cell.centerLng.toFixed(3)}°E &bull;{" "}
                    {cell.satellite}
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-bold text-slate-900">
                    {cell.detectionCount} det
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {cell.maxFrp.toFixed(1)} MW
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-300 rounded-xs overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 font-bold text-xs uppercase tracking-wider text-slate-800">
            District Incidents ({districtIncidents.length})
          </div>
          {districtIncidents.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No incidents filed in {row.districtName}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {districtIncidents.map((inc) => (
                <div key={inc.id} className="p-3 space-y-1.5 text-xs hover:bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/reports/incident/${inc.id}`}
                      className="font-mono font-bold text-[#1F7A74] hover:underline"
                    >
                      {inc.id} &rarr;
                    </Link>
                    <IncidentStatusBadge status={inc.status} compact />
                  </div>
                  <p className="text-slate-700">{inc.note}</p>
                  {inc.statusLogs && inc.statusLogs.length > 0 && (
                    <div className="text-[11px] bg-slate-50 border border-slate-200 px-2 py-1 rounded-xs text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Latest ({inc.statusLogs[0].fromStatus} &rarr; {inc.statusLogs[0].toStatus}) by{" "}
                        {inc.statusLogs[0].changedBy || inc.assigneeName}:
                      </span>{" "}
                      {inc.statusLogs[0].note}
                    </div>
                  )}
                  <div className="text-[10px] font-mono text-slate-500">
                    Sector {inc.gridCellId.toUpperCase()} &bull; {inc.statusLogs?.length || 0} audit log
                    {(inc.statusLogs?.length || 0) === 1 ? "" : "s"} &bull; Updated{" "}
                    {new Date(inc.updatedAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function DistrictReportPage({
  params,
}: {
  params: Promise<{ districtId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-300 p-6 text-xs text-slate-500 animate-pulse">
          Loading District Report...
        </div>
      }
    >
      <DistrictReportInner params={params} />
    </Suspense>
  );
}
