"use client";

// SYLLABUS: Custom Hooks + React Query (React Unit III & V)
// Fetches unified District-Level and Central Admin reconciled report summaries from /api/reports.

import { useQuery } from "@tanstack/react-query";
import type {
  CentralReportSummary,
  DistrictReportRow,
  ReportIncidentInput,
} from "@/lib/reports-math";

export interface ReportsApiResponse {
  source: string;
  gridSource: string;
  incidentsSource: string;
  generatedAt: string;
  role: string;
  isCentralAdmin: boolean;
  isReadOnly?: boolean;
  reconciled: boolean;
  centralSummary: CentralReportSummary;
  scopedDistrict: DistrictReportRow | null;
  districts: DistrictReportRow[];
  incidents: ReportIncidentInput[];
}

export function useReports(userId: string, districtFilter?: string | null) {
  const effectiveFilter =
    districtFilter && districtFilter !== "all" ? districtFilter : null;

  return useQuery<ReportsApiResponse, Error>({
    queryKey: ["reports", userId, effectiveFilter || "scope"],
    queryFn: async () => {
      const qs = effectiveFilter
        ? `?districtId=${encodeURIComponent(effectiveFilter)}`
        : "";
      const res = await fetch(`/api/reports${qs}`, {
        headers: { "x-user-id": userId },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to fetch reports: HTTP ${res.status}`);
      }
      return data;
    },
    staleTime: 30 * 1000,
  });
}
