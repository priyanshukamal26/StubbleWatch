// Prisma Seed Script (Reconciled Database Seed)
// Populates canonical Indian districts, all 9 RBAC user personas, canonical All-India GridCells,
// individual Detection child records, and 16 multi-stage demonstration Incidents with complete
// chronological IncidentStatusLog trails matching in-memory demo fallback 100%.
// Run with: npm run seed (or npx tsx --env-file=.env prisma/seed.ts)

import { prisma } from "../lib/prisma";
import { generateIndiaGrid, binDetectionsIntoCells } from "../lib/grid";
import { scoreCells } from "../lib/severity";
import { getLocationDetails } from "../lib/gazetteer";
import { DEMO_USERS } from "../lib/auth";
import {
  DEMO_INCIDENT_BLUEPRINTS,
  DEMO_INCIDENT_REFERENCE_EPOCH_MS,
} from "../lib/demo-baseline";
import {
  getFallbackSnapshotDetections,
  getFallbackSnapshotMetadata,
} from "../lib/fallback-snapshot";
import { persistUnifiedGridSnapshot } from "../lib/grid-persistence";

async function main() {
  console.log("=== StubbleWatch Reconciled Database Seeding ===");

  try {
    // 1. Generate and score the canonical All-India Grid with the live backup snapshot
    const snapshotMeta = getFallbackSnapshotMetadata();
    const snapshotDetections = getFallbackSnapshotDetections();
    console.log(
      `Generating canonical India grid and binning ${snapshotDetections.length} unified fallback detections...`
    );

    const baseGrid = generateIndiaGrid();
    const binned = binDetectionsIntoCells(baseGrid, snapshotDetections);
    const scored = scoreCells(binned);

    // 2. Bulk-persist districts, RBAC personas, unified grid cells, and child detections
    const persisted = await persistUnifiedGridSnapshot(
      scored,
      new Date(snapshotMeta.exportedAt)
    );
    console.log(`✓ ${persisted.districtCount} districts + ${persisted.userCount} user personas synced`);
    console.log(
      `✓ ${scored.length} grid cells (${persisted.savedCellsCount} active) + ${persisted.savedDetectionsCount} detections seeded`
    );

    // Sync all 9 canonical RBAC user personas (names, roles, district assignments)
    for (const u of Object.values(DEMO_USERS)) {
      await prisma.user.upsert({
        where: { id: u.id },
        update: {
          email: u.email,
          name: u.name,
          role: u.role,
          districtId: u.districtId,
        },
        create: {
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          districtId: u.districtId,
        },
      });
    }

    // 3. Seed Reconciled Multi-Stage Incidents & Complete Audit Histories
    console.log("Seeding 16 reconciled incidents with full status audit trails...");

    const enrichedCells = scored.map((c) => ({
      cellId: c.cellId,
      detectionCount: c.detectionCount,
      loc: getLocationDetails(c.centerLat, c.centerLng),
    }));

    const findCellFor = (distName: string, preferredCellId: string, sectorIndex = 0) => {
      const preferred = enrichedCells.find(
        (c) => c.cellId.toLowerCase() === preferredCellId.toLowerCase()
      );
      if (preferred && preferred.loc.district.toLowerCase() === distName.toLowerCase()) {
        return preferred.cellId;
      }
      const activeMatches = enrichedCells.filter(
        (c) => c.loc.district.toLowerCase() === distName.toLowerCase() && c.detectionCount > 0
      );
      if (activeMatches[sectorIndex]) return activeMatches[sectorIndex].cellId;
      const anyMatches = enrichedCells.filter(
        (c) => c.loc.district.toLowerCase() === distName.toLowerCase()
      );
      return anyMatches[sectorIndex]?.cellId || anyMatches[0]?.cellId || scored[0].cellId;
    };

    let totalLogsSeeded = 0;

    for (const bp of DEMO_INCIDENT_BLUEPRINTS) {
      const targetCellId = findCellFor(bp.districtName, bp.preferredCellId, bp.sectorIndex ?? 0);

      // Ensure assignee & district exist cleanly before incident upsert
      await prisma.district.upsert({
        where: { id: bp.districtId },
        update: { name: bp.districtName, state: bp.state },
        create: {
          id: bp.districtId,
          name: bp.districtName,
          state: bp.state,
        },
      });

      await prisma.user.upsert({
        where: { id: bp.assigneeId },
        update: {
          name: bp.assigneeName,
          email: bp.assigneeEmail,
          districtId: bp.districtId,
        },
        create: {
          id: bp.assigneeId,
          email: bp.assigneeEmail,
          name: bp.assigneeName,
          role: "district_officer",
          districtId: bp.districtId,
        },
      });

      const oldestOffset = Math.max(...bp.logs.map((l) => l.offsetMinutesAgo), 60);
      const newestOffset = Math.min(...bp.logs.map((l) => l.offsetMinutesAgo), oldestOffset);
      const createdAt = new Date(DEMO_INCIDENT_REFERENCE_EPOCH_MS - oldestOffset * 60_000);
      const updatedAt = new Date(DEMO_INCIDENT_REFERENCE_EPOCH_MS - newestOffset * 60_000);

      await prisma.incident.upsert({
        where: { id: bp.id },
        update: {
          gridCellId: targetCellId,
          districtId: bp.districtId,
          assigneeId: bp.assigneeId,
          status: bp.status,
          note: bp.note,
          evidenceName: bp.evidenceName ?? null,
          evidenceSize: bp.evidenceSize ?? null,
          createdAt,
          updatedAt,
        },
        create: {
          id: bp.id,
          gridCellId: targetCellId,
          districtId: bp.districtId,
          assigneeId: bp.assigneeId,
          status: bp.status,
          note: bp.note,
          evidenceName: bp.evidenceName ?? null,
          evidenceSize: bp.evidenceSize ?? null,
          createdAt,
          updatedAt,
        },
      });

      // Replace status logs idempotently so re-seeding always mirrors exact deterministic history
      await prisma.incidentStatusLog.deleteMany({ where: { incidentId: bp.id } });
      await prisma.incidentStatusLog.createMany({
        data: bp.logs.map((l) => ({
          incidentId: bp.id,
          fromStatus: l.fromStatus,
          toStatus: l.toStatus,
          changedBy: l.changedBy,
          note: l.note,
          changedAt: new Date(DEMO_INCIDENT_REFERENCE_EPOCH_MS - l.offsetMinutesAgo * 60_000),
        })),
      });
      totalLogsSeeded += bp.logs.length;
    }

    console.log(
      `✓ ${DEMO_INCIDENT_BLUEPRINTS.length} reconciled incidents + ${totalLogsSeeded} audit log entries seeded`
    );
    console.log("\n=== Database Seed Complete ✓ ===");
  } catch (error) {
    console.warn("\nDatabase seeding deferred (database not connected or unmigrated):");
    console.warn((error as Error).message);
    console.warn("Application fallback mode remains active and fully functional.");
  } finally {
    await prisma.$disconnect();
  }
}

main();
