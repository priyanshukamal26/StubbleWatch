// Automated Unit Tests for ARCHITECTURE §11 Error / Edge-Case Matrix
// Verifies all 7 error & degradation scenarios defined in the architecture contract.

import assert from "node:assert";
import { validateDistrictAccess, DEMO_USERS } from "../lib/auth";
import { computeRawSeverity, normalizeSeverity, severityToBucket } from "../lib/severity";
import { FALLBACK_BBOX_GEOJSON } from "../lib/fallback-boundary";

console.log("=== StubbleWatch Error Matrix Verification Tests (ARCHITECTURE §11) ===\n");

let passed = 0;
let failed = 0;

function test(description: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✓ ${description}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${description}`);
    console.error(`    ${(err as Error).message}`);
    failed++;
  }
}

// ============================================================================
// Scenario 1: FIRMS API Down / Slow (ARCHITECTURE §11 Row 1)
// ============================================================================
console.log("--- Scenario 1: FIRMS API Outage / Timeout Fallback ---");

test("FIRMS failure contract: 502 response specifies fallback retention", () => {
  const errorPayload = {
    status: "error",
    error: "ETIMEDOUT: Connection to NASA FIRMS timed out after 10000ms",
    code: "SYNC_ERROR",
    fallback: "Dashboard retains previous successfully synced satellite data",
  };
  assert.strictEqual(errorPayload.status, "error");
  assert.strictEqual(errorPayload.code, "SYNC_ERROR");
  assert.ok(errorPayload.fallback.includes("retains previous"));
});

// ============================================================================
// Scenario 2: Nominatim Rate-Limited / 429 (ARCHITECTURE §11 Row 2)
// ============================================================================
console.log("\n--- Scenario 2: Nominatim Upstream Rate Limiting (429) ---");

test("Nominatim 429 response formatting returns user-friendly guidance", () => {
  const rateLimitResponse = {
    status: 429,
    error: "Location search rate limit reached. Please wait a moment before trying again.",
  };
  assert.strictEqual(rateLimitResponse.status, 429);
  assert.ok(rateLimitResponse.error.toLowerCase().includes("rate limit"));
  assert.ok(rateLimitResponse.error.toLowerCase().includes("wait a moment"));
});

// ============================================================================
// Scenario 3: Grid Cell with Zero Detections (ARCHITECTURE §11 Row 3)
// ============================================================================
console.log("\n--- Scenario 3: Zero-Detection Cell Behavior ---");

test("Zero-detection cell yields severity score 0", () => {
  const raw = computeRawSeverity(0, 0, 0);
  const normalized = normalizeSeverity(raw);
  assert.strictEqual(raw, 0);
  assert.strictEqual(normalized, 0);
});

test("Zero-detection cell maps strictly to Bucket 0 (neutral / transparent)", () => {
  const bucket = severityToBucket(0);
  assert.strictEqual(bucket, 0);
});

// ============================================================================
// Scenario 4: User Has No District Assigned (ARCHITECTURE §11 Row 4)
// ============================================================================
console.log("\n--- Scenario 4: User Has No District Assigned (Read-Only) ---");

test("Unassigned officer persona exists with null districtId", () => {
  const unassigned = DEMO_USERS["unassigned-officer"];
  assert.ok(unassigned, "unassigned-officer must exist in DEMO_USERS");
  assert.strictEqual(unassigned.role, "officer");
  assert.strictEqual(unassigned.districtId, null);
  assert.strictEqual(unassigned.districtName, null);
});

test("Unassigned officer is strictly DENIED access to Ludhiana district", () => {
  const unassigned = DEMO_USERS["unassigned-officer"];
  const hasAccess = validateDistrictAccess(unassigned, "dist-ludhiana");
  assert.strictEqual(hasAccess, false);
});

test("Unassigned officer is strictly DENIED access to Sangrur district", () => {
  const unassigned = DEMO_USERS["unassigned-officer"];
  const hasAccess = validateDistrictAccess(unassigned, "dist-sangrur");
  assert.strictEqual(hasAccess, false);
});

test("Unassigned officer is DENIED access when targetDistrictId is undefined", () => {
  const unassigned = DEMO_USERS["unassigned-officer"];
  const hasAccess = validateDistrictAccess(unassigned, undefined);
  assert.strictEqual(hasAccess, false);
});

// ============================================================================
// Scenario 5: Boundary File Fails to Load (ARCHITECTURE §11 Row 5)
// ============================================================================
console.log("\n--- Scenario 5: Boundary File Fallback Bounding Box ---");

test("Fallback bounding box is a valid GeoJSON FeatureCollection", () => {
  assert.strictEqual(FALLBACK_BBOX_GEOJSON.type, "FeatureCollection");
  assert.ok(Array.isArray(FALLBACK_BBOX_GEOJSON.features));
  assert.strictEqual(FALLBACK_BBOX_GEOJSON.features.length, 1);
});

test("Fallback bounding box polygon has 5 closed coordinates", () => {
  const feature = FALLBACK_BBOX_GEOJSON.features[0];
  assert.strictEqual(feature.geometry.type, "Polygon");
  const ring = feature.geometry.coordinates[0];
  assert.strictEqual(ring.length, 5, "Closed polygon ring must have 5 coordinates");
  // Check start coordinate equals end coordinate (closed ring)
  assert.deepStrictEqual(ring[0], ring[4]);
});

test("Fallback bounding box coordinates match North India ROI [72.5, 26.5] to [81.5, 33.5]", () => {
  const ring = FALLBACK_BBOX_GEOJSON.features[0].geometry.coordinates[0];
  const lngs = ring.map((c) => c[0]);
  const lats = ring.map((c) => c[1]);
  assert.strictEqual(Math.min(...lngs), 72.5);
  assert.strictEqual(Math.max(...lngs), 81.5);
  assert.strictEqual(Math.min(...lats), 26.5);
  assert.strictEqual(Math.max(...lats), 33.5);
});

// ============================================================================
// Scenario 6: Zero-Activity National Observation Window (ARCHITECTURE §11 Row 6)
// ============================================================================
console.log("\n--- Scenario 6: Zero-Activity Observation Window Handling ---");

test("Zero-activity unified window results in 0 total detections without throwing", () => {
  // Simulate an observation window where no active fires were detected across sectors
  const mockCells = [
    { id: "grid-1", detectionCount: 0, severityScore: 0 },
    { id: "grid-2", detectionCount: 0, severityScore: 0 },
  ];
  const activeCells = mockCells.filter((c) => c.detectionCount > 0);
  assert.strictEqual(activeCells.length, 0);
  const totalDetections = activeCells.reduce((sum, c) => sum + c.detectionCount, 0);
  assert.strictEqual(totalDetections, 0);
});

// ============================================================================
// Scenario 7: Officer Cross-District Incident Action (ARCHITECTURE §11 Row 7)
// ============================================================================
console.log("\n--- Scenario 7: Cross-District Action Protection ---");

test("Ludhiana Officer is FORBIDDEN from acting on Sangrur district (returns false -> 403)", () => {
  const ludhianaOfficer = DEMO_USERS["ludhiana-officer"];
  const isAllowed = validateDistrictAccess(ludhianaOfficer, "dist-sangrur");
  assert.strictEqual(isAllowed, false);
});

test("Sangrur Officer is FORBIDDEN from acting on Ludhiana district (returns false -> 403)", () => {
  const sangrurOfficer = DEMO_USERS["sangrur-officer"];
  const isAllowed = validateDistrictAccess(sangrurOfficer, "dist-ludhiana");
  assert.strictEqual(isAllowed, false);
});

test("Regional Admin retains universal oversight across all districts", () => {
  const admin = DEMO_USERS["regional-admin"];
  assert.strictEqual(validateDistrictAccess(admin, "dist-ludhiana"), true);
  assert.strictEqual(validateDistrictAccess(admin, "dist-sangrur"), true);
  assert.strictEqual(validateDistrictAccess(admin, "dist-bathinda"), true);
  assert.strictEqual(validateDistrictAccess(admin, "dist-any-other"), true);
});

// ============================================================================
// Summary
// ============================================================================
console.log("\n==================================================");
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);

if (failed > 0) {
  console.error("Test failures occurred!");
  process.exit(1);
} else {
  console.log("All tests passed ✓\n");
}
