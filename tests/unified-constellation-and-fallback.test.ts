// Automated Tests for Unified Multi-Satellite Constellation & Committed Fallback Snapshot
// Replaces retired per-pass time-slider tests (ADR-018).
// Run: npx tsx tests/unified-constellation-and-fallback.test.ts

import assert from "node:assert";
import { FIRMS_SOURCES_LIST } from "../lib/firms";
import { isInsideIndia } from "../lib/india-boundary";
import { generateIndiaGrid, binDetectionsIntoCells } from "../lib/grid";
import { scoreCells } from "../lib/severity";
import { getLocationDetails } from "../lib/gazetteer";
import { UNIFIED_BASELINE_SATELLITE_LABEL, normalizeDistrictId } from "../lib/demo-baseline";
import {
  getFallbackSnapshotDetections,
  getFallbackSnapshotMetadata,
} from "../lib/fallback-snapshot";
import { formatUnifiedSectorSatellites } from "../lib/grid-persistence";
import { computeReconciledReports } from "../lib/reports-math";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}`);
    console.error(`    ${(err as Error).message}`);
    failed++;
  }
}

console.log("\n=== Unified Multi-Constellation & Fallback Snapshot Tests (ADR-018) ===");

console.log("\n--- Active NASA FIRMS Constellation Feeds ---");
test("FIRMS sources include VIIRS NOAA-20, VIIRS NOAA-21, and MODIS NRT", () => {
  assert.ok(FIRMS_SOURCES_LIST.includes("VIIRS_NOAA20_NRT"));
  assert.ok(FIRMS_SOURCES_LIST.includes("VIIRS_NOAA21_NRT"));
  assert.ok(FIRMS_SOURCES_LIST.includes("MODIS_NRT"));
});

test("Suomi-NPP (SNPP) remains strictly excluded from active FIRMS feeds (ADR-006)", () => {
  for (const src of FIRMS_SOURCES_LIST) {
    assert.ok(!src.toUpperCase().includes("SNPP") && !src.toUpperCase().includes("SUOMI"));
  }
});

console.log("\n--- Committed Live-API Fallback Snapshot Integrity ---");
const meta = getFallbackSnapshotMetadata();
const snapshotDetections = getFallbackSnapshotDetections();

test("Fallback snapshot contains thousands of live multi-satellite detections", () => {
  assert.ok(snapshotDetections.length >= 5000, `Expected >=5000 detections, got ${snapshotDetections.length}`);
  assert.strictEqual(snapshotDetections.length, meta.detectionCount);
  assert.ok(meta.activeCellsCount >= 300, `Expected >=300 active sectors, got ${meta.activeCellsCount}`);
});

test("Fallback snapshot includes detections from NOAA-20, NOAA-21, and MODIS sensors", () => {
  const sats = new Set(snapshotDetections.map((d) => d.satellite));
  assert.ok(sats.has("NOAA-20"), "Must include NOAA-20");
  assert.ok(sats.has("NOAA-21"), "Must include NOAA-21");
  assert.ok(sats.has("AQUA") || sats.has("TERRA"), "Must include MODIS Aqua/Terra");
});

test("Every detection in fallback snapshot sits strictly inside Survey of India boundary", () => {
  for (const d of snapshotDetections) {
    assert.strictEqual(
      isInsideIndia(d.latitude, d.longitude),
      true,
      `Outside-India coordinate found in fallback snapshot: ${d.latitude}, ${d.longitude}`
    );
  }
});

console.log("\n--- Unified Grid Binning & Multi-Satellite Sector Attribution ---");
const baseGrid = generateIndiaGrid();
const binned = binDetectionsIntoCells(baseGrid, snapshotDetections);
const scored = scoreCells(binned);
const activeCells = scored.filter((c) => c.detectionCount > 0);
const emptyCells = scored.filter((c) => c.detectionCount === 0);

test("Unified binning preserves every fallback snapshot detection inside the 563-sector grid", () => {
  assert.strictEqual(scored.length, 563);
  const totalBinned = activeCells.reduce((acc, c) => acc + c.detectionCount, 0);
  assert.strictEqual(totalBinned, snapshotDetections.length);
  assert.ok(activeCells.length >= 300);
});

test("Active sectors format combined multi-constellation labels cleanly", () => {
  const multiSatCell = activeCells.find(
    (c) => new Set(c.detections.map((d) => d.satellite)).size > 1
  );
  assert.ok(multiSatCell, "Expected at least one sector with multiple satellite sources");
  const label = formatUnifiedSectorSatellites(multiSatCell.detections);
  assert.ok(label.includes(" / "), `Expected multi-sensor summary joined with ' / ', got '${label}'`);
  assert.strictEqual(
    formatUnifiedSectorSatellites([]),
    UNIFIED_BASELINE_SATELLITE_LABEL
  );
  assert.ok(emptyCells.length > 0);
});

test("Full fallback snapshot reconciles District vs Central Command totals 100%", () => {
  const reportCells = scored.map((c) => {
    const loc = getLocationDetails(c.centerLat, c.centerLng);
    return {
      id: c.cellId,
      district: loc.district,
      districtId: normalizeDistrictId(loc.district),
      state: loc.state,
      detectionCount: c.detectionCount,
      maxFrp: c.maxFrp,
      severityScore: c.severityScore,
    };
  });
  const bundle = computeReconciledReports(reportCells, []);
  assert.strictEqual(bundle.centralSummary.reconciled, true);
  assert.strictEqual(bundle.centralSummary.activeSectors, activeCells.length);
  assert.strictEqual(bundle.centralSummary.totalDetections, snapshotDetections.length);
});

console.log(`\n${"=".repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("All tests passed ✓\n");
}
