// Fallback Snapshot Exporter
// Exports currently synced live inside-India detections from Neon PostgreSQL
// into data/fallback-firms-snapshot.json for offline/DB-degraded resilience and seeding.
// Run with: npm run snapshot:fallback

import fs from "node:fs";
import path from "node:path";
import { isInsideIndia } from "../lib/india-boundary";
import { normalizeSatellite, INDIA_BROAD_BBOX } from "../lib/firms";

// Load .env before lazily importing lib/prisma so bare `tsx` works too
const dotEnvPath = path.join(process.cwd(), ".env");
if (fs.existsSync(dotEnvPath) && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(dotEnvPath);
  } catch {
    // Ignore if already loaded via --env-file=.env
  }
}

export interface CompactSnapshotDetection {
  la: number; // latitude
  lo: number; // longitude
  f: number; // FRP (MW)
  c: "h" | "n" | "l"; // normalized confidence
  s: string; // normalized satellite ("NOAA-20" | "NOAA-21" | "AQUA" | "TERRA")
  t: string; // acquisition UTC ISO string
}

export interface FallbackFirmsSnapshotFile {
  exportedAt: string;
  bbox: string;
  days: number;
  sources: string[];
  activeCellsCount: number;
  detectionCount: number;
  satellitesSummary: Record<string, number>;
  detections: CompactSnapshotDetection[];
}

function normalizeConfidenceCode(conf: string): "h" | "n" | "l" {
  const lower = conf.trim().toLowerCase();
  if (lower === "high" || lower === "h") return "h";
  if (lower === "low" || lower === "l") return "l";
  return "n";
}

async function main() {
  const { prisma } = await import("../lib/prisma");
  try {
    console.log("=== Exporting Live Detections to Fallback Snapshot ===");

    const dbDetections = await prisma.detection.findMany({
      orderBy: [{ acqDatetime: "desc" }, { frp: "desc" }],
    });

    if (dbDetections.length === 0) {
      throw new Error(
        "Database Detection table is empty; run live FIRMS sync before exporting snapshot."
      );
    }

    const activeCellIds = new Set<string>();
    const satellitesSummary: Record<string, number> = {};
    const compactRows: CompactSnapshotDetection[] = [];
    let skippedOutsideIndia = 0;

    for (const row of dbDetections) {
      if (!isInsideIndia(row.latitude, row.longitude)) {
        skippedOutsideIndia++;
        continue;
      }

      const sat = normalizeSatellite(row.satellite);
      satellitesSummary[sat] = (satellitesSummary[sat] ?? 0) + 1;
      if (row.gridCellId) {
        activeCellIds.add(row.gridCellId);
      }

      compactRows.push({
        la: Number(row.latitude.toFixed(5)),
        lo: Number(row.longitude.toFixed(5)),
        f: Number(row.frp.toFixed(2)),
        c: normalizeConfidenceCode(row.confidenceNormalized),
        s: sat,
        t: row.acqDatetime.toISOString(),
      });
    }

    const payload: FallbackFirmsSnapshotFile = {
      exportedAt: new Date().toISOString(),
      bbox: INDIA_BROAD_BBOX,
      days: 3,
      sources: ["VIIRS_NOAA20_NRT", "VIIRS_NOAA21_NRT", "MODIS_NRT"],
      activeCellsCount: activeCellIds.size,
      detectionCount: compactRows.length,
      satellitesSummary,
      detections: compactRows,
    };

    const outputPath = path.join(process.cwd(), "data", "fallback-firms-snapshot.json");
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, JSON.stringify(payload), "utf8");

    const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
    console.log(`✓ Exported ${compactRows.length} inside-India detections (${skippedOutsideIndia} clipped)`);
    console.log(`✓ Active sectors: ${activeCellIds.size}`);
    console.log(`✓ Satellites:`, satellitesSummary);
    console.log(`✓ Snapshot written to ${outputPath} (${sizeKb} KB)`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Failed to export fallback snapshot:", err);
  process.exit(1);
});
