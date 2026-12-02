// Integration Tests for District-Scoped Incident Workflow (Task P2.5)
// Verifies: server-side district scoping (SPEC FR-7, SEC-1),
// cross-district access denial (403 Forbidden), status transitions, and audit logs.
// Run: npx tsx tests/incident-workflow.test.ts

import {
  validateDistrictAccess,
  validateWorkflowTransition,
  DEMO_USERS,
  UserSession,
  getLocalDistrictAuthority,
  isCentralAdmin,
  isReadOnlyUser,
  isDistrictScopedOfficer,
  canViewAllDistricts,
  resolveActorRoleLabel,
} from "../lib/auth";
import { DEMO_INCIDENT_BLUEPRINTS, generateNextDistrictIncidentId } from "../lib/demo-baseline";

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

console.log("\n=== Server-Side District Scoping Unit Tests (SPEC FR-7, SEC-1) ===");

const ludhianaOfficer = DEMO_USERS["ludhiana-officer"];
const sangrurOfficer = DEMO_USERS["sangrur-officer"];
const regionalAdmin = DEMO_USERS["regional-admin"];

// 1. Officer District Ownership
assert(
  validateDistrictAccess(ludhianaOfficer, "dist-ludhiana") === true,
  "Ludhiana Officer has access to Ludhiana district resources"
);

assert(
  validateDistrictAccess(ludhianaOfficer, "dist-sangrur") === false,
  "Ludhiana Officer is FORBIDDEN from accessing Sangrur district (FR-7)"
);

assert(
  validateDistrictAccess(sangrurOfficer, "dist-sangrur") === true,
  "Sangrur Officer has access to Sangrur district resources"
);

assert(
  validateDistrictAccess(sangrurOfficer, "dist-ludhiana") === false,
  "Sangrur Officer is FORBIDDEN from accessing Ludhiana district (FR-7)"
);

assert(
  validateDistrictAccess(ludhianaOfficer, "dist-amritsar") === false,
  "Ludhiana Officer is FORBIDDEN from accessing Amritsar district (FR-7)"
);

// 2. Admin Broad Oversight
assert(
  validateDistrictAccess(regionalAdmin, "dist-ludhiana") === true,
  "Regional Admin has access to Ludhiana district"
);

assert(
  validateDistrictAccess(regionalAdmin, "dist-sangrur") === true,
  "Regional Admin has access to Sangrur district"
);

assert(
  validateDistrictAccess(regionalAdmin, "dist-bathinda") === true,
  "Regional Admin has access to Bathinda district"
);

assert(
  validateDistrictAccess(null, "dist-ludhiana") === false,
  "Unauthenticated session is strictly denied access"
);

// 3. API Logic Simulation: Cross-District Action Protection
console.log("\n--- API Route Handler District Protection Simulation ---");

interface MockRequest {
  session: UserSession;
  targetDistrictId: string;
  action: "create" | "update" | "read";
}

function handleMockIncidentRequest(req: MockRequest): { status: number; message: string } {
  if (!validateDistrictAccess(req.session, req.targetDistrictId)) {
    return {
      status: 403,
      message: `FORBIDDEN: ${req.session.name} cannot ${req.action} incident in foreign district ${req.targetDistrictId}`,
    };
  }

  return {
    status: req.action === "create" ? 201 : 200,
    message: "SUCCESS",
  };
}

// Test officer attempting cross-district creation
const crossDistrictCreate = handleMockIncidentRequest({
  session: ludhianaOfficer,
  targetDistrictId: "dist-sangrur",
  action: "create",
});
assert(
  crossDistrictCreate.status === 403,
  "Cross-district creation returns HTTP 403 Forbidden"
);

// Test officer creating in own district
const validDistrictCreate = handleMockIncidentRequest({
  session: ludhianaOfficer,
  targetDistrictId: "dist-ludhiana",
  action: "create",
});
assert(
  validDistrictCreate.status === 201,
  "In-district creation returns HTTP 201 Created"
);

// Test officer attempting cross-district status update
const crossDistrictUpdate = handleMockIncidentRequest({
  session: sangrurOfficer,
  targetDistrictId: "dist-ludhiana",
  action: "update",
});
assert(
  crossDistrictUpdate.status === 403,
  "Cross-district status update returns HTTP 403 Forbidden"
);

// Test admin allowed to act across districts
const adminCrossDistrict = handleMockIncidentRequest({
  session: regionalAdmin,
  targetDistrictId: "dist-sangrur",
  action: "update",
});
assert(
  adminCrossDistrict.status === 200,
  "Admin cross-district update succeeds with HTTP 200"
);

// 4. Incident Status Lifecycle Validation
console.log("\n--- Incident Status Lifecycle (SPEC FR-7, FR-8) ---");

const LIFECYCLE_STATUSES = ["Pending", "Under Review", "Resolved"];

function isValidStatusTransition(from: string, to: string): boolean {
  if (!LIFECYCLE_STATUSES.includes(to)) return false;
  if (from === "Pending" && to === "Under Review") return true;
  if (from === "Under Review" && to === "Resolved") return true;
  if (from === "Under Review" && to === "Pending") return true; // Re-open
  if (from === "Resolved" && to === "Under Review") return true; // Disputed
  return false;
}

assert(isValidStatusTransition("Pending", "Under Review") === true, "Pending -> Under Review is valid");
assert(isValidStatusTransition("Under Review", "Resolved") === true, "Under Review -> Resolved is valid");
assert(isValidStatusTransition("Pending", "Resolved") === false, "Direct Pending -> Resolved without review is invalid");
assert(isValidStatusTransition("Under Review", "FakeStatus") === false, "Unknown status is rejected");

