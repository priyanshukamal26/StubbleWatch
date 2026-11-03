// Unit Tests for Grid Generation (P2.2) and Severity Scoring
// Tests: cell area ≈ 2500km² ± 5%, severity formula, boundary clipping, binning
// Run: pnpm exec tsx tests/grid-and-severity.test.ts

import { generateNorthIndiaGrid, binDetectionsIntoCells, confidenceToNumeric } from "../lib/grid";
import { computeRawSeverity, normalizeSeverity, severityToBucket, scoreCells } from "../lib/severity";
import type { RawFireDetection } from "../lib/firms";

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string): void {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

function assertApprox(actual: number, expected: number, tolerance: number, message: string): void {
  const diff = Math.abs(actual - expected);
  const pct = (diff / expected) * 100;
  if (pct <= tolerance) {
    console.log(`  ✓ ${message} (actual: ${actual.toFixed(1)}, expected: ${expected}, within ${pct.toFixed(1)}%)`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message} (actual: ${actual.toFixed(1)}, expected: ${expected}, diff: ${pct.toFixed(1)}%)`);
    failed++;
  }
}

// ── Grid Generation Tests ──────────────────────────────────────────────

console.log("\n=== Grid Generation ===");

const grid = generateNorthIndiaGrid();

console.log(`\n  Generated ${grid.length} grid cells over North India ROI`);

assert(grid.length > 0, "Grid has at least 1 cell");
assert(grid.length > 20, "Grid has at least 20 cells (covers meaningful area)");
assert(grid.length < 500, "Grid has fewer than 500 cells (not overgenerated)");

// Test cell area: each should be ≈ 2500 km² ± 5%
console.log("\n--- Cell area validation (target: 2500 km² ± 5%) ---");

const areas = grid.map((c) => c.areaKm2);
const minArea = Math.min(...areas);
const maxArea = Math.max(...areas);
const avgArea = areas.reduce((s, a) => s + a, 0) / areas.length;

console.log(`  Area range: ${minArea.toFixed(0)} – ${maxArea.toFixed(0)} km², avg: ${avgArea.toFixed(0)} km²`);

// Check average area is within 5% of 2500 km²
assertApprox(avgArea, 2500, 5, "Average cell area ≈ 2500 km²");

// Check every cell is within 10% of 2500 km²
// (allowing a slightly wider per-cell tolerance due to latitude variation across the ROI)
let allWithin10 = true;
for (const c of grid) {
  if (Math.abs(c.areaKm2 - 2500) / 2500 > 0.10) {
    allWithin10 = false;
    console.error(`    Cell ${c.cellId} has area ${c.areaKm2.toFixed(0)} km² (>10% off)`);
  }
}
assert(allWithin10, "All cells within 10% of 2500 km²");

// Test that all cells are inside India
console.log("\n--- Boundary clipping ---");
assert(
  grid.every((c) => c.centerLat >= 26 && c.centerLat <= 34),
  "All cell centers between 26°N and 34°N"
);
assert(
  grid.every((c) => c.centerLng >= 72 && c.centerLng <= 82),
  "All cell centers between 72°E and 82°E"
);

// Test deterministic cell IDs
assert(
  grid.every((c) => c.cellId.startsWith("grid-")),
  "All cells have deterministic 'grid-N' IDs"
);

// Unique IDs
const uniqueIds = new Set(grid.map((c) => c.cellId));
assert(uniqueIds.size === grid.length, "All cell IDs are unique");

// Test geometry validity
assert(
  grid.every((c) => c.geometry.type === "Feature" && c.geometry.geometry.type === "Polygon"),
  "All cells are GeoJSON Feature<Polygon>"
);

// ── Severity Score Tests ──────────────────────────────────────────────

console.log("\n=== Severity Scoring ===");

// Zero detections → zero severity
assert(computeRawSeverity(0, 66, 5) === 0, "Zero detections → raw severity 0");
assert(normalizeSeverity(0) === 0, "Normalize(0) → 0");

// Known value test: 10 detections, nominal confidence (66), mean FRP 5 MW
// raw = log(11) * 66 * 5 = 2.3979 * 66 * 5 = 791.3
const raw10 = computeRawSeverity(10, 66, 5);
assertApprox(raw10, 791.3, 1, "10 detections, conf=66, frp=5 → raw ≈ 791");

// Normalized: 791.3 / 8000 ≈ 0.0989
const norm10 = normalizeSeverity(raw10);
assertApprox(norm10, 0.099, 5, "Normalized score ≈ 0.099");
assert(severityToBucket(norm10) === 0, "Score 0.099 → bucket 0 (lightest)");

// High severity: 50 detections, all high confidence (100), mean FRP 20 MW
// raw = log(51) * 100 * 20 = 3.932 * 100 * 20 = 7863.6
const rawHigh = computeRawSeverity(50, 100, 20);
assertApprox(rawHigh, 7864, 1, "50 det, conf=100, frp=20 → raw ≈ 7864");

const normHigh = normalizeSeverity(rawHigh);
assert(normHigh > 0.9 && normHigh <= 1.0, "Extreme fire → severity > 0.9");
assert(severityToBucket(normHigh) === 6, "Extreme fire → bucket 6 (darkest red)");

// Clamping test: beyond calibration ceiling
const rawExtreme = computeRawSeverity(200, 100, 50);
assert(normalizeSeverity(rawExtreme) === 1.0, "Extreme score clamped to 1.0");

// Bucket boundary tests
console.log("\n--- Severity bucket boundaries ---");
assert(severityToBucket(0.0) === 0, "0.00 → bucket 0");
assert(severityToBucket(0.09) === 0, "0.09 → bucket 0");
assert(severityToBucket(0.10) === 1, "0.10 → bucket 1");
assert(severityToBucket(0.24) === 1, "0.24 → bucket 1");
assert(severityToBucket(0.25) === 2, "0.25 → bucket 2");
assert(severityToBucket(0.55) === 4, "0.55 → bucket 4");
assert(severityToBucket(0.84) === 5, "0.84 → bucket 5");
assert(severityToBucket(0.85) === 6, "0.85 → bucket 6");
assert(severityToBucket(1.0) === 6, "1.00 → bucket 6");

// ── Confidence to Numeric Tests ──────────────────────────────────────

console.log("\n=== Confidence Mapping ===");
assert(confidenceToNumeric("low") === 33, "low → 33");
assert(confidenceToNumeric("nominal") === 66, "nominal → 66");
assert(confidenceToNumeric("high") === 100, "high → 100");

// ── Detection Binning Tests ──────────────────────────────────────────

console.log("\n=== Detection Binning ===");

// Create mock detections at known positions inside Punjab
const mockDetections: RawFireDetection[] = [
  // Ludhiana area (30.9°N, 75.85°E) — should fall into a grid cell
  {
    latitude: 30.9, longitude: 75.85, frp: 10.5,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0830",
    acqDatetime: new Date("2026-10-31T08:30:00Z"), daynight: "D",
  },
  // Another detection near Ludhiana (should bin into same cell)
  {
    latitude: 30.88, longitude: 75.87, frp: 5.2,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0830",
    acqDatetime: new Date("2026-10-31T08:30:00Z"), daynight: "D",
  },
  // Amritsar area (31.63°N, 74.87°E) — different cell
  {
    latitude: 31.63, longitude: 74.87, frp: 15.0,
    confidence: "h", confidenceNormalized: "high",
    satellite: "MODIS_NRT", instrument: "MODIS",
    acqDate: "2026-10-31", acqTime: "1045",
    acqDatetime: new Date("2026-10-31T10:45:00Z"), daynight: "D",
  },
];

const binnedCells = binDetectionsIntoCells(grid, mockDetections);

assert(binnedCells.length === grid.length, "Binned cells count matches grid cells count");

const cellsWithDetections = binnedCells.filter((c) => c.detectionCount > 0);
assert(cellsWithDetections.length >= 1, "At least 1 cell has detections");
assert(cellsWithDetections.length <= 3, "At most 3 cells have detections (3 mock points)");

// Total detections across all cells should equal input count (none lost)
const totalBinned = binnedCells.reduce((s, c) => s + c.detectionCount, 0);
assert(totalBinned === 3, "All 3 mock detections binned (none lost)");

// Ludhiana cell should have 2 detections
const ludhianaCell = binnedCells.find(
  (c) => c.detections.some((d) => d.latitude === 30.9 && d.longitude === 75.85)
);
assert(ludhianaCell !== undefined, "Found cell containing Ludhiana detection");
if (ludhianaCell) {
  assert(ludhianaCell.detectionCount === 2, "Ludhiana cell has 2 detections");
  assertApprox(ludhianaCell.maxFrp, 10.5, 0.1, "Ludhiana cell maxFrp = 10.5 MW");
  assertApprox(ludhianaCell.meanFrp, 7.85, 1, "Ludhiana cell meanFrp ≈ 7.85 MW");
}

// ── scoreCells integration test ──────────────────────────────────────

console.log("\n=== scoreCells Integration ===");

const scoredCells = scoreCells(binnedCells);
assert(scoredCells.length === binnedCells.length, "scoreCells returns same cell count");

const scoredWithDetections = scoredCells.filter((c) => c.severityScore > 0);
assert(scoredWithDetections.length === cellsWithDetections.length, "Cells with detections have severity > 0");

const emptyCells = scoredCells.filter((c) => c.detectionCount === 0);
assert(emptyCells.every((c) => c.severityScore === 0), "Empty cells have severity 0");
assert(
  scoredCells.every((c) => c.severityScore >= 0 && c.severityScore <= 1.0),
  "All severity scores in [0, 1] range"
);
assert(
  scoredCells.every((c) => c.severityBucket >= 0 && c.severityBucket <= 6),
  "All severity buckets in [0, 6] range"
);

// ── Summary ──────────────────────────────────────────────────────────

console.log(`\n${"=".repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("All tests passed ✓\n");
}

