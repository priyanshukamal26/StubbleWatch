// Incidents API Route
// Handles incident creation and listing with server-side district scoping (SPEC FR-7, SEC-1).
// Architecture reference: docs/ARCHITECTURE.md §4

import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  validateDistrictAccess,
  canModifyIncidents,
  isCentralAdmin,
  getLocalDistrictAuthority,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface IncidentRecord {
  id: string;
  gridCellId: string;
  detectionId: string | null;
  assigneeId: string | null;
  assigneeName?: string;
  districtId: string;
  districtName?: string;
  state?: string;
  status: "Pending" | "Under Review" | "Resolved";
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

// Global in-memory incident store for resilient demonstration across all 5 key districts
export const inMemoryIncidents: IncidentRecord[] = [
  {
    id: "inc-sangrur-01",
    gridCellId: "grid-91",
    detectionId: null,
    assigneeId: "user-sangrur-01",
    assigneeName: "Gurpreet Kaur",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
    state: "Punjab",
    status: "Under Review",
    note: "High thermal anomaly (35.1 MW) detected in Dhuri tehsil. Patwari enforcement team dispatched to Benra village tract.",
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "inc-ludhiana-01",
    gridCellId: "grid-63",
    detectionId: null,
    assigneeId: "user-ludhiana-01",
    assigneeName: "Harpreet Singh",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
    state: "Punjab",
    status: "Pending",
    note: "Jagraon agricultural corridor cluster flagged for field verification. Ground team scheduled.",
    createdAt: new Date(Date.now() - 5400000).toISOString(),
    updatedAt: new Date(Date.now() - 5400000).toISOString(),
  },
  {
    id: "inc-karnal-01",
    gridCellId: "grid-135",
    detectionId: null,
    assigneeId: "user-karnal-01",
    assigneeName: "Anil Kumar",
    districtId: "dist-karnal",
    districtName: "Karnal",
    state: "Haryana",
    status: "Under Review",
    note: "Assandh block active burning site identified via VIIRS pass. Inspection unit en route.",
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "inc-bathinda-01",
    gridCellId: "grid-105",
    detectionId: null,
    assigneeId: "user-bathinda-01",
    assigneeName: "Manpreet Singh",
    districtId: "dist-bathinda",
    districtName: "Bathinda",
    state: "Punjab",
    status: "Pending",
    note: "Rampura Phul tehsil cluster reported. Flying squad allocated.",
    createdAt: new Date(Date.now() - 9000000).toISOString(),
    updatedAt: new Date(Date.now() - 9000000).toISOString(),
  },
  {
    id: "inc-bulandshahr-01",
    gridCellId: "grid-143",
    detectionId: null,
    assigneeId: "user-bulandshahr-01",
    assigneeName: "Priya Verma",
    districtId: "dist-bulandshahr",
    districtName: "Bulandshahr",
    state: "Uttar Pradesh",
    status: "Resolved",
    note: "Khurja agricultural belt site inspected. Fire contained, challan issued under environmental guidelines.",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 14400000).toISOString(),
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

    // If a district officer explicitly requests another district, reject server-side (SPEC FR-7)
    if (
      session.role === "district_officer" &&
      requestedDistrict &&
      requestedDistrict.toLowerCase().replace(/^dist-/, "") !== session.districtId?.toLowerCase().replace(/^dist-/, "")
    ) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName} cannot access incidents in foreign district ${requestedDistrict}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    const targetDistrict = isCentralAdmin(session) ? requestedDistrict : session.districtId;

    // 1. Attempt database query if Postgres is configured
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
      // In-memory fallback
    }

    // 2. In-memory fallback with RBAC scoping
    const filtered = inMemoryIncidents.filter((inc) => {
      if (isCentralAdmin(session) || session.role === "observer") {
        return targetDistrict ? inc.districtId.toLowerCase().includes(targetDistrict.toLowerCase().replace(/^dist-/, "")) : true;
      }
      // District officer scoping
      const sessionClean = session.districtId?.toLowerCase().replace(/^dist-/, "") || "";
      const incClean = inc.districtId.toLowerCase().replace(/^dist-/, "");
      return sessionClean === incClean;
    });

    return NextResponse.json({
      source: "in_memory_store",
      role: session.role,
      roleLabel: session.roleLabel,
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

    if (!canModifyIncidents(session)) {
      return NextResponse.json(
        { error: "Forbidden: Read-only observer mode cannot create or assign incidents", code: "FORBIDDEN_READ_ONLY" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { gridCellId, detectionId, assigneeId, note, districtId, districtName, state } = body;

    if (!gridCellId) {
      return NextResponse.json(
        { error: "Validation error: gridCellId is required", code: "MISSING_GRID_CELL" },
        { status: 400 }
      );
    }

    const effectiveDistrictId = districtId || session.districtId || "dist-sangrur";

    // STRICT SERVER-SIDE DISTRICT ENFORCEMENT (SPEC FR-7, SEC-1)
    if (!isCentralAdmin(session) && !validateDistrictAccess(session, effectiveDistrictId)) {
      return NextResponse.json(
        {
          error: `Forbidden: Officer in ${session.districtName || session.districtId} cannot create an incident in foreign district ${effectiveDistrictId}`,
          code: "FORBIDDEN_CROSS_DISTRICT",
        },
        { status: 403 }
      );
    }

    const localAuthority = getLocalDistrictAuthority(
      districtName || session.districtName || "Sangrur",
      state || session.state || "Punjab"
    );

    const newIncident: IncidentRecord = {
      id: `inc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      gridCellId,
      detectionId: detectionId || null,
      assigneeId: assigneeId || localAuthority.userId || session.id,
      assigneeName: localAuthority.name,
      districtId: effectiveDistrictId,
      districtName: districtName || session.districtName || "Sangrur",
      state: state || session.state || "Punjab",
      status: "Pending",
      note: note || "Administrative verification dispatched from satellite observation.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Try database insert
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
