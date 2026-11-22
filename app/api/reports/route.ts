// Reconciled District & Central Admin Reports API Route
// Guarantees 100% numeric reconciliation between District-Level reports and Central Command reports
// with strict server-side RBAC district scoping (SPEC FR-7, SEC-1).

import { NextRequest, NextResponse } from "next/server";
import { getSession, isCentralAdmin, isReadOnlyUser, canViewAllDistricts } from "@/lib/auth";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import { getFreshNationalReportSnapshot } from "@/lib/monitoring-data";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Active session required", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const requestedDistrict = request.nextUrl.searchParams.get("districtId");
    const isAdminOrObserver = canViewAllDistricts(session);

    // Strict server-side district isolation for district officers
    if (
      !isAdminOrObserver &&
      requestedDistrict &&
      normalizeDistrictId(requestedDistrict) !== normalizeDistrictId(session.districtId)
    ) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName} cannot access reports for foreign district ${requestedDistrict}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    const snapshot = await getFreshNationalReportSnapshot();
    const { centralSummary, districts } = snapshot.bundle;

    // Determine visible districts for this session
    const targetDistrictId = !isAdminOrObserver
      ? normalizeDistrictId(session.districtId)
      : requestedDistrict && requestedDistrict !== "all"
      ? normalizeDistrictId(requestedDistrict)
      : null;

    const visibleDistricts = targetDistrictId
      ? districts.filter((d) => d.districtId === targetDistrictId)
      : districts;

    const scopedDistrict =
      visibleDistricts.length === 1
        ? visibleDistricts[0]
        : !isAdminOrObserver && session.districtId
        ? districts.find((d) => d.districtId === normalizeDistrictId(session.districtId)) || null
        : null;

    const visibleIncidents = targetDistrictId
      ? snapshot.incidents.filter((inc) => normalizeDistrictId(inc.districtId) === targetDistrictId)
      : snapshot.incidents;

    return NextResponse.json({
      source:
        snapshot.gridSource === "database" && snapshot.incidentsSource === "database"
          ? "database"
          : `${snapshot.gridSource}+${snapshot.incidentsSource}`,
      gridSource: snapshot.gridSource,
      incidentsSource: snapshot.incidentsSource,
      generatedAt: snapshot.generatedAt,
      role: session.role,
      isCentralAdmin: isCentralAdmin(session),
      isReadOnly: isReadOnlyUser(session),
      reconciled: centralSummary.reconciled,
      centralSummary,
      scopedDistrict,
      districts: visibleDistricts,
      incidents: visibleIncidents,
    });
  } catch (error) {
    if ((error as { digest?: string })?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }
    console.error("Error computing reports:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to generate reconciled reports", code: "REPORTS_ERROR" },
      { status: 500 }
    );
  }
}
