// Canonical Demo Baseline & District Identifier Helpers
// Shared cleanly by prisma/seed.ts, lib/monitoring-data.ts, API routes, and unit tests
// so both PostgreSQL seed rows and fallback demo data reconcile identically.

import type { RawFireDetection } from "./firms";

export const UNIFIED_BASELINE_SATELLITE_LABEL = "VIIRS + MODIS Unified";

export interface BaselineDistrictSpec {
  id: string;
  name: string;
  state: string;
  centroidLat: number;
  centroidLng: number;
}

/** Normalizes a district name or ID into canonical slug format: "dist-<slug>" */
export function normalizeDistrictId(input: string | null | undefined): string {
  if (!input) return "dist-unknown";
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/^dist-/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned ? `dist-${cleaned}` : "dist-unknown";
}

/** Generates the next standardized incident ID: "inc-<district-slug>-<NN>" */
export function generateNextDistrictIncidentId(
  districtIdOrName: string,
  existingIds: string[]
): string {
  const slug = normalizeDistrictId(districtIdOrName).replace(/^dist-/, "") || "sector";
  const prefix = `inc-${slug}-`;
  let maxNum = 0;

  for (const id of existingIds) {
    if (!id.startsWith(prefix)) continue;
    const suffix = id.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const parsed = Number.parseInt(suffix, 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(2, "0")}`;
}

export const CANONICAL_DISTRICTS: BaselineDistrictSpec[] = [
  { id: "dist-sangrur", name: "Sangrur", state: "Punjab", centroidLat: 30.2458, centroidLng: 75.8421 },
  { id: "dist-ludhiana", name: "Ludhiana", state: "Punjab", centroidLat: 30.9010, centroidLng: 75.8573 },
  { id: "dist-bathinda", name: "Bathinda", state: "Punjab", centroidLat: 30.2110, centroidLng: 74.9455 },
  { id: "dist-karnal", name: "Karnal", state: "Haryana", centroidLat: 29.6857, centroidLng: 76.9905 },
  { id: "dist-bulandshahr", name: "Bulandshahr", state: "Uttar Pradesh", centroidLat: 28.4000, centroidLng: 77.8500 },
  { id: "dist-amritsar", name: "Amritsar", state: "Punjab", centroidLat: 31.6340, centroidLng: 74.8723 },
  { id: "dist-patiala", name: "Patiala", state: "Punjab", centroidLat: 30.3398, centroidLng: 76.3869 },
  { id: "dist-bhagalpur", name: "Bhagalpur", state: "Bihar", centroidLat: 25.2425, centroidLng: 86.9842 },
  { id: "dist-jabalpur", name: "Jabalpur", state: "Madhya Pradesh", centroidLat: 23.1815, centroidLng: 79.9864 },
  { id: "dist-nagpur", name: "Nagpur", state: "Maharashtra", centroidLat: 21.1458, centroidLng: 79.0882 },
];

/** Canonical baseline detections shared identically by Postgres seed & in-memory fallback */
export const CANONICAL_DEMO_DETECTIONS: RawFireDetection[] = [
  // Sangrur, Punjab
  {
    latitude: 30.24,
    longitude: 75.84,
    frp: 35.1,
    confidence: "h",
    confidenceNormalized: "high",
    satellite: "NOAA-20",
    instrument: "VIIRS",
    acqDate: "2026-10-31",
    acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"),
    daynight: "D",
  },
  {
    latitude: 30.22,
    longitude: 75.88,
    frp: 28.4,
    confidence: "h",
    confidenceNormalized: "high",
    satellite: "NOAA-20",
    instrument: "VIIRS",
    acqDate: "2026-10-31",
    acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"),
    daynight: "D",
  },
  // Bathinda, Punjab
  {
    latitude: 30.21,
    longitude: 74.95,
    frp: 22.0,
    confidence: "h",
    confidenceNormalized: "high",
    satellite: "NOAA-20",
    instrument: "VIIRS",
    acqDate: "2026-10-31",
    acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"),
    daynight: "D",
  },
  // Ludhiana, Punjab
  {
    latitude: 30.90,
    longitude: 75.85,
    frp: 18.5,
    confidence: "n",
    confidenceNormalized: "nominal",
    satellite: "NOAA-21",
    instrument: "VIIRS",
    acqDate: "2026-10-31",
    acqTime: "0731",
    acqDatetime: new Date("2026-10-31T07:31:00Z"),
    daynight: "D",
  },
  // Karnal, Haryana
  {
    latitude: 29.68,
    longitude: 76.99,
    frp: 19.8,
    confidence: "h",
    confidenceNormalized: "high",
    satellite: "NOAA-20",
    instrument: "VIIRS",
    acqDate: "2026-10-31",
    acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"),
    daynight: "D",
  },
  // Bulandshahr, Uttar Pradesh
  {
    latitude: 28.40,
    longitude: 77.85,
    frp: 15.2,
    confidence: "n",
    confidenceNormalized: "nominal",
    satellite: "AQUA",
    instrument: "MODIS",
    acqDate: "2026-10-31",
    acqTime: "1045",
    acqDatetime: new Date("2026-10-31T10:45:00Z"),
    daynight: "D",
  },
  // Bhagalpur, Bihar
  {
    latitude: 25.24,
    longitude: 86.98,
    frp: 16.4,
    confidence: "n",
    confidenceNormalized: "nominal",
    satellite: "NOAA-20",
    instrument: "VIIRS",
    acqDate: "2026-10-31",
    acqTime: "0828",
    acqDatetime: new Date("2026-10-31T08:28:00Z"),
    daynight: "D",
  },
  // Jabalpur, Madhya Pradesh
  {
    latitude: 23.18,
    longitude: 79.98,
    frp: 14.1,
    confidence: "n",
    confidenceNormalized: "nominal",
    satellite: "NOAA-21",
    instrument: "VIIRS",
    acqDate: "2026-10-31",
    acqTime: "0731",
    acqDatetime: new Date("2026-10-31T07:31:00Z"),
    daynight: "D",
  },
  // Nagpur, Maharashtra
  {
    latitude: 21.14,
    longitude: 79.08,
    frp: 12.8,
    confidence: "l",
    confidenceNormalized: "low",
    satellite: "AQUA",
    instrument: "MODIS",
    acqDate: "2026-10-31",
    acqTime: "1045",
    acqDatetime: new Date("2026-10-31T10:45:00Z"),
    daynight: "D",
  },
];

export interface DemoIncidentLogBlueprint {
  fromStatus: string;
  toStatus: string;
  changedBy: string;
  note: string;
  offsetMinutesAgo: number;
}

export interface DemoIncidentBlueprint {
  id: string;
  preferredCellId: string;
  sectorIndex?: number;
  districtId: string;
  districtName: string;
  state: string;
  assigneeId: string;
  assigneeName: string;
  assigneeEmail: string;
  status: "Pending" | "Under Review" | "Resolved";
  note: string;
  evidenceName?: string | null;
  evidenceSize?: number | null;
  logs: DemoIncidentLogBlueprint[]; // Chronological newest-first for UI or sorted dynamically on seed
}

export const DEMO_INCIDENT_REFERENCE_EPOCH_MS = Date.parse("2026-12-01T14:30:00Z");

/**
 * Shared 16-incident, 35-audit-log evaluation dataset across all 5 demo districts + 3 national hotspots
 * and all central/regional/district actor tiers. Consumed identically by prisma/seed.ts & fallback DAL.
 */
export const DEMO_INCIDENT_BLUEPRINTS: DemoIncidentBlueprint[] = [
  // --- SANGRUR, PUNJAB (Gurpreet Kaur) ---
  {
    id: "inc-sangrur-01",
    preferredCellId: "grid-463",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
    state: "Punjab",
    assigneeId: "user-sangrur-01",
    assigneeName: "Gurpreet Kaur",
    assigneeEmail: "sangrur.officer@stubblewatch.gov.in",
    status: "Under Review",
    note: "Dhuri-Benra agricultural tract under active field patrol after unified VIIRS thermal alert.",
    evidenceName: "dhuri_patrol_gps_log.csv",
    evidenceSize: 18432,
    logs: [
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Gurpreet Kaur",
        note: "Patwari enforcement unit arrived at Benra village tract; thermal drone sweep underway.",
        offsetMinutesAgo: 45,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Dr. Rajesh Sharma",
        note: "High FRP anomaly escalated from Central Command morning VIIRS swath.",
        offsetMinutesAgo: 180,
      },
    ],
  },
  {
    id: "inc-sangrur-02",
    preferredCellId: "grid-463",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
    state: "Punjab",
    assigneeId: "user-sangrur-01",
    assigneeName: "Gurpreet Kaur",
    assigneeEmail: "sangrur.officer@stubblewatch.gov.in",
    status: "Resolved",
    note: "Sunam-Lehragaga feeder corridor burn extinguished; environmental compensation challan issued.",
    evidenceName: "sunam_extinguish_receipt.pdf",
    evidenceSize: 42100,
    logs: [
      {
        fromStatus: "Under Review",
        toStatus: "Resolved",
        changedBy: "Gurpreet Kaur",
        note: "Site verified cold; ₹5,000 environmental compensation challan & mulcher booking issued.",
        offsetMinutesAgo: 210,
      },
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Gurpreet Kaur",
        note: "Flying squad reached plot #412 and deployed water tanker containment.",
        offsetMinutesAgo: 360,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Gurpreet Kaur",
        note: "Post-harvest paddy residue burn flagged along Lehragaga feeder corridor.",
        offsetMinutesAgo: 520,
      },
    ],
  },
  {
    id: "inc-sangrur-03",
    preferredCellId: "grid-463",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
    state: "Punjab",
    assigneeId: "user-sangrur-01",
    assigneeName: "Gurpreet Kaur",
    assigneeEmail: "sangrur.officer@stubblewatch.gov.in",
    status: "Pending",
    note: "Malerkotla-Sangrur border cluster queued for rapid agricultural taskforce dispatch.",
    logs: [
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Gurpreet Kaur",
        note: "Late-afternoon smoke plume logged from NOAA-21 pass; field patrol queued.",
        offsetMinutesAgo: 25,
      },
    ],
  },

  // --- LUDHIANA, PUNJAB (Harpreet Singh) ---
  {
    id: "inc-ludhiana-01",
    preferredCellId: "grid-464",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
    state: "Punjab",
    assigneeId: "user-ludhiana-01",
    assigneeName: "Harpreet Singh",
    assigneeEmail: "ludhiana.officer@stubblewatch.gov.in",
    status: "Pending",
    note: "Ladhowal-Sutlej corridor cluster flagged at 22.86 MW peak FRP across unified VIIRS pass.",
    logs: [
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Harpreet Singh",
        note: "Morning NOAA-21 swath flagged Sutlej riverbank cluster; flying squad allocated.",
        offsetMinutesAgo: 95,
      },
    ],
  },
  {
    id: "inc-ludhiana-02",
    preferredCellId: "grid-464",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
    state: "Punjab",
    assigneeId: "user-ludhiana-01",
    assigneeName: "Harpreet Singh",
    assigneeEmail: "ludhiana.officer@stubblewatch.gov.in",
    status: "Under Review",
    note: "Ludhiana Bypass dense residue plume under joint district & regional oversight review.",
    evidenceName: "ludhiana_thermal_swath.json",
    evidenceSize: 9420,
    logs: [
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Dr. Meera Nair",
        note: "Regional Admin escalation directive: coordinate fire tender + PAU agronomist audit.",
        offsetMinutesAgo: 60,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Harpreet Singh",
        note: "Dense agricultural residue smoke spotted northwest of Ludhiana Bypass.",
        offsetMinutesAgo: 240,
      },
    ],
  },
  {
    id: "inc-ludhiana-03",
    preferredCellId: "grid-464",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
    state: "Punjab",
    assigneeId: "user-ludhiana-01",
    assigneeName: "Harpreet Singh",
    assigneeEmail: "ludhiana.officer@stubblewatch.gov.in",
    status: "Resolved",
    note: "Khanna grain market periphery burn extinguished; happy-seeder cooperative deployed.",
    logs: [
      {
        fromStatus: "Under Review",
        toStatus: "Resolved",
        changedBy: "Harpreet Singh",
        note: "Plot verified extinguished; zero-burn super-seeder unit onboarded for adjacent fields.",
        offsetMinutesAgo: 400,
      },
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Harpreet Singh",
        note: "Block agricultural inspector verifying khasra parcel boundaries on site.",
        offsetMinutesAgo: 580,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Harpreet Singh",
        note: "MODIS Aqua anomaly flagged near Khanna grain market perimeter.",
        offsetMinutesAgo: 720,
      },
    ],
  },

  // --- KARNAL, HARYANA (Anil Kumar) ---
  {
    id: "inc-karnal-01",
    preferredCellId: "grid-505",
    sectorIndex: 1,
    districtId: "dist-karnal",
    districtName: "Karnal",
    state: "Haryana",
    assigneeId: "user-karnal-01",
    assigneeName: "Anil Kumar",
    assigneeEmail: "karnal.officer@stubblewatch.gov.in",
    status: "Under Review",
    note: "Assandh block active burning site identified via unified VIIRS swath; SDM unit verifying.",
    logs: [
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Anil Kumar",
        note: "SDM block verification initiated with revenue patwari inspection team.",
        offsetMinutesAgo: 110,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Anil Kumar",
        note: "Assandh cluster logged on southwest Karnal sector GRID-505.",
        offsetMinutesAgo: 290,
      },
    ],
  },
  {
    id: "inc-karnal-02",
    preferredCellId: "grid-548",
    sectorIndex: 0,
    districtId: "dist-karnal",
    districtName: "Karnal",
    state: "Haryana",
    assigneeId: "user-karnal-01",
    assigneeName: "Anil Kumar",
    assigneeEmail: "karnal.officer@stubblewatch.gov.in",
    status: "Under Review",
    note: "Central audit reopened GT Road corridor (68 detections) after follow-up satellite hotspots.",
    evidenceName: "karnal_revisit_telemetry.csv",
    evidenceSize: 21504,
    logs: [
      {
        fromStatus: "Resolved",
        toStatus: "Under Review",
        changedBy: "Dr. Rajesh Sharma",
        note: "Central Command audit reopen: follow-up NOAA-21 swath detected residual active pixels in GRID-548.",
        offsetMinutesAgo: 35,
      },
      {
        fromStatus: "Under Review",
        toStatus: "Resolved",
        changedBy: "Anil Kumar",
        note: "Initial field containment submitted after water bowser sweep along NH-44 corridor.",
        offsetMinutesAgo: 195,
      },
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Anil Kumar",
        note: "Karnal taskforce inspecting three active paddy residue clusters in GRID-548.",
        offsetMinutesAgo: 340,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Anil Kumar",
        note: "Dense 68-pixel corridor flagged across north Karnal paddy belt.",
        offsetMinutesAgo: 620,
      },
    ],
  },
  {
    id: "inc-karnal-03",
    preferredCellId: "grid-548",
    sectorIndex: 0,
    districtId: "dist-karnal",
    districtName: "Karnal",
    state: "Haryana",
    assigneeId: "user-karnal-01",
    assigneeName: "Anil Kumar",
    assigneeEmail: "karnal.officer@stubblewatch.gov.in",
    status: "Pending",
    note: "Cross-border Yamuna bank upwind plume advisory escalated to Karnal district flying squad.",
    logs: [
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Dr. Meera Nair",
        note: "Regional Admin advisory: Yamuna bank downwind smoke drift risk; standby patrol ordered.",
        offsetMinutesAgo: 50,
      },
    ],
  },

  // --- BATHINDA, PUNJAB (Manpreet Singh) ---
  {
    id: "inc-bathinda-01",
    preferredCellId: "grid-420",
    districtId: "dist-bathinda",
    districtName: "Bathinda",
    state: "Punjab",
    assigneeId: "user-bathinda-01",
    assigneeName: "Manpreet Singh",
    assigneeEmail: "bathinda.officer@stubblewatch.gov.in",
    status: "Pending",
    note: "Rampura Phul tehsil thermal cluster reported; flying squad dispatched from tehsil HQ.",
    logs: [
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Manpreet Singh",
        note: "Unified VIIRS swath flagged active burn at Rampura Phul (9.97 MW); squad mobilized.",
        offsetMinutesAgo: 75,
      },
    ],
  },
  {
    id: "inc-bathinda-02",
    preferredCellId: "grid-420",
    districtId: "dist-bathinda",
    districtName: "Bathinda",
    state: "Punjab",
    assigneeId: "user-bathinda-01",
    assigneeName: "Manpreet Singh",
    assigneeEmail: "bathinda.officer@stubblewatch.gov.in",
    status: "Resolved",
    note: "Talwandi Sabo rural cluster contained cleanly via bailer collection unit.",
    evidenceName: "talwandi_compliance_scan.pdf",
    evidenceSize: 31800,
    logs: [
      {
        fromStatus: "Under Review",
        toStatus: "Resolved",
        changedBy: "Manpreet Singh",
        note: "Baler unit cleared 14 acres; panchayat compliance undertaking uploaded.",
        offsetMinutesAgo: 260,
      },
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Manpreet Singh",
        note: "Joint police-revenue patrol inspecting Talwandi Sabo sector perimeter.",
        offsetMinutesAgo: 440,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Manpreet Singh",
        note: "Detected morning smoke signature southwest of Talwandi Sabo.",
        offsetMinutesAgo: 660,
      },
    ],
  },

  // --- BULANDSHAHR, UTTAR PRADESH (Priya Verma) ---
  {
    id: "inc-bulandshahr-01",
    preferredCellId: "grid-589",
    districtId: "dist-bulandshahr",
    districtName: "Bulandshahr",
    state: "Uttar Pradesh",
    assigneeId: "user-bulandshahr-01",
    assigneeName: "Priya Verma",
    assigneeEmail: "bulandshahr.officer@stubblewatch.gov.in",
    status: "Resolved",
    note: "Khurja belt agricultural cluster extinguished; UP PCB compliance challan filed.",
    evidenceName: "khurja_inspection_report.pdf",
    evidenceSize: 27648,
    logs: [
      {
        fromStatus: "Under Review",
        toStatus: "Resolved",
        changedBy: "Priya Verma",
        note: "Fire verified extinguished; environmental compliance challan issued & panchayat cautioned.",
        offsetMinutesAgo: 150,
      },
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Priya Verma",
        note: "Deputy agricultural officer inspecting Khurja farmland parcels on site.",
        offsetMinutesAgo: 320,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Dr. Rajesh Sharma",
        note: "Western UP NCR-edge thermal anomaly escalated from Central Command.",
        offsetMinutesAgo: 540,
      },
    ],
  },
  {
    id: "inc-bulandshahr-02",
    preferredCellId: "grid-589",
    districtId: "dist-bulandshahr",
    districtName: "Bulandshahr",
    state: "Uttar Pradesh",
    assigneeId: "user-bulandshahr-01",
    assigneeName: "Priya Verma",
    assigneeEmail: "bulandshahr.officer@stubblewatch.gov.in",
    status: "Under Review",
    note: "Anupshahr-Bulandshahr 22-detection cluster undergoing active multi-village verification.",
    logs: [
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Priya Verma",
        note: "Field teams coordinating with gram pradhan on bio-decomposer suppression spray.",
        offsetMinutesAgo: 85,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Priya Verma",
        note: "22 pixel detections clustered east of Bulandshahr city perimeter.",
        offsetMinutesAgo: 230,
      },
    ],
  },

  // --- ADDITIONAL NATIONAL ACTIVE SECTORS (Central/Regional Admin Cross-State Demo) ---
  {
    id: "inc-pathankot-01",
    preferredCellId: "grid-510",
    districtId: "dist-pathankot",
    districtName: "Pathankot",
    state: "Punjab",
    assigneeId: "user-dist-pathankot-01",
    assigneeName: "Pathankot District Agricultural Taskforce",
    assigneeEmail: "nodal.pathankot@stubblewatch.gov.in",
    status: "Under Review",
    note: "High-intensity foothill thermal cluster (56.5 MW peak FRP) escalated from Central Command.",
    logs: [
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Pathankot District Agricultural Taskforce",
        note: "Local foothill forest-agro border team deployed for thermal verification.",
        offsetMinutesAgo: 70,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Dr. Rajesh Sharma",
        note: "Peak 56.5 MW foothill anomaly flagged by Central Command National Radar.",
        offsetMinutesAgo: 170,
      },
    ],
  },
  {
    id: "inc-raipur-01",
    preferredCellId: "grid-794",
    districtId: "dist-raipur",
    districtName: "Raipur",
    state: "Chhattisgarh",
    assigneeId: "user-dist-raipur-01",
    assigneeName: "Raipur District Agricultural Taskforce",
    assigneeEmail: "nodal.raipur@stubblewatch.gov.in",
    status: "Pending",
    note: "53 thermal anomalies (46.7 MW) flagged across Raipur central plains via Regional Admin.",
    logs: [
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Dr. Meera Nair",
        note: "Central-East Regional escalation: verify 53 VIIRS detections in GRID-794.",
        offsetMinutesAgo: 105,
      },
    ],
  },
  {
    id: "inc-gwalior-01",
    preferredCellId: "grid-543",
    districtId: "dist-gwalior",
    districtName: "Gwalior",
    state: "Madhya Pradesh",
    assigneeId: "user-dist-gwalior-01",
    assigneeName: "Gwalior District Agricultural Taskforce",
    assigneeEmail: "nodal.gwalior@stubblewatch.gov.in",
    status: "Resolved",
    note: "High-FRP Madhya Pradesh agro belt cluster (42.8 MW) contained and baseline cleared.",
    logs: [
      {
        fromStatus: "Under Review",
        toStatus: "Resolved",
        changedBy: "Gwalior District Agricultural Taskforce",
        note: "Bale clearance completed cleanly; no residual thermal plumes confirmed.",
        offsetMinutesAgo: 280,
      },
      {
        fromStatus: "Pending",
        toStatus: "Under Review",
        changedBy: "Gwalior District Agricultural Taskforce",
        note: "Revenue circle officer verifying field boundary coordinates.",
        offsetMinutesAgo: 460,
      },
      {
        fromStatus: "None",
        toStatus: "Pending",
        changedBy: "Dr. Meera Nair",
        note: "42.8 MW anomaly escalated for Chambal-Gwalior verification.",
        offsetMinutesAgo: 610,
      },
    ],
  },
];
