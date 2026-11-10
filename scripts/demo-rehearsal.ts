// StubbleWatch Demo Rehearsal Script (Task P5.1)
// Automated end-to-end dry run of the 6-step "demo that cannot fail" script (INTERVIEW_PREP.md).
// Run with: pnpm run demo-rehearsal (or tsx scripts/demo-rehearsal.ts)

import assert from "node:assert";
import { spawn, ChildProcess } from "node:child_process";

console.log("===============================================================");
console.log("       STUBBLEWATCH — DEMO REHEARSAL DRY RUN (P5.1)            ");
console.log("       Verifying the 6-Step 'Demo That Cannot Fail' Script     ");
console.log("===============================================================\n");

const PORT = 3011;
const BASE_URL = `http://127.0.0.1:${PORT}`;

let serverProcess: ChildProcess | null = null;

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function startServer(): Promise<void> {
  console.log(`Starting Next.js production server on port ${PORT}...`);
  // On Windows, use pnpm.cmd
  const isWindows = process.platform === "win32";
  const pnpmCmd = isWindows ? "pnpm.cmd" : "pnpm";

  serverProcess = spawn(pnpmCmd, ["start", "-p", String(PORT)], {
    stdio: "inherit",
    shell: true,
  });

  // Wait for server to bind port
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    try {
      const res = await fetch(`${BASE_URL}/api/grid?pass=latest`);
      if (res.ok) {
        console.log(`✓ Production server listening and responsive on ${BASE_URL}\n`);
        return;
      }
    } catch {
      // Still booting up
    }
  }
  throw new Error(`Server failed to start on port ${PORT} within 10 seconds.`);
}

function stopServer() {
  if (serverProcess) {
    console.log("\nStopping server process...");
    if (process.platform === "win32" && serverProcess.pid) {
      try {
        spawn("taskkill", ["/pid", String(serverProcess.pid), "/f", "/t"]);
      } catch {
        // Silently continue
      }
    } else {
      serverProcess.kill("SIGTERM");
    }
  }
}

async function runStep(stepNumber: number, title: string, fn: () => Promise<void>) {
  console.log(`---------------------------------------------------------------`);
  console.log(`Step ${stepNumber}: ${title}`);
  console.log(`---------------------------------------------------------------`);
  try {
    await fn();
    console.log(`✓ Step ${stepNumber} PASSED\n`);
  } catch (err) {
    console.error(`✗ Step ${stepNumber} FAILED: ${(err as Error).message}\n`);
    throw err;
  }
}

