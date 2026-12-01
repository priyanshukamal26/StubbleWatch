// Demo-Day Environment & Preflight Check (Task P4.1)
// Verifies environment variables, assets, personas, search targets, and fallback readiness.
// Run with: npm run demo-check (or npx tsx scripts/demo-check.ts)

import fs from "fs";
import path from "path";
import assert from "node:assert";

// Load .env cleanly if executed directly via bare tsx
const dotEnvPath = path.join(process.cwd(), ".env");
if (fs.existsSync(dotEnvPath) && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(dotEnvPath);
  } catch {
    // Ignore if already loaded
  }
}
import { DEMO_USERS, validateDistrictAccess } from "../lib/auth";
import { geocodeQuery, parseCoordinates } from "../lib/geocode";
import { FIRMS_SOURCES_LIST } from "../lib/firms";
import {
  getFallbackSnapshotDetections,
  getFallbackSnapshotMetadata,
} from "../lib/fallback-snapshot";
import { FALLBACK_BBOX_GEOJSON } from "../lib/fallback-boundary";
import { calculateSeverityScore } from "../lib/severity";

console.log("===============================================================");
console.log("      STUBBLEWATCH — DEMO-DAY ENVIRONMENT PREFLIGHT CHECK      ");
console.log("===============================================================\n");

let passed = 0;
let warnings = 0;
let failed = 0;

