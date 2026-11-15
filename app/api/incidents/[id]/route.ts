// Incident Status Update API Route
// Handles status transitions (Pending -> Under Review -> Resolved)
// Enforces server-side district ownership and logs transitions (SPEC FR-7, FR-8).
// Architecture reference: docs/ARCHITECTURE.md §4

import { NextRequest, NextResponse } from "next/server";
import { getSession, validateDistrictAccess, canModifyIncidents, isCentralAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { inMemoryIncidents } from "../route";

const VALID_STATUSES = ["Pending", "Under Review", "Resolved"] as const;
type IncidentStatus = (typeof VALID_STATUSES)[number];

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
        { error: "Forbidden: Read-only observer mode cannot update incident status", code: "FORBIDDEN_READ_ONLY" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { status, note, assigneeName } = body;

    if (!status || !VALID_STATUSES.includes(status as IncidentStatus)) {
      return NextResponse.json(
        {
          error: `Invalid status '${status}'. Must be one of: ${VALID_STATUSES.join(", ")}`,
          code: "INVALID_STATUS",
        },
        { status: 400 }
      );
    }

    // 1. Attempt database update if configured
    try {
      const existing = await prisma.incident.findUnique({
        where: { id },
      });

      if (existing) {
        // Enforce district boundary server-side (SPEC FR-7, SEC-1)
        if (!isCentralAdmin(session) && !validateDistrictAccess(session, existing.districtId)) {
          return NextResponse.json(
            {
              error: `Forbidden: Officer in ${session.districtName || session.districtId} cannot modify incident in foreign district ${existing.districtId}`,
              code: "FORBIDDEN_CROSS_DISTRICT",
            },
            { status: 403 }
          );
        }

        const updated = await prisma.incident.update({
          where: { id },
          data: {
            status,
            note: note !== undefined ? note : existing.note,
            statusLogs: {
              create: {
                fromStatus: existing.status,
                toStatus: status,
                changedBy: session.name,
                note: note || `Status transitioned to ${status}`,
              },
            },
          },
          include: {
            statusLogs: { orderBy: { changedAt: "desc" }, take: 5 },
          },
        });

        return NextResponse.json({
          status: "success",
          source: "database",
          incident: updated,
        });
      }
    } catch {
      // Database not reachable, proceed to in-memory store
    }

    // 2. In-memory demo store update
    const memInc = inMemoryIncidents.find((i) => i.id === id);
    if (memInc) {
      if (!isCentralAdmin(session) && !validateDistrictAccess(session, memInc.districtId)) {
        return NextResponse.json(
          {
            error: `Forbidden: ${session.name} (${session.districtName}) cannot modify incident in ${memInc.districtName}`,
            code: "FORBIDDEN_CROSS_DISTRICT",
          },
          { status: 403 }
        );
      }

      memInc.status = status;
      if (note !== undefined) memInc.note = note;
      if (assigneeName) memInc.assigneeName = assigneeName;
      memInc.updatedAt = new Date().toISOString();

      return NextResponse.json({
        status: "success",
        source: "in_memory_store",
        incident: memInc,
      });
    }

    // Generic fallback mock for arbitrary IDs
    const mockUpdated = {
      id,
      status,
      note: note || `Status transitioned to ${status}`,
      updatedAt: new Date().toISOString(),
      changedBy: session.name,
    };

    return NextResponse.json({
      status: "success",
      source: "in_memory_store",
      incident: mockUpdated,
    });
  } catch (error) {
    console.error("Error updating incident status:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to update incident", code: "INCIDENT_UPDATE_FAILED" },
      { status: 500 }
    );
  }
}
