// Grid Cells API Route
// Returns 50km true-km grid cells with geometries, detection counts, and severity scores.
// Architecture reference: docs/ARCHITECTURE.md §4
// Spec reference: docs/SPEC.md FR-2, FR-3

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateNorthIndiaGrid, binDetectionsIntoCells } from "@/lib/grid";
import { scoreCells } from "@/lib/severity";
import type { RawFireDetection } from "@/lib/firms";

// Sample demonstration fire detections in Punjab agricultural heartland
// Used as fallback when database is unmigrated or empty (demo-day resilience)
const DEMO_DETECTIONS: RawFireDetection[] = [
  // Sangrur (high fire cluster)
  {
    latitude: 30.24, longitude: 75.84, frp: 28.4,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  {
    latitude: 30.22, longitude: 75.88, frp: 35.1,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  {
    latitude: 30.26, longitude: 75.82, frp: 18.2,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  // Bathinda
  {
    latitude: 30.21, longitude: 74.95, frp: 22.0,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  {
    latitude: 30.18, longitude: 74.92, frp: 14.3,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  // Ludhiana
  {
    latitude: 30.90, longitude: 75.85, frp: 16.5,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "VIIRS_NOAA21_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0731",
    acqDatetime: new Date("2026-10-31T07:31:00Z"), daynight: "D",
  },
  // Amritsar
  {
    latitude: 31.63, longitude: 74.87, frp: 12.0,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "MODIS_NRT", instrument: "MODIS",
    acqDate: "2026-10-31", acqTime: "1045",
    acqDatetime: new Date("2026-10-31T10:45:00Z"), daynight: "D",
  },
  // Karnal, Haryana
  {
    latitude: 29.68, longitude: 76.99, frp: 19.8,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
];

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pass = searchParams.get("pass") || "latest";

    // 1. Attempt to fetch real grid cells from Postgres if available
    try {
      const dbCells = await prisma.gridCell.findMany({
        orderBy: { passTimestamp: "desc" },
        take: 300,
        select: {
          id: true,
          geometry: true,
          passTimestamp: true,
          satellite: true,
          detectionCount: true,
          maxFrp: true,
          severityScore: true,
        },
      });

      if (dbCells && dbCells.length > 0) {
        return NextResponse.json({
          source: "database",
          pass,
          totalCells: dbCells.length,
          cells: dbCells,
        });
      }
    } catch {
      // Database not yet configured or reachable; proceed to in-memory fallback
    }

    // 2. In-memory fallback: compute 50km grid with demo detections
    const grid = generateNorthIndiaGrid();
    const binned = binDetectionsIntoCells(grid, DEMO_DETECTIONS);
    const scored = scoreCells(binned);

    const formattedCells = scored.map((c) => ({
      id: c.cellId,
      geometry: c.geometry,
      passTimestamp: new Date().toISOString(),
      satellite: "NOAA-20 / NOAA-21 / MODIS",
      detectionCount: c.detectionCount,
      maxFrp: c.maxFrp,
      severityScore: c.severityScore,
      severityBucket: c.severityBucket,
      centerLat: c.centerLat,
      centerLng: c.centerLng,
    }));

    return NextResponse.json({
      source: "in_memory_demo",
      pass,
      totalCells: formattedCells.length,
      activeCellsCount: formattedCells.filter((c) => c.detectionCount > 0).length,
      cells: formattedCells,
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
