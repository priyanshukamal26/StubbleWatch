// Grid Cells API Route
// Returns unified multi-constellation (VIIRS NOAA-20 + NOAA-21 + MODIS) canonical India grid cells
// with geometries, detection counts, district enrichment, and severity scores, querying PostgreSQL
// first with live NASA FIRMS and committed snapshot fallback.

import { NextResponse } from "next/server";
import { getGridCellsData } from "@/lib/monitoring-data";

export async function GET() {
  try {
    const { source, cells } = await getGridCellsData();

    return NextResponse.json({
      source,
      constellation: "VIIRS + MODIS Unified",
      totalCells: cells.length,
      activeCellsCount: cells.filter((c) => c.detectionCount > 0).length,
      realFiresCount: cells.reduce((s, c) => s + (c.realFireCount || c.detectionCount || 0), 0),
      cells,
    });
  } catch (error) {
    if ((error as { digest?: string })?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }
    console.error("Error fetching grid:", error);
    return NextResponse.json(
      { error: (error as Error).message || "Failed to fetch grid", code: "GRID_FETCH_ERROR" },
      { status: 500 }
    );
  }
}
