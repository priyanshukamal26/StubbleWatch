// NASA FIRMS Fire Sync API Route
// Ingests satellite active fires, clips to official India sovereign boundary, and stores detections.
// Architecture reference: docs/ARCHITECTURE.md §4, ADR-006, ADR-008, ADR-014
// Spec reference: docs/SPEC.md FR-1, FR-3

import { NextRequest, NextResponse } from "next/server";
import { fetchFirmsDetections, NORTH_INDIA_BBOX, INDIA_BROAD_BBOX, RawFireDetection } from "@/lib/firms";
import { isInsideIndia } from "@/lib/india-boundary";
import { prisma } from "@/lib/prisma";

// Safe execution timeout budget on Vercel Hobby (up to 300s supported per ADR-014)
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    // 1. Authorization check: protect cron endpoint with CRON_SECRET if configured
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && cronSecret !== "your_random_cron_secret_token") {
      const authHeader = request.headers.get("authorization");
      const expectedBearer = `Bearer ${cronSecret}`;
      if (authHeader !== expectedBearer) {
        return NextResponse.json(
          { error: "Unauthorized: Invalid or missing bearer token in Authorization header", code: "UNAUTHORIZED" },
          { status: 401 }
        );
      }
    }

    // 2. Parse request options
    let bbox = NORTH_INDIA_BBOX;
    let days = 1;

    try {
      const body = await request.json().catch(() => ({}));
      if (body.bbox) bbox = body.bbox;
      if (body.days) days = parseInt(body.days, 10) || 1;
    } catch {
      // Empty body is acceptable; defaults used
    }

    const searchParams = request.nextUrl.searchParams;
    if (searchParams.get("bbox") === "broad") bbox = INDIA_BROAD_BBOX;
    if (searchParams.get("days")) days = parseInt(searchParams.get("days")!, 10) || 1;

    const mapKey = process.env.FIRMS_MAP_KEY;
    if (!mapKey || mapKey === "your_firms_map_key_here") {
      return NextResponse.json(
        {
          error: "FIRMS_MAP_KEY environment variable is not configured. Get a free key at https://firms.modaps.eosdis.nasa.gov/api/map_key/",
          code: "MISSING_MAP_KEY",
        },
        { status: 500 }
      );
    }

    // 3. Fetch active fires from NASA FIRMS Area API
    const rawDetections = await fetchFirmsDetections(mapKey, bbox, days);

    // 4. Point-in-polygon clipping: Filter strictly against the official India boundary
    // Excludes border bleed and non-India coordinates (SPEC FR-1, ADR-008)
    const clippedDetections: RawFireDetection[] = [];
    let nonIndiaCount = 0;

    for (const d of rawDetections) {
      if (isInsideIndia(d.latitude, d.longitude)) {
        clippedDetections.push(d);
      } else {
        nonIndiaCount++;
      }
    }

    // 5. Database persistence (if database is connected)
    let savedCount = 0;
    let dbStatus = "skipped_or_pending";

    try {
      if (clippedDetections.length > 0) {
        // Batch insert detections
        const created = await prisma.detection.createMany({
          data: clippedDetections.map((d) => ({
            latitude: d.latitude,
            longitude: d.longitude,
            frp: d.frp,
            confidenceNormalized: d.confidenceNormalized,
            satellite: d.satellite,
            acqDatetime: d.acqDatetime,
          })),
        });
        savedCount = created.count;
        dbStatus = "synced";
      }
    } catch (dbError) {
      // If DB URL is dummy or DB is unreachable, record warning without crashing API response
      console.warn("Database sync deferred (database not reachable or not migrated yet):", (dbError as Error).message);
      dbStatus = "deferred";
    }

    return NextResponse.json({
      status: "success",
      syncedAt: new Date().toISOString(),
      bbox,
      days,
      totalFetched: rawDetections.length,
      insideIndiaCount: clippedDetections.length,
      clippedOutsideIndiaCount: nonIndiaCount,
      savedToDatabase: savedCount,
      dbStatus,
    });
  } catch (error) {
    console.error("Error executing /api/fires-sync:", error);
    return NextResponse.json(
      {
        error: (error as Error).message || "Internal server error during FIRMS sync",
        code: "SYNC_FAILED",
      },
      { status: 502 }
    );
  }
}
