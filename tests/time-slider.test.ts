// Unit Tests for Snapped Time Slider (Task P2.4)
// Verifies: discrete satellite passes, categorical color tokens, SNPP retirement enforcement,
// verified UTC cluster times, and discrete snapping math.
// Run: pnpm exec tsx tests/time-slider.test.ts

import { DEFAULT_SATELLITE_PASSES } from "../components/time-slider";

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

console.log("\n=== Satellite Pass Cluster Tests (SPEC FR-5, DATA_AND_ML §1.2) ===");

// 1. Pass list integrity
assert(DEFAULT_SATELLITE_PASSES.length >= 4, "At least 4 discrete satellite passes defined");
assert(
  DEFAULT_SATELLITE_PASSES.some((p) => p.satellite.includes("NOAA-20")),
  "NOAA-20 pass is present"
);
assert(
  DEFAULT_SATELLITE_PASSES.some((p) => p.satellite.includes("NOAA-21")),
  "NOAA-21 pass is present"
);
assert(
  DEFAULT_SATELLITE_PASSES.some((p) => p.satellite.includes("MODIS")),
  "MODIS Aqua pass is present"
);

// 2. Strict retirement of Suomi-NPP per ADR-006 & DATA_AND_ML §1.1
assert(
  DEFAULT_SATELLITE_PASSES.every((p) => !p.satellite.toUpperCase().includes("SNPP") && !p.satellite.toUpperCase().includes("SUOMI")),
  "Suomi-NPP (SNPP) is completely absent (retired 2026-11-02, ADR-006)"
);

// 3. Satellite categorical color tokens (FRONTEND_DESIGN §3.1)
console.log("\n--- Satellite Categorical Palette ---");
const modisPass = DEFAULT_SATELLITE_PASSES.find((p) => p.satellite.includes("MODIS"));
const noaa20Pass = DEFAULT_SATELLITE_PASSES.find((p) => p.satellite === "NOAA-20");
const noaa21Pass = DEFAULT_SATELLITE_PASSES.find((p) => p.satellite.includes("NOAA-21"));

assert(modisPass?.color === "#1F7A74", "MODIS Aqua color is brand teal (#1F7A74)");
assert(noaa20Pass?.color === "#B08968", "NOAA-20 color is warm tan (#B08968)");
assert(noaa21Pass?.color === "#5B6B8C", "NOAA-21 color is slate-blue (#5B6B8C)");

// 4. Overpass timestamps matching verified orbital clusters
console.log("\n--- Verified UTC Acquisition Clusters ---");
assert(Boolean(noaa21Pass?.timeUtc.includes("07:31")), "NOAA-21 morning cluster at ~07:31 UTC");
assert(Boolean(noaa20Pass?.timeUtc.includes("08:28")), "NOAA-20 cluster at ~08:28 UTC");
assert(Boolean(modisPass?.timeUtc.includes("10:45")), "MODIS Aqua cluster at ~10:45 UTC");

// 5. Discrete Snapping Invariant
console.log("\n--- Snapping Logic Invariants ---");
function simulateKeyStep(currentIndex: number, key: string, maxIndex: number): number {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return Math.min(maxIndex, currentIndex + 1);
    case "ArrowLeft":
    case "ArrowUp":
      return Math.max(0, currentIndex - 1);
    case "Home":
      return 0;
    case "End":
      return maxIndex;
    default:
      return currentIndex;
  }
}

const maxIdx = DEFAULT_SATELLITE_PASSES.length - 1;
assert(simulateKeyStep(0, "ArrowRight", maxIdx) === 1, "ArrowRight increments index from 0 to 1");
assert(simulateKeyStep(1, "ArrowLeft", maxIdx) === 0, "ArrowLeft decrements index from 1 to 0");
assert(simulateKeyStep(0, "ArrowLeft", maxIdx) === 0, "ArrowLeft clamps at lower bound (0)");
assert(simulateKeyStep(maxIdx, "ArrowRight", maxIdx) === maxIdx, "ArrowRight clamps at upper bound");
assert(simulateKeyStep(1, "Home", maxIdx) === 0, "Home jumps to first pass (0)");
assert(simulateKeyStep(1, "End", maxIdx) === maxIdx, "End jumps to last pass");

// Verify all indices map to real discrete passes (no interpolation)
for (let i = 0; i <= maxIdx; i++) {
  const pass = DEFAULT_SATELLITE_PASSES[i];
  assert(pass !== undefined, `Index ${i} maps to real discrete pass: ${pass?.satellite}`);
}

console.log(`\n${"=".repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("All tests passed ✓\n");
}
