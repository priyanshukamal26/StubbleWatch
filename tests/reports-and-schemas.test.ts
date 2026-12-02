// Automated Unit & Integration Tests for Unified Reporting Reconciliation, Zod Schemas & Incident Helpers
// Run: npx tsx tests/reports-and-schemas.test.ts

import assert from "node:assert";
import { computeReconciledReports } from "../lib/reports-math";
import { CANONICAL_DEMO_DETECTIONS, normalizeDistrictId } from "../lib/demo-baseline";
import { generateIndiaGrid, binDetectionsIntoCells } from "../lib/grid";
import { scoreCells } from "../lib/severity";
import { getLocationDetails } from "../lib/gazetteer";
import {
  LoginSchema,
  IncidentCreateSchema,
  IncidentStatusUpdateSchema,
  EvidenceFileSchema,
  extractFieldErrors,
} from "../lib/schemas";
import {
  buildSectorHistoryFeed,
  computeIncidentStatusCounts,
  filterIncidentsByDistrict,
  filterSectorIncidents,
  type IncidentItem,
} from "../lib/incident-types";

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

console.log("\n=== District vs Central Command Report Reconciliation Tests ===");

const grid = generateIndiaGrid();
const binned = binDetectionsIntoCells(grid, CANONICAL_DEMO_DETECTIONS);
const scored = scoreCells(binned).map((c) => {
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

const sampleIncidents = [
  {
    id: "inc-1",
    gridCellId: scored.find((c) => c.district === "Sangrur")?.id || "grid-1",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
    state: "Punjab",
    status: "Under Review",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "inc-2",
    gridCellId: scored.find((c) => c.district === "Ludhiana")?.id || "grid-2",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
    state: "Punjab",
    status: "Pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "inc-3",
    gridCellId: scored.find((c) => c.district === "Bulandshahr")?.id || "grid-3",
    districtId: "dist-bulandshahr",
    districtName: "Bulandshahr",
    state: "Uttar Pradesh",
    status: "Resolved",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const reportBundle = computeReconciledReports(scored, sampleIncidents);

test("Reconciliation checksum flag is strictly true", () => {
  assert.strictEqual(reportBundle.centralSummary.reconciled, true);
});

test("Sum of district detections equals Central Admin totalDetections", () => {
  const sum = reportBundle.districts.reduce((acc, d) => acc + d.totalDetections, 0);
  assert.strictEqual(sum, reportBundle.centralSummary.totalDetections);
  assert.strictEqual(sum, CANONICAL_DEMO_DETECTIONS.length);
});

test("Sum of district incident status counts equals Central Admin totals", () => {
  const pendingSum = reportBundle.districts.reduce((s, d) => s + d.incidentsPending, 0);
  const reviewSum = reportBundle.districts.reduce((s, d) => s + d.incidentsUnderReview, 0);
  const resolvedSum = reportBundle.districts.reduce((s, d) => s + d.incidentsResolved, 0);
  const totalSum = reportBundle.districts.reduce((s, d) => s + d.incidentsTotal, 0);

  assert.strictEqual(pendingSum, reportBundle.centralSummary.incidentsPending);
  assert.strictEqual(reviewSum, reportBundle.centralSummary.incidentsUnderReview);
  assert.strictEqual(resolvedSum, reportBundle.centralSummary.incidentsResolved);
  assert.strictEqual(totalSum, reportBundle.centralSummary.incidentsTotal);
  assert.strictEqual(totalSum, sampleIncidents.length);
});

test("Central Admin peak FRP equals exact max of district maxFrp", () => {
  const maxDistrictFrp = Math.max(...reportBundle.districts.map((d) => d.maxFrp));
  assert.strictEqual(reportBundle.centralSummary.maxFrp, maxDistrictFrp);
});

test("Adding and resolving a district incident updates both District & Central totals identically", () => {
  const mutated = [
    ...sampleIncidents,
    {
      id: "inc-4",
      gridCellId: "grid-91",
      districtId: "dist-sangrur",
      districtName: "Sangrur",
      state: "Punjab",
      status: "Resolved",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
  const updatedBundle = computeReconciledReports(scored, mutated);
  const sangrur = updatedBundle.districts.find((d) => d.districtId === "dist-sangrur")!;
  assert.strictEqual(sangrur.incidentsTotal, 2);
  assert.strictEqual(sangrur.incidentsResolved, 1);
  assert.strictEqual(updatedBundle.centralSummary.incidentsTotal, 4);
  assert.strictEqual(updatedBundle.centralSummary.incidentsResolved, 2);
});

console.log("\n=== Zod Validation Schema Tests ===");

test("LoginSchema rejects invalid email and short password", () => {
  const res = LoginSchema.safeParse({ email: "not-an-email", password: "12" });
  assert.strictEqual(res.success, false);
  if (!res.success) {
    const errs = extractFieldErrors(res.error);
    assert.ok(errs.email);
    assert.ok(errs.password);
  }
});

test("IncidentCreateSchema accepts valid note and rejects too-short notes", () => {
  assert.strictEqual(
    IncidentCreateSchema.safeParse({ gridCellId: "grid-91", note: "ok" }).success,
    false
  );
  assert.strictEqual(
    IncidentCreateSchema.safeParse({
      gridCellId: "grid-91",
      note: "Dispatch inspection unit to village sector.",
    }).success,
    true
  );
});

test("IncidentStatusUpdateSchema accepts valid workflow enum transitions only", () => {
  assert.strictEqual(
    IncidentStatusUpdateSchema.safeParse({ status: "Resolved", note: "Fire put out" }).success,
    true
  );
  assert.strictEqual(
    IncidentStatusUpdateSchema.safeParse({ status: "Closed", note: "Fire put out" }).success,
    false
  );
});

test("EvidenceFileSchema enforces 2 MB attachment cap", () => {
  assert.strictEqual(
    EvidenceFileSchema.safeParse({ name: "photo.jpg", size: 1024 * 500, type: "image/jpeg" }).success,
    true
  );
  assert.strictEqual(
    EvidenceFileSchema.safeParse({ name: "huge.png", size: 5 * 1024 * 1024, type: "image/png" }).success,
    false
  );
});

console.log("\n=== Incident Helpers & District Filter Tests ===");

test("computeIncidentStatusCounts & filterIncidentsByDistrict compute accurate workflow counts", () => {
  const items: IncidentItem[] = [
    {
      id: "i-1",
      gridCellId: "g-1",
      detectionId: null,
      assigneeId: "u-1",
      districtId: "dist-sangrur",
      status: "Under Review",
      note: "Check",
      createdAt: "2026-10-31T08:00:00Z",
      updatedAt: "2026-10-31T08:00:00Z",
    },
    {
      id: "i-2",
      gridCellId: "g-2",
      detectionId: null,
      assigneeId: "u-2",
      districtId: "dist-ludhiana",
      status: "Resolved",
      note: "Resolved",
      createdAt: "2026-10-31T08:00:00Z",
      updatedAt: "2026-10-31T08:00:00Z",
    },
  ];

  const counts = computeIncidentStatusCounts(items);
  assert.strictEqual(counts.total, 2);
  assert.strictEqual(counts.underReview, 1);
  assert.strictEqual(counts.resolved, 1);

  assert.strictEqual(filterIncidentsByDistrict(items, "dist-sangrur").length, 1);
  assert.strictEqual(filterIncidentsByDistrict(items, "all").length, 2);
});

test("5-incident sector filtering and chronological sector history rollup", () => {
  const sectorCases: IncidentItem[] = [1, 2, 3, 4, 5].map((n) => ({
    id: `inc-sec-${n}`,
    gridCellId: "grid-463",
    detectionId: null,
    assigneeId: "user-sangrur-01",
    assigneeName: "Gurpreet Kaur",
    districtId: "dist-sangrur",
    status: n <= 2 ? "Pending" : n === 3 ? "Under Review" : "Resolved",
    note: `Case ${n} directive`,
    createdAt: `2026-11-0${n}T08:00:00Z`,
    updatedAt: `2026-11-0${n}T10:00:00Z`,
    statusLogs: [
      {
        id: `log-${n}-a`,
        fromStatus: "New",
        toStatus: "Pending",
        changedBy: "Gurpreet Kaur",
        note: `Dispatched case ${n}`,
        changedAt: `2026-11-0${n}T08:00:00Z`,
      },
      ...(n >= 3
        ? [
            {
              id: `log-${n}-b`,
              fromStatus: "Pending",
              toStatus: n === 3 ? "Under Review" : "Resolved",
              changedBy: "Dr. Rajesh Sharma",
              note: `Reviewed case ${n}`,
              changedAt: `2026-11-0${n}T12:00:00Z`,
            },
          ]
        : []),
    ],
  }));

  assert.strictEqual(filterSectorIncidents(sectorCases, "All").length, 5);
  assert.strictEqual(filterSectorIncidents(sectorCases, "Open").length, 3);
  assert.strictEqual(filterSectorIncidents(sectorCases, "Resolved").length, 2);

  const feed = buildSectorHistoryFeed(sectorCases);
  assert.strictEqual(feed.length, 8);
  assert.strictEqual(feed[0].incidentId, "inc-sec-5");
  assert.strictEqual(feed[0].id, "inc-sec-5-log-5-b");
});

console.log(`\n${"=".repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed > 0) process.exit(1);
