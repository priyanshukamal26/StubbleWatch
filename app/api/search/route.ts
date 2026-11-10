// Search & Geocoding API Route
// Proxies OpenStreetMap Nominatim with rate limiting and local caching (SPEC FR-6).
// Architecture reference: docs/ARCHITECTURE.md §4

import { NextRequest, NextResponse } from "next/server";
import { geocodeQuery } from "@/lib/geocode";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q");
    const latParam = searchParams.get("lat");
    const lngParam = searchParams.get("lng");

    let effectiveQuery = query;

    if (!effectiveQuery && latParam && lngParam) {
      effectiveQuery = `${latParam}, ${lngParam}`;
    }

    if (!effectiveQuery || effectiveQuery.trim() === "") {
      return NextResponse.json(
        { error: "Search query 'q' or coordinates 'lat,lng' required", code: "MISSING_QUERY" },
        { status: 400 }
      );
    }

    const result = await geocodeQuery(effectiveQuery);

    if (!result) {
      return NextResponse.json(
        {
          error: `No location found matching '${effectiveQuery}'. Try a district name (e.g. Ludhiana, Sangrur) or decimal coordinates.`,
          code: "LOCATION_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: "success",
      query: effectiveQuery,
      result,
    });
  } catch (error) {
    if ((error as { digest?: string })?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }

    const message = (error as Error).message || "Geocoding query failed";
    const isRateLimited = message.includes("rate limit") || message.includes("429");

    return NextResponse.json(
      {
        error: isRateLimited
          ? "Nominatim search rate limit reached (1 req/sec). Please wait a moment and try again."
          : message,
        code: isRateLimited ? "RATE_LIMITED" : "SEARCH_FAILED",
      },
      { status: isRateLimited ? 429 : 502 }
    );
  }
}

