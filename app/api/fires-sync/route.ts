// NASA FIRMS Fire Sync API Route
// Supports BOTH Vercel Cron (Bearer CRON_SECRET) and authenticated Manual Sync (POST from UI).
// Ingests satellite active fires, clips to Survey of India boundary, bins into canonical grid,
// persists to Neon PostgreSQL, and revalidates Next.js 'reports' cache tag.

import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { canModifyIncidents, getSession } from "@/lib/auth";
import { FirmsSyncRequestSchema } from "@/lib/schemas";
import { runFirmsSyncPipeline } from "@/lib/monitoring-data";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  return POST(request);
}

export async function POST(request: NextRequest) {
  try {
    // 1. Authorization: either valid CRON_SECRET bearer token OR authenticated officer/admin session
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get("authorization");
    const hasBearerToken = Boolean(authHeader && authHeader.startsWith("Bearer "));
    const isCronAuthorized = Boolean(
      hasBearerToken && cronSecret && authHeader === `Bearer ${cronSecret}`
    );

    if (hasBearerToken) {
      if (!isCronAuthorized) {
        return NextResponse.json(
          { error: "Unauthorized: Invalid cron bearer token", code: "UNAUTHORIZED" },
          { status: 401 }
        );
      }
    } else {
      const session = await getSession(request);
      if (!session) {
        return NextResponse.json(
          {
            error: "Unauthorized: Active officer or admin session required",
            code: "UNAUTHORIZED",
          },
          { status: 401 }
        );
      }
      if (!canModifyIncidents(session)) {
        return NextResponse.json(
          {
            error: "Forbidden: Read-only observer cannot trigger satellite sync",
            code: "FORBIDDEN_OBSERVER",
          },
          { status: 403 }
        );
      }
    }

    // 2. Parse & validate sync request options via Zod
    const body = await request.json().catch(() => ({}));
    const searchParams = request.nextUrl.searchParams;

    const parsed = FirmsSyncRequestSchema.safeParse({
      days: searchParams.get("days") ?? body?.days ?? 3,
      bboxScope:
        searchParams.get("bbox") === "north" || body?.bboxScope === "north"
          ? "north"
          : "india",
    });

    const options = parsed.success ? parsed.data : { days: 3, bboxScope: "india" as const };

    // 3. Run satellite ingestion & Postgres sync
    const syncSummary = await runFirmsSyncPipeline(options);

    // 4. Invalidate reports tag so SSR/cached pages reconcile immediately
    revalidateTag("reports", "max");

    return NextResponse.json(syncSummary);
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