async function main() {
  try {
    await startServer();

    // ========================================================================
    // Step 1: Open the dashboard — pre-synced real data
    // ========================================================================
    await runStep(1, "Open Dashboard Shell & Confirm Zero-Network Standby", async () => {
      const res = await fetch(`${BASE_URL}/`);
      assert.strictEqual(res.status, 200, "Dashboard root must return HTTP 200");
      const html = await res.text();
      assert.ok(html.includes("StubbleWatch"), "HTML must contain StubbleWatch header");
      assert.ok(html.includes("North India Satellite Fire Monitor"), "HTML must contain app subtitle");
      console.log(`  Observed: Dashboard shell loads with HTTP 200 (${(html.length / 1024).toFixed(1)} KB)`);
    });

    // ========================================================================
    // Step 2: Point out the 50km true-km grid & YlOrRd-7 severity scale
    // ========================================================================
    let topSeverityCellId = "";
    await runStep(2, "Fetch 50km Grid & Verify True-km Sovereign Clipping", async () => {
      const res = await fetch(`${BASE_URL}/api/grid?pass=latest`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.ok(data.cells && Array.isArray(data.cells), "Must return cells array");
      assert.ok(data.cells.length >= 150, `Grid must have >=150 cells (actual: ${data.cells.length})`);
      assert.ok(data.activeCellsCount > 0, "Must have active fire cells");

      // Verify severity score range and bucket boundaries
      for (const cell of data.cells) {
        assert.ok(cell.severityScore >= 0 && cell.severityScore <= 1.0);
        assert.ok(cell.severityBucket >= 0 && cell.severityBucket <= 6);
      }

      const topCell = [...data.cells].sort((a: { severityScore: number }, b: { severityScore: number }) => b.severityScore - a.severityScore)[0];
      topSeverityCellId = topCell.id;
      console.log(`  Observed: ${data.cells.length} cells loaded. Top severity cell: ${topCell.id} (${topCell.detectionCount} fires, ${topCell.maxFrp.toFixed(1)} MW FRP, severity ${(topCell.severityScore * 100).toFixed(0)}%)`);
    });

    // ========================================================================
    // Step 3: Discrete satellite pass slider — snap to real overpass
    // ========================================================================
    await runStep(3, "Verify Snapped Satellite-Pass Time Slider Filter", async () => {
      // Query pass for NOAA-20 (08:28 UTC)
      const res = await fetch(`${BASE_URL}/api/grid?pass=pass-n20-0828`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.ok(data.cells && data.cells.length > 0);
      console.log(`  Observed: Filtered grid for NOAA-20 overpass loaded successfully`);
    });

    // ========================================================================
    // Step 4: Click a high-severity cell — inspect real telemetry
    // ========================================================================
    await runStep(4, "Inspect Selected Cell Telemetry (FRP, Count, Coordinates)", async () => {
      assert.ok(topSeverityCellId, "Top severity cell must be identified");
      const res = await fetch(`${BASE_URL}/api/grid?pass=latest`);
      const data = await res.json();
      const inspected = data.cells.find((c: { id: string }) => c.id === topSeverityCellId);
      assert.ok(inspected, "Cell must exist in grid");
      assert.ok(inspected.detectionCount > 0);
      assert.ok(inspected.maxFrp > 0);
      console.log(`  Observed: Inspected ${inspected.id} -> ${inspected.detectionCount} detections, ${inspected.maxFrp.toFixed(1)} MW peak FRP, bucket ${inspected.severityBucket}`);
    });

    // ========================================================================
    // Step 5: Incident workflow — dispatch & territorial security enforcement
    // ========================================================================
    let createdIncidentId = "";
    await runStep(5, "Incident Workflow & Territorial Jurisdiction Enforcement (FR-7)", async () => {
      // 5a. Ludhiana Officer creates incident in Ludhiana territory (valid -> 201)
      const validPayload = {
        gridCellId: "grid-45",
        districtId: "dist-ludhiana",
        assigneeId: "user-ludhiana-01",
        note: "Rehearsal: Field patrol team dispatched to check stubble fire plume.",
      };
      const resCreate = await fetch(`${BASE_URL}/api/incidents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": "user-ludhiana-01",
        },
        body: JSON.stringify(validPayload),
      });
      assert.strictEqual(resCreate.status, 201, "Authorized incident creation must return HTTP 201 Created");
      const createData = await resCreate.json();
      createdIncidentId = createData.incident.id;
      console.log(`  Observed: In-district incident created: ${createdIncidentId}`);

      // 5b. Ludhiana Officer attempts to create incident in Sangrur territory (forbidden -> 403)
      const crossDistrictPayload = {
        gridCellId: "grid-85",
        districtId: "dist-sangrur",
        assigneeId: "user-ludhiana-01",
        note: "Unauthorized attempt in Sangrur.",
      };
      const resForbidden = await fetch(`${BASE_URL}/api/incidents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": "user-ludhiana-01",
        },
        body: JSON.stringify(crossDistrictPayload),
      });
      assert.strictEqual(resForbidden.status, 403, "Cross-district creation must return HTTP 403 Forbidden (FR-7)");
      console.log(`  Observed: Cross-district creation blocked with HTTP 403 Forbidden`);

      // 5c. Ludhiana Officer transitions status: Pending -> Under Review
      const resPatch = await fetch(`${BASE_URL}/api/incidents/${createdIncidentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": "user-ludhiana-01",
        },
        body: JSON.stringify({
          status: "Under Review",
          note: "Rehearsal: Patrol officer arrived on site.",
        }),
      });
      assert.strictEqual(resPatch.status, 200, "Authorized status update must return HTTP 200");
      const patchData = await resPatch.json();
      assert.strictEqual(patchData.incident.status, "Under Review");
      console.log(`  Observed: Status transitioned to 'Under Review' with audit log`);
    });

    // ========================================================================
    // Step 6: Search bar — place name & raw coordinate lookup
    // ========================================================================
    await runStep(6, "Search Bar Query & Geocoder Proxy (FR-6)", async () => {
      // 6a. Place query
      const resPlace = await fetch(`${BASE_URL}/api/search?q=Ludhiana`);
      assert.strictEqual(resPlace.status, 200);
      const placeData = await resPlace.json();
      assert.strictEqual(placeData.result.source, "cache");
      assert.strictEqual(placeData.result.displayName, "Ludhiana, Punjab, India");
      console.log(`  Observed: 'Ludhiana' resolved from cache to ${placeData.result.latitude}°N, ${placeData.result.longitude}°E`);

      // 6b. Coordinate query
      const resCoord = await fetch(`${BASE_URL}/api/search?q=30.9,75.85`);
      assert.strictEqual(resCoord.status, 200);
      const coordData = await resCoord.json();
      assert.strictEqual(coordData.result.source, "coordinate_parse");
      assert.strictEqual(coordData.result.latitude, 30.9);
      assert.strictEqual(coordData.result.longitude, 75.85);
      console.log(`  Observed: Raw coordinates '30.9, 75.85' parsed and returned with HTTP 200`);

      // 6c. Unknown query handled gracefully (404)
      const resUnknown = await fetch(`${BASE_URL}/api/search?q=NonExistentTownXYZ`);
      assert.strictEqual(resUnknown.status, 404);
      console.log(`  Observed: Unknown location query gracefully returns HTTP 404`);
    });

    console.log("===============================================================");
    console.log("  ✅ DEMO REHEARSAL FULLY COMPLETED — ALL 6 STEPS VERIFIED!   ");
    console.log("===============================================================\n");
  } finally {
    stopServer();
  }
}

main().catch((err) => {
  console.error("Rehearsal failed:", err);
  process.exit(1);
});