async function check(label: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  [PASS] ${label}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${label}`);
    console.error(`         ${(err as Error).message}`);
    failed++;
  }
}

function warn(label: string, message: string) {
  console.warn(`  [WARN] ${label}`);
  console.warn(`         ${message}`);
  warnings++;
}

async function runPreflight() {
  // 1. Asset & Boundary Checks
  console.log("1. Cartographic Asset Integrity Check:");
  await check("Official Survey of India boundary GeoJSON exists", () => {
    const boundaryPath = path.join(process.cwd(), "public", "data", "india-boundary.geojson");
    assert.ok(fs.existsSync(boundaryPath), "public/data/india-boundary.geojson must exist");
    const stats = fs.statSync(boundaryPath);
    assert.ok(stats.size > 100_000, "Boundary file must be populated (>100KB)");
    assert.ok(stats.size < 600_000, `Boundary file must be optimized under 600KB (actual: ${(stats.size / 1024).toFixed(1)}KB)`);
  });

  await check("Fallback ROI bounding box is valid GeoJSON", () => {
    assert.strictEqual(FALLBACK_BBOX_GEOJSON.type, "FeatureCollection");
    const feature = FALLBACK_BBOX_GEOJSON.features[0];
    assert.strictEqual(feature.geometry.type, "Polygon");
    assert.strictEqual(feature.geometry.coordinates[0].length, 5);
  });

  // 2. Environment Variables & Documentation Check
  console.log("\n2. Environment Variables & Security Configuration:");
  await check(".env.example documents all required variables", () => {
    const envExamplePath = path.join(process.cwd(), ".env.example");
    assert.ok(fs.existsSync(envExamplePath), ".env.example must exist");
    const content = fs.readFileSync(envExamplePath, "utf8");
    assert.ok(content.includes("DATABASE_URL"), "Missing DATABASE_URL in .env.example");
    assert.ok(content.includes("FIRMS_MAP_KEY"), "Missing FIRMS_MAP_KEY in .env.example");
    assert.ok(content.includes("NEXTAUTH_SECRET"), "Missing NEXTAUTH_SECRET in .env.example");
    assert.ok(content.includes("CRON_SECRET"), "Missing CRON_SECRET in .env.example");
  });

  const hasDbUrl = Boolean(process.env.DATABASE_URL);
  if (hasDbUrl && !process.env.DATABASE_URL?.includes("sample")) {
    await check("DATABASE_URL is set in environment", () => {
      assert.ok(process.env.DATABASE_URL?.startsWith("postgres"), "DATABASE_URL must be postgres connection string");
    });
  } else {
    warn(
      "Live PostgreSQL URL",
      "DATABASE_URL not set to live connection; in-memory fallback is active and ready for evaluation."
    );
  }

  // 3. Evaluation Personas & District Access Scoping Check
  console.log("\n3. Evaluation Personas & District Access Scoping:");
  await check("All 4 evaluation personas exist (Ludhiana, Sangrur, Admin, Unassigned)", () => {
    assert.ok(DEMO_USERS["ludhiana-officer"], "Missing ludhiana-officer");
    assert.ok(DEMO_USERS["sangrur-officer"], "Missing sangrur-officer");
    assert.ok(DEMO_USERS["regional-admin"], "Missing regional-admin");
    assert.ok(DEMO_USERS["unassigned-officer"], "Missing unassigned-officer");
  });

  await check("Cross-district actions strictly return false (403)", () => {
    const ludhiana = DEMO_USERS["ludhiana-officer"];
    const sangrur = DEMO_USERS["sangrur-officer"];
    const unassigned = DEMO_USERS["unassigned-officer"];

    assert.strictEqual(validateDistrictAccess(ludhiana, "dist-sangrur"), false);
    assert.strictEqual(validateDistrictAccess(sangrur, "dist-ludhiana"), false);
    assert.strictEqual(validateDistrictAccess(unassigned, "dist-ludhiana"), false);
  });

  await check("Regional Admin retains access across all districts", () => {
    const admin = DEMO_USERS["regional-admin"];
    assert.strictEqual(validateDistrictAccess(admin, "dist-ludhiana"), true);
    assert.strictEqual(validateDistrictAccess(admin, "dist-sangrur"), true);
  });

  // 4. Sample Search Targets Check (FRONTEND_DESIGN §13)
  console.log("\n4. Sample Search Queries Check (FRONTEND_DESIGN §13):");
  const SAMPLE_QUERIES = ["Ludhiana", "Sangrur", "Bathinda", "Amritsar", "Delhi", "Chandigarh"];

  for (const query of SAMPLE_QUERIES) {
    await check(`Search target '${query}' resolves from instant demo cache`, async () => {
      const res = await geocodeQuery(query);
      assert.ok(res, `Query '${query}' must resolve`);
      assert.strictEqual(res.source, "cache");
      assert.ok(res.latitude > 26 && res.latitude < 34);
      assert.ok(res.longitude > 72 && res.longitude < 82);
    });
  }

  await check("Raw coordinate input '30.9, 75.85' parses correctly", () => {
    const parsed = parseCoordinates("30.9, 75.85");
    assert.ok(parsed);
    assert.strictEqual(parsed.latitude, 30.9);
    assert.strictEqual(parsed.longitude, 75.85);
  });

  // 5. Unified Multi-Constellation & Live-API Fallback Snapshot Check
  console.log("\n5. Unified Constellation & Fallback Snapshot Check:");
  await check("FIRMS unified sources include NOAA-20, NOAA-21, MODIS without SNPP", () => {
    assert.ok(FIRMS_SOURCES_LIST.includes("VIIRS_NOAA20_NRT"), "Must include VIIRS_NOAA20_NRT");
    assert.ok(FIRMS_SOURCES_LIST.includes("VIIRS_NOAA21_NRT"), "Must include VIIRS_NOAA21_NRT");
    assert.ok(FIRMS_SOURCES_LIST.includes("MODIS_NRT"), "Must include MODIS_NRT");
    assert.ok(
      !FIRMS_SOURCES_LIST.some((s) => s.includes("SNPP") || s.toLowerCase().includes("suomi")),
      "Suomi-NPP must NOT be present (retired)"
    );
  });

  await check("Committed fallback snapshot holds full unified live dataset", () => {
    const meta = getFallbackSnapshotMetadata();
    const detections = getFallbackSnapshotDetections();
    assert.ok(detections.length >= 5000, `Expected >=5000 fallback detections (actual: ${detections.length})`);
    assert.ok(meta.activeCellsCount >= 300, `Expected >=300 active sectors (actual: ${meta.activeCellsCount})`);
    assert.ok((meta.satellitesSummary["NOAA-20"] || 0) > 0, "Fallback must include NOAA-20");
    assert.ok((meta.satellitesSummary["NOAA-21"] || 0) > 0, "Fallback must include NOAA-21");
    assert.ok(
      (meta.satellitesSummary["AQUA"] || 0) + (meta.satellitesSummary["TERRA"] || 0) > 0,
      "Fallback must include MODIS Aqua/Terra"
    );
  });

  // 6. Severity Scoring Calibration Check
  console.log("\n6. Severity Scoring Calibration Check:");
  await check("Zero fires produce severity 0; extreme fires produce normalized score 1.0", () => {
    assert.strictEqual(calculateSeverityScore(0, 0, 0), 0);
    const extremeScore = calculateSeverityScore(80, 100, 35);
    assert.ok(extremeScore >= 0.9, "Extreme fire must produce high severity score");
    assert.ok(extremeScore <= 1.0, "Score must be clamped to 1.0");
  });

  // Summary
  console.log("\n===============================================================");
  console.log(`Preflight Check Results: ${passed} passed, ${warnings} warnings, ${failed} failed`);
  console.log("===============================================================");

  if (failed > 0) {
    console.error("\n❌ Environment check failed! Fix the issues above before presenting.");
    process.exit(1);
  } else {
    console.log("\n✅ ALL PREFLIGHT CHECKS PASSED — READY FOR LIVE DEMO & INTERVIEW!\n");
  }
}

runPreflight();
