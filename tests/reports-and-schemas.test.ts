// Automated Unit & Integration Tests for Unified Reporting Reconciliation, Zod Schemas, Redux Slice & i18n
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
import incidentsReducer, {
  setIncidents,
  upsertIncidentLocal,
  selectIncidentCountsByStatus,
  makeSelectIncidentsForDistrict,
  type ReduxIncidentItem,
} from "../lib/incidents-slice";
import { getMessages } from "../lib/i18n";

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

console.log("\n=== Redux Toolkit Slice & Selector Tests ===");

test("incidentsSlice & selectors compute accurate workflow counts per district", () => {
  const initial = incidentsReducer(undefined, { type: "init" });
  const items: ReduxIncidentItem[] = [
    {
      id: "i-1",
      gridCellId: "g-1",
      detectionId: null,
      assigneeId: "u-1",
      districtId: "dist-sangrur",
      status: "Pending",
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
  const populated = incidentsReducer(initial, setIncidents({ items, source: "test" }));
  const updated = incidentsReducer(
    populated,
    upsertIncidentLocal({ ...items[0], status: "Under Review" })
  );

  const counts = selectIncidentCountsByStatus({ incidents: updated });
  assert.strictEqual(counts.total, 2);
  assert.strictEqual(counts.underReview, 1);
  assert.strictEqual(counts.resolved, 1);

  const selectSangrur = makeSelectIncidentsForDistrict("dist-sangrur");
  assert.strictEqual(selectSangrur({ incidents: updated }).length, 1);
});

console.log("\n=== Internationalization Dictionary Tests ===");

test("i18n returns localized strings for English, Hindi, and Punjabi", () => {
  assert.strictEqual(getMessages("en").navReports, "Reports");
  assert.ok(getMessages("hi").navReports.length > 0);
  assert.ok(getMessages("pa").navReports.length > 0);
});

console.log(`\n${"=".repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed > 0) process.exit(1);
