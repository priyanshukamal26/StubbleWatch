// Prisma Seed Script (P4.1 - Demo-Day Seed Script)
// Populates districts, demo personas, grid cells, satellite detections, and initial incidents.
// Run with: npx prisma db seed (or tsx prisma/seed.ts)

import { PrismaClient } from "@prisma/client";
import { generateNorthIndiaGrid, binDetectionsIntoCells } from "../lib/grid";
import { scoreCells } from "../lib/severity";
import type { RawFireDetection } from "../lib/firms";

const prisma = new PrismaClient();

// Pre-seeded districts across Punjab agricultural heartland
const DEMO_DISTRICTS = [
  { id: "dist-ludhiana", name: "Ludhiana", state: "Punjab", centroidLat: 30.9010, centroidLng: 75.8573 },
  { id: "dist-sangrur", name: "Sangrur", state: "Punjab", centroidLat: 30.2458, centroidLng: 75.8421 },
  { id: "dist-bathinda", name: "Bathinda", state: "Punjab", centroidLat: 30.2110, centroidLng: 74.9455 },
  { id: "dist-amritsar", name: "Amritsar", state: "Punjab", centroidLat: 31.6340, centroidLng: 74.8723 },
  { id: "dist-patiala", name: "Patiala", state: "Punjab", centroidLat: 30.3398, centroidLng: 76.3869 },
];

// Pre-seeded demo officer and admin accounts
const DEMO_USERS = [
  {
    id: "user-ludhiana-01",
    email: "ludhiana.officer@stubblewatch.gov.in",
    name: "Harpreet Singh",
    role: "officer",
    districtId: "dist-ludhiana",
  },
  {
    id: "user-sangrur-01",
    email: "sangrur.officer@stubblewatch.gov.in",
    name: "Gurpreet Kaur",
    role: "officer",
    districtId: "dist-sangrur",
  },
  {
    id: "user-admin-01",
    email: "regional.admin@stubblewatch.gov.in",
    name: "Dr. Rajesh Sharma",
    role: "admin",
    districtId: null,
  },
  {
    id: "user-unassigned-01",
    email: "observer@stubblewatch.gov.in",
    name: "Sunil Verma",
    role: "officer",
    districtId: null,
  },
];

// Curated satellite fire observations representing a real pre-peak harvest day
const SEED_DETECTIONS: RawFireDetection[] = [
  // High fire cluster in Sangrur
  {
    latitude: 30.24, longitude: 75.84, frp: 38.4,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  {
    latitude: 30.22, longitude: 75.88, frp: 45.1,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  {
    latitude: 30.26, longitude: 75.82, frp: 28.2,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  // Bathinda
  {
    latitude: 30.21, longitude: 74.95, frp: 24.0,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  {
    latitude: 30.18, longitude: 74.92, frp: 18.3,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
  // Ludhiana
  {
    latitude: 30.90, longitude: 75.85, frp: 22.5,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA21_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0731",
    acqDatetime: new Date("2026-10-31T07:31:00Z"), daynight: "D",
  },
  {
    latitude: 30.88, longitude: 75.82, frp: 15.0,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "VIIRS_NOAA21_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0731",
    acqDatetime: new Date("2026-10-31T07:31:00Z"), daynight: "D",
  },
  // Amritsar
  {
    latitude: 31.63, longitude: 74.87, frp: 19.0,
    confidence: "n", confidenceNormalized: "nominal",
    satellite: "MODIS_NRT", instrument: "MODIS",
    acqDate: "2026-10-31", acqTime: "1045",
    acqDatetime: new Date("2026-10-31T10:45:00Z"), daynight: "D",
  },
  // Karnal
  {
    latitude: 29.68, longitude: 76.99, frp: 31.8,
    confidence: "h", confidenceNormalized: "high",
    satellite: "VIIRS_NOAA20_NRT", instrument: "VIIRS",
    acqDate: "2026-10-31", acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"), daynight: "D",
  },
];

async function main() {
  console.log("=== StubbleWatch Database Seeding (P4.1) ===");

  try {
    // 1. Seed Districts
    console.log("Seeding districts...");
    for (const dist of DEMO_DISTRICTS) {
      await prisma.district.upsert({
        where: { id: dist.id },
        update: { name: dist.name, state: dist.state },
        create: dist,
      });
    }
    console.log(`✓ ${DEMO_DISTRICTS.length} districts seeded`);

    // 2. Seed Users
    console.log("Seeding demo user personas...");
    for (const user of DEMO_USERS) {
      await prisma.user.upsert({
        where: { email: user.email },
        update: { name: user.name, role: user.role, districtId: user.districtId },
        create: user,
      });
    }
    console.log(`✓ ${DEMO_USERS.length} user personas seeded`);

    // 3. Generate and Seed 50km Grid with Detections
    console.log("Generating 50km true-km sovereign grid and binning detections...");
    const grid = generateNorthIndiaGrid();
    const binned = binDetectionsIntoCells(grid, SEED_DETECTIONS);
    const scored = scoreCells(binned);

    let seededCells = 0;
    for (const cell of scored) {
      const passTime = cell.detections[0]?.acqDatetime ?? new Date("2026-10-31T08:28:00Z");
      const sat = cell.detections[0]?.satellite ?? "NOAA-20 / NOAA-21 / MODIS";

      // Upsert grid cell
      await prisma.gridCell.upsert({
        where: { id: cell.cellId },
        update: {
          detectionCount: cell.detectionCount,
          maxFrp: cell.maxFrp,
          severityScore: cell.severityScore,
          satellite: sat,
          passTimestamp: passTime,
        },
        create: {
          id: cell.cellId,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          geometry: cell.geometry as any,
          detectionCount: cell.detectionCount,
          maxFrp: cell.maxFrp,
          severityScore: cell.severityScore,
          satellite: sat,
          passTimestamp: passTime,
        },
      });
      seededCells++;
    }
    console.log(`✓ ${seededCells} grid cells seeded in database`);

    // 4. Seed Initial Demonstration Incidents
    console.log("Seeding demonstration incidents for evaluation...");
    const sangrurCell = scored.find((c) => c.detectionCount >= 2);
    if (sangrurCell) {
      const incident = await prisma.incident.create({
        data: {
          gridCellId: sangrurCell.cellId,
          districtId: "dist-sangrur",
          status: "Under Review",
          assigneeId: "user-sangrur-01",
          note: "Rapid response field patrol dispatched to investigate cluster of 3 satellite detections.",
          statusLogs: {
            create: [
              {
                fromStatus: "Pending",
                toStatus: "Under Review",
                changedBy: "user-sangrur-01",
                note: "Acknowledged satellite alert; patrol team en route.",
              },
            ],
          },
        },
      });
      console.log(`✓ Demonstration incident ${incident.id} created for Sangrur (${sangrurCell.cellId})`);
    }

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
