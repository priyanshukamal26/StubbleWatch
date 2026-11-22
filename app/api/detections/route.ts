// Detections Detail API Route (SPEC FR-4, ARCHITECTURE §4)
// Returns individual satellite detections (lat/lng, FRP, normalized confidence, satellite, timestamp)
// inside a selected GridCell, reading PostgreSQL first with deterministic snapshot fallback.

import { NextRequest, NextResponse } from "next/server";
import { getDetectionsForCell } from "@/lib/monitoring-data";

export async function GET(request: NextRequest) {
  try {
    const cellId = request.nextUrl.searchParams.get("cell");
    if (!cellId || cellId.trim() === "") {
      return NextResponse.json(
        { error: "Validation error: 'cell' query parameter is required", code: "MISSING_CELL_ID" },
        { status: 400 }
      );
    }

    const result = await getDetectionsForCell(cellId.trim());
    if (!result.exists) {
      return NextResponse.json(
        { error: `Grid cell '${cellId}' was not found`, code: "CELL_NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      source: result.source,
      cellId: cellId.trim(),
      count: result.detections.length,
      detections: result.detections,
    });
  } catch (error) {
    if ((error as { digest?: string })?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }
    console.error("Error fetching cell detections:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to fetch detections", code: "DETECTIONS_ERROR" },
      { status: 500 }
    );
  }
}
