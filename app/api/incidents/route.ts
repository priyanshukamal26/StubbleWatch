// Incidents API Route
// Handles incident listing & creation with Zod validation, server-side district scoping (FR-7, SEC-1),
// PostgreSQL persistence via DAL, and cache-tag invalidation for report consistency.

import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import {
  getSession,
  validateDistrictAccess,
  canModifyIncidents,
  isCentralAdmin,
  isDistrictScopedOfficer,
} from "@/lib/auth";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import { IncidentCreateSchema, extractFieldErrors } from "@/lib/schemas";
import {
  createScopedIncidentRecord,
  listScopedIncidents,
  resolveAuthoritativeCellJurisdiction,
  type CanonicalIncidentRecord,
} from "@/lib/monitoring-data";

export type IncidentRecord = CanonicalIncidentRecord;

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Active session required", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const requestedDistrict = searchParams.get("districtId");

    // Reject cross-district reads by district officers server-side (SPEC FR-7, SEC-1)
    if (
      isDistrictScopedOfficer(session) &&
      requestedDistrict &&
      normalizeDistrictId(requestedDistrict) !== normalizeDistrictId(session.districtId)
    ) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName} cannot access incidents in foreign district ${requestedDistrict}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    const { source, incidents } = await listScopedIncidents(session, requestedDistrict);

    return NextResponse.json({
      source,
      role: session.role,
      roleLabel: session.roleLabel,
      districtId: session.districtId,
      districtName: session.districtName,
      total: incidents.length,
      incidents,
    });
  } catch (error) {
    if ((error as { digest?: string })?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }
    console.error("Error fetching incidents:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to list incidents", code: "INCIDENT_LIST_FAILED" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Active session required", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    if (!canModifyIncidents(session)) {
      return NextResponse.json(
        {
          error: "Forbidden: Read-only observer mode cannot create or assign incidents",
          code: "FORBIDDEN_READ_ONLY",
        },
        { status: 403 }
      );
    }

    const body = await request.json();

    // SYLLABUS: Validation -> Zod request body validation
    const parsed = IncidentCreateSchema.safeParse({
      ...body,
      note:
        typeof body?.note === "string" && body.note.trim().length > 0
          ? body.note
          : "Administrative verification dispatched from satellite observation.",
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: Object.values(extractFieldErrors(parsed.error))[0] || "Validation error",
          code: "VALIDATION_ERROR",
          fieldErrors: extractFieldErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const cellMeta = await resolveAuthoritativeCellJurisdiction(parsed.data.gridCellId);
    const effectiveDistrictId =
      cellMeta?.districtId ||
      (parsed.data.districtId ? normalizeDistrictId(parsed.data.districtId) : null) ||
      (parsed.data.districtName ? normalizeDistrictId(parsed.data.districtName) : null) ||
      session.districtId ||
      "dist-sangrur";

    // Strict server-side district enforcement against BOTH spoofed payload & grid cell jurisdiction (SPEC FR-7, SEC-1)
    if (
      !isCentralAdmin(session) &&
      (!validateDistrictAccess(session, effectiveDistrictId) ||
        (parsed.data.districtId && !validateDistrictAccess(session, parsed.data.districtId)))
    ) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName || session.districtId} cannot create an incident in foreign district ${cellMeta?.districtName || effectiveDistrictId}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    const created = await createScopedIncidentRecord(session, {
      gridCellId: parsed.data.gridCellId,
      detectionId: parsed.data.detectionId,
      districtId: effectiveDistrictId,
      districtName: cellMeta?.districtName || parsed.data.districtName,
      state: cellMeta?.state || parsed.data.state,
      assigneeId: parsed.data.assigneeId,
      note: parsed.data.note,
      evidenceName: parsed.data.evidenceName ?? null,
      evidenceSize: parsed.data.evidenceSize ?? null,
    });

    revalidateTag("reports", "max");

    return NextResponse.json(
      { status: "success", source: created.source, incident: created.incident },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating incident:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to create incident", code: "INCIDENT_CREATE_FAILED" },
      { status: 500 }
    );
  }
}
