// Individual Incident Dynamic Route Handler (/api/incidents/[id])
// Supports GET (detailed view with audit log) and PATCH (status transitions with Zod & RBAC checks).

import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import {
  getSession,
  validateDistrictAccess,
  canModifyIncidents,
  canViewAllDistricts,
} from "@/lib/auth";
import { IncidentStatusUpdateSchema, extractFieldErrors } from "@/lib/schemas";
import {
  getIncidentById,
  updateScopedIncidentStatusRecord,
} from "@/lib/monitoring-data";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Active session required", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const { source, incident } = await getIncidentById(id);

    if (!incident) {
      return NextResponse.json(
        { error: `Incident '${id}' not found`, code: "INCIDENT_NOT_FOUND" },
        { status: 404 }
      );
    }

    if (!canViewAllDistricts(session) && !validateDistrictAccess(session, incident.districtId)) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName} cannot inspect incident in ${incident.districtName}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ status: "success", source, incident });
  } catch (error) {
    console.error("Error fetching incident:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to load incident", code: "INCIDENT_GET_FAILED" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
          error: "Forbidden: Read-only observer mode cannot update incident status",
          code: "FORBIDDEN_READ_ONLY",
        },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // SYLLABUS: Validation -> Zod schema verification for status transitions
    const parsed = IncidentStatusUpdateSchema.safeParse({
      status: body?.status,
      note:
        typeof body?.note === "string" && body.note.trim().length > 0
          ? body.note
          : `Status transitioned to ${body?.status || "updated"}`,
      assigneeName: body?.assigneeName,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: Object.values(extractFieldErrors(parsed.error))[0] || "Invalid status transition payload",
          code: "INVALID_STATUS",
          fieldErrors: extractFieldErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const result = await updateScopedIncidentStatusRecord(session, id, parsed.data);

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, code: result.code },
        { status: result.status }
      );
    }

    revalidateTag("reports", "max");

    return NextResponse.json({
      status: "success",
      source: result.source,
      incident: result.incident,
    });
  } catch (error) {
    console.error("Error updating incident status:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to update incident", code: "INCIDENT_UPDATE_FAILED" },
      { status: 500 }
    );
  }
}
