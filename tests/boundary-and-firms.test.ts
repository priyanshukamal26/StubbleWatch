// Verification Unit Tests for India Boundary Clip & FIRMS CSV Parser
// Architecture reference: docs/ARCHITECTURE.md, docs/SPEC.md FR-1

import { isInsideIndia } from "../lib/india-boundary";
import { normalizeConfidence, parseFirmsCsv } from "../lib/firms";

console.log("=== StubbleWatch Verification Tests ===");

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${testName}`);
  }
}

// 1. Boundary Point-in-Polygon Tests
console.log("\n1. Testing India Boundary Point-in-Polygon Filter (SPEC FR-1, FR-3):");
assert(isInsideIndia(28.6139, 77.2090), "New Delhi is inside India");
assert(isInsideIndia(31.6340, 74.8723), "Amritsar, Punjab is inside India");
assert(isInsideIndia(30.9010, 75.8573), "Ludhiana, Punjab is inside India");
assert(isInsideIndia(34.0837, 74.7973), "Srinagar, J&K is inside India");
assert(isInsideIndia(34.1526, 77.5771), "Leh, Ladakh is inside India");
assert(isInsideIndia(27.5861, 91.8687), "Tawang, Arunachal Pradesh is inside India");
assert(isInsideIndia(34.3700, 73.4711), "Muzaffarabad (PoK, SOI Claim) is inside India");
assert(isInsideIndia(35.9208, 74.3144), "Gilgit (PoK, SOI Claim) is inside India");
assert(isInsideIndia(35.0, 79.0), "Aksai Chin (SOI Claim) is inside India");

// Regression tests for coordinates OUTSIDE India
assert(!isInsideIndia(14.52128, 99.91885), "Thailand regression coordinate is NOT in India (SPEC FR-1)");
assert(!isInsideIndia(31.5204, 74.3587), "Lahore, Pakistan is NOT in India");
assert(!isInsideIndia(33.6844, 73.0479), "Islamabad, Pakistan is NOT in India");
assert(!isInsideIndia(27.7172, 85.3240), "Kathmandu, Nepal is NOT in India");
assert(!isInsideIndia(23.8103, 90.4125), "Dhaka, Bangladesh is NOT in India");

// 2. Confidence Normalization Tests
console.log("\n2. Testing Confidence Normalization (DATA_AND_ML §3):");
assert(normalizeConfidence("h") === "high", "VIIRS 'h' normalizes to 'high'");
assert(normalizeConfidence("n") === "nominal", "VIIRS 'n' normalizes to 'nominal'");
assert(normalizeConfidence("l") === "low", "VIIRS 'l' normalizes to 'low'");
assert(normalizeConfidence("85") === "high", "MODIS '85' normalizes to 'high'");
assert(normalizeConfidence("65") === "nominal", "MODIS '65' normalizes to 'nominal'");
assert(normalizeConfidence("30") === "low", "MODIS '30' normalizes to 'low'");

// 3. FIRMS CSV Parser Tests
console.log("\n3. Testing FIRMS CSV Parsing:");
const sampleCsv = `latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight
30.9010,75.8573,332.5,0.4,0.4,2026-10-30,0828,NOAA-20,VIIRS,h,2.0NRT,295.2,14.5,D
14.5212,99.9188,320.1,0.5,0.5,2026-10-30,0731,NOAA-21,VIIRS,n,2.0NRT,290.1,6.2,D`;

const parsed = parseFirmsCsv(sampleCsv);
assert(parsed.length === 2, "Parsed exactly 2 detections from CSV");
assert(parsed[0].latitude === 30.9010 && parsed[0].longitude === 75.8573, "First detection has correct coordinates");
assert(parsed[0].confidenceNormalized === "high", "First detection normalized confidence is 'high'");
assert(parsed[0].frp === 14.5, "First detection FRP is 14.5 MW");
assert(parsed[0].acqTime === "0828", "First detection acq_time is '0828'");

console.log(`\n=== Test Results: ${passed} passed, ${failed} failed ===`);
if (failed > 0) {
  process.exit(1);
}
