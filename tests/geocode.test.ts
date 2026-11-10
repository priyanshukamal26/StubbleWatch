// Unit Tests for Search & Geocoding Module (Task P2.6)
// Verifies: coordinate parsing, caching, bounds validation, and empty query handling.
// Run: pnpm exec tsx tests/geocode.test.ts

import { parseCoordinates, geocodeQuery } from "../lib/geocode";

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

async function runTests() {
  console.log("\n=== Coordinate Parsing Unit Tests (SPEC FR-6) ===");

  // 1. Valid coordinates
  const commaCoords = parseCoordinates("30.9, 75.85");
  assert(commaCoords !== null, "Comma-separated coordinates parsed");
  assert(commaCoords?.latitude === 30.9 && commaCoords?.longitude === 75.85, "Correct lat/lng extracted (30.9, 75.85)");

  const spaceCoords = parseCoordinates("30.9010 75.8573");
  assert(spaceCoords !== null, "Space-separated coordinates parsed");
  assert(spaceCoords?.latitude === 30.9010 && spaceCoords?.longitude === 75.8573, "Correct decimal values extracted");

  const negativeCoords = parseCoordinates("-25.5, 133.5");
  assert(negativeCoords !== null, "Negative coordinates supported");
  assert(negativeCoords?.latitude === -25.5, "Negative latitude parsed correctly");

  // 2. Invalid coordinates
  assert(parseCoordinates("95.0, 75.0") === null, "Latitude > 90 rejected");
  assert(parseCoordinates("-95.0, 75.0") === null, "Latitude < -90 rejected");
  assert(parseCoordinates("30.0, 195.0") === null, "Longitude > 180 rejected");
  assert(parseCoordinates("Ludhiana") === null, "Plain text city name rejected as coordinate");
  assert(parseCoordinates("abc, def") === null, "Non-numeric input rejected");

  console.log("\n=== Geocoding Query & Cache Unit Tests ===");

  // 3. Raw coordinate query resolves via parser
  const coordResult = await geocodeQuery("30.2458, 75.8421");
  assert(coordResult !== null, "Raw coordinate query resolved");
  assert(coordResult?.source === "coordinate_parse", "Source marked as coordinate_parse");
  assert(coordResult?.latitude === 30.2458, "Extracted latitude matches input");

  // 4. Pre-cached locations resolve instantly without external network calls
  const ludhiana = await geocodeQuery("ludhiana");
  assert(ludhiana !== null, "Ludhiana query resolved from cache");
  assert(ludhiana?.source === "cache", "Ludhiana served from in-memory cache");
  assert(Math.abs(ludhiana!.latitude - 30.9) < 0.1, "Ludhiana latitude is ~30.9°N");
  assert(Math.abs(ludhiana!.longitude - 75.85) < 0.1, "Ludhiana longitude is ~75.85°E");

  const sangrur = await geocodeQuery("sangrur");
  assert(sangrur !== null, "Sangrur query resolved from cache");
  assert(sangrur?.source === "cache", "Sangrur served from cache");
  assert(Math.abs(sangrur!.latitude - 30.24) < 0.1, "Sangrur latitude is ~30.24°N");

  const bathinda = await geocodeQuery("bathinda");
  assert(bathinda !== null, "Bathinda query resolved from cache");
  assert(bathinda?.source === "cache", "Bathinda served from cache");

  // 5. Empty / whitespace queries
  assert((await geocodeQuery("")) === null, "Empty query returns null");
  assert((await geocodeQuery("   ")) === null, "Whitespace-only query returns null");

  console.log(`\n${"=".repeat(50)}`);
  console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  if (failed > 0) {
    process.exit(1);
  } else {
    console.log("All tests passed ✓\n");
  }
}

runTests();