// 5. Automatic Local District Authority Routing (No Cross-District Manual Assignments)
console.log("\n--- Automatic Local Authority Routing (SPEC FR-7) ---");

const sangrurAuth = getLocalDistrictAuthority("Sangrur", "Punjab");
assert(sangrurAuth.name === "Gurpreet Kaur", "Sangrur auto-routes to Gurpreet Kaur");
assert(sangrurAuth.districtName === "Sangrur", "Sangrur authority district matches");

const ludhianaAuth = getLocalDistrictAuthority("Ludhiana", "Punjab");
assert(ludhianaAuth.name === "Harpreet Singh", "Ludhiana auto-routes to Harpreet Singh");

const karnalAuth = getLocalDistrictAuthority("Karnal", "Haryana");
assert(karnalAuth.name === "Anil Kumar", "Karnal auto-routes to Anil Kumar");

const bathindaAuth = getLocalDistrictAuthority("Bathinda", "Punjab");
assert(bathindaAuth.name === "Manpreet Singh", "Bathinda auto-routes to Manpreet Singh");

const bulandshahrAuth = getLocalDistrictAuthority("Bulandshahr", "Uttar Pradesh");
assert(bulandshahrAuth.name === "Priya Verma", "Bulandshahr auto-routes to Priya Verma");

const bhagalpurAuth = getLocalDistrictAuthority("Bhagalpur", "Bihar");
assert(
  bhagalpurAuth.name === "Bhagalpur District Agricultural Taskforce",
  "Bhagalpur auto-routes to local taskforce"
);
assert(bhagalpurAuth.state === "Bihar", "Bhagalpur authority state is Bihar");

const centralAdmin = DEMO_USERS["central-admin"];
assert(isCentralAdmin(centralAdmin) === true, "Dr. Rajesh Sharma is Central Admin");
assert(
  validateDistrictAccess(centralAdmin, "dist-sangrur") === true,
  "Central Admin has access to Sangrur"
);
assert(
  validateDistrictAccess(centralAdmin, "dist-bhagalpur") === true,
  "Central Admin has access to Bhagalpur"
);

// 6. Enforced RBAC Workflow Transitions & Persona Distinctions
console.log("\n--- RBAC Status Transitions & Persona Isolation Tests ---");

const observer = DEMO_USERS["observer"];
const unassigned = DEMO_USERS["unassigned-officer"];

assert(
  DEMO_USERS["central-admin"].name !== DEMO_USERS["regional-admin"].name,
  "Central Admin and Regional Admin have distinct names"
);
assert(
  observer.name !== unassigned.name,
  "Public Observer and Unassigned Officer have distinct names"
);
assert(isReadOnlyUser(observer) === true, "Observer is classified read-only");
assert(isReadOnlyUser(unassigned) === true, "Unassigned Officer is classified read-only");
assert(canViewAllDistricts(unassigned) === true, "Unassigned Officer retains national read-only visibility");
assert(isDistrictScopedOfficer(sangrurOfficer) === true, "Sangrur Officer is district-scoped");

assert(
  validateWorkflowTransition("Pending", "Under Review", sangrurOfficer).allowed === true,
  "District Officer can move Pending -> Under Review"
);
assert(
  validateWorkflowTransition("Under Review", "Resolved", sangrurOfficer).allowed === true,
  "District Officer can move Under Review -> Resolved"
);
assert(
  validateWorkflowTransition("Pending", "Resolved", centralAdmin).allowed === false,
  "Direct Pending -> Resolved is strictly blocked even for Central Admin"
);
assert(
  validateWorkflowTransition("Resolved", "Under Review", sangrurOfficer).status === 403,
  "District Officer cannot reopen Resolved incident for re-audit (HTTP 403)"
);
assert(
  validateWorkflowTransition("Resolved", "Under Review", centralAdmin).allowed === true,
  "Central Admin can reopen Resolved incident for audit (Resolved -> Under Review)"
);
assert(
  validateWorkflowTransition("Pending", "Under Review", unassigned).status === 403,
  "Unassigned Officer cannot transition incidents (HTTP 403)"
);
assert(
  resolveActorRoleLabel("Dr. Meera Nair") === "Regional Admin",
  "Actor role resolver maps Dr. Meera Nair to Regional Admin"
);

// 7. Seeded Demo Dataset Invariants across All Evaluation Districts
console.log("\n--- Populated Evaluation Demo Dataset Checks ---");
assert(
  DEMO_INCIDENT_BLUEPRINTS.length >= 15,
  `Populated demo blueprint covers >= 15 incidents (actual: ${DEMO_INCIDENT_BLUEPRINTS.length})`
);
for (const bp of DEMO_INCIDENT_BLUEPRINTS) {
  assert(bp.logs.length >= 1, `Incident ${bp.id} has non-empty status history (${bp.logs.length})`);
}
for (const distId of ["dist-sangrur", "dist-ludhiana", "dist-karnal", "dist-bathinda", "dist-bulandshahr"]) {
  const count = DEMO_INCIDENT_BLUEPRINTS.filter((b) => b.districtId === distId).length;
  assert(count >= 2, `Demo district ${distId} has >= 2 populated multi-stage cases (actual: ${count})`);
}

// 8. Standardized District Incident ID Generation
assert(
  generateNextDistrictIncidentId("dist-karnal", ["inc-karnal-01", "inc-karnal-02", "inc-karnal-03"]) === "inc-karnal-04",
  "Standardized incident ID increments sequential district counter (inc-karnal-04)"
);
assert(
  generateNextDistrictIncidentId("Hubli-Dharwad", []) === "inc-hubli-dharwad-01",
  "Standardized incident ID normalizes district names for new districts (inc-hubli-dharwad-01)"
);

console.log(`\n${"=".repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("All tests passed ✓\n");
}

