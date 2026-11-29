// Committed Live-API Fallback Snapshot Loader
// Kept in a standalone non-"use client" module (without "server-only") so Next.js server routes,
// prisma/seed.ts, and test scripts share the exact 7,425-detection national backup snapshot
// without bundling snapshot JSON into client components.

import snapshotJson from "../data/fallback-firms-snapshot.json";
import type { RawFireDetection } from "./firms";

interface CompactSnapshotFile {
  exportedAt: string;
  bbox: string;
  days: number;
  sources: string[];
  activeCellsCount: number;
  detectionCount: number;
  satellitesSummary: Record<string, number>;
  detections: {
    la: number;
    lo: number;
    f: number;
    c: string;
    s: string;
    t: string;
  }[];
}

const parsedSnapshot = snapshotJson as CompactSnapshotFile;
let cachedDetections: RawFireDetection[] | null = null;

function expandConfidence(code: string): "low" | "nominal" | "high" {
  if (code === "h" || code === "high") return "high";
  if (code === "l" || code === "low") return "low";
  return "nominal";
}

function inferInstrument(satellite: string): string {
  return satellite === "AQUA" || satellite === "TERRA" ? "MODIS" : "VIIRS";
}

function inferDayNight(isoTimestamp: string): "D" | "N" {
  const hour = Number(isoTimestamp.slice(11, 13));
  // Over India (IST = UTC+5:30), daytime swaths occur ~03:00–13:00 UTC
  return hour >= 3 && hour <= 13 ? "D" : "N";
}

/**
 * Returns immutable summary metadata for the committed live NASA FIRMS backup snapshot.
 */
export function getFallbackSnapshotMetadata() {
  return {
    exportedAt: parsedSnapshot.exportedAt,
    bbox: parsedSnapshot.bbox,
    days: parsedSnapshot.days,
    sources: parsedSnapshot.sources,
    activeCellsCount: parsedSnapshot.activeCellsCount,
    detectionCount: parsedSnapshot.detectionCount,
    satellitesSummary: parsedSnapshot.satellitesSummary,
  };
}

/**
 * Lazily hydrates and memoizes RawFireDetection[] from data/fallback-firms-snapshot.json.
 */
export function getFallbackSnapshotDetections(): RawFireDetection[] {
  if (!cachedDetections) {
    cachedDetections = parsedSnapshot.detections.map((d) => {
      const acqDate = d.t.slice(0, 10);
      const acqTime = `${d.t.slice(11, 13)}${d.t.slice(14, 16)}`;
      return {
        latitude: d.la,
        longitude: d.lo,
        frp: d.f,
        confidence: d.c,
        confidenceNormalized: expandConfidence(d.c),
        satellite: d.s,
        instrument: inferInstrument(d.s),
        acqDate,
        acqTime,
        acqDatetime: new Date(d.t),
        daynight: inferDayNight(d.t),
      };
    });
  }
  return cachedDetections;
}
