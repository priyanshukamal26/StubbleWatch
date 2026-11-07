// Incidents API Route
// Handles incident creation and listing with server-side district scoping (SPEC FR-7, SEC-1).
// Architecture reference: docs/ARCHITECTURE.md §4

import { NextRequest, NextResponse } from "next/server";
import { getSession, validateDistrictAccess } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface IncidentRecord {
  id: string;
  gridCellId: string;
  detectionId: string | null;
  assigneeId: string | null;
  assigneeName?: string;
  districtId: string;
  districtName?: string;
  status: "Pending" | "Under Review" | "Resolved";
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

// Global in-memory incident store for resilient demonstration fallback
// Shared across requests during the application process lifecycle
const inMemoryIncidents: IncidentRecord[] = [
  {
    id: "inc-ludhiana-01",
    gridCellId: "grid-42",
    detectionId: null,
    assigneeId: "user-ludhiana-01",
    assigneeName: "Harpreet Singh",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
    status: "Under Review",
    note: "Field verification dispatched to Jagraon block. High FRP 35MW anomaly observed.",
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "inc-sangrur-01",
    gridCellId: "grid-85",
    detectionId: null,
    assigneeId: "user-sangrur-01",
    assigneeName: "Gurpreet Kaur",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
    status: "Pending",
    note: "Sunam tehsil cluster flagged for nodal officer inspection.",
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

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

    // If an officer explicitly requests a foreign district, reject server-side (SPEC FR-7)
    if (session.role === "officer" && requestedDistrict && requestedDistrict !== session.districtId) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName} cannot access incidents in foreign district ${requestedDistrict}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    const targetDistrict = session.role === "admin" ? requestedDistrict : session.districtId;

    // 1. Attempt database query
    try {
      const dbIncidents = await prisma.incident.findMany({
        where: targetDistrict ? { districtId: targetDistrict } : undefined,
        orderBy: { createdAt: "desc" },
        include: {
          assignee: { select: { id: true, name: true, email: true } },
          district: { select: { id: true, name: true } },
        },
      });

      if (dbIncidents && dbIncidents.length > 0) {
        return NextResponse.json({
          source: "database",
          role: session.role,
          districtId: session.districtId,
          total: dbIncidents.length,
          incidents: dbIncidents,
        });
      }
    } catch {
      // Database not yet migrated or reachable; use in-memory store
    }

    // 2. In-memory fallback
    const filtered = inMemoryIncidents.filter((inc) => {
      if (session.role === "admin") {
        return targetDistrict ? inc.districtId === targetDistrict : true;
      }
      return inc.districtId === session.districtId;
    });

    return NextResponse.json({
      source: "in_memory_store",
      role: session.role,
      districtId: session.districtId,
      districtName: session.districtName,
      total: filtered.length,
      incidents: filtered,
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

    const body = await request.json();
    const { gridCellId, detectionId, assigneeId, note, districtId } = body;

    if (!gridCellId) {
      return NextResponse.json(
        { error: "Validation error: gridCellId is required", code: "MISSING_GRID_CELL" },
        { status: 400 }
      );
    }

    // Target district defaults to officer's district
    const effectiveDistrictId = districtId || session.districtId || "dist-ludhiana";

    // STRICT SERVER-SIDE DISTRICT ENFORCEMENT (SPEC FR-7, SEC-1)
    if (!validateDistrictAccess(session, effectiveDistrictId)) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName || session.districtId} cannot create an incident in foreign district ${effectiveDistrictId}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    const newIncident: IncidentRecord = {
      id: `inc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      gridCellId,
      detectionId: detectionId || null,
      assigneeId: assigneeId || session.id,
      assigneeName: session.name,
      districtId: effectiveDistrictId,
      districtName: session.districtName || "Ludhiana",
      status: "Pending",
      note: note || "Field verification order initiated from satellite detection.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Try database insert if database is configured
    try {
      const created = await prisma.incident.create({
        data: {
          gridCellId: newIncident.gridCellId,
          detectionId: newIncident.detectionId,
          assigneeId: newIncident.assigneeId,
          districtId: newIncident.districtId,
          status: newIncident.status,
          note: newIncident.note,
          statusLogs: {
            create: {
              fromStatus: "None",
              toStatus: "Pending",
              changedBy: session.name,
              note: "Incident created",
            },
          },
        },
      });

      return NextResponse.json(
        { status: "success", source: "database", incident: created },
        { status: 201 }
      );
    } catch {
      // In-memory fallback
      inMemoryIncidents.unshift(newIncident);
      return NextResponse.json(
        { status: "success", source: "in_memory_store", incident: newIncident },
        { status: 201 }
      );
    }
  } catch (error) {
    console.error("Error creating incident:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to create incident", code: "INCIDENT_CREATE_FAILED" },
      { status: 500 }
    );
  }
}

