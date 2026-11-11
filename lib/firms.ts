// NASA FIRMS (Fire Information for Resource Management System) API Client
// Documentation: https://firms.modaps.eosdis.nasa.gov/api/
// Architecture reference: docs/ARCHITECTURE.md §2, ADR-003, ADR-006
// Data specification: docs/DATA_AND_ML.md §1.1, §3

export interface RawFireDetection {
  latitude: number;
  longitude: number;
  frp: number; // Fire Radiative Power (MW)
  confidence: string; // Raw confidence value
  confidenceNormalized: "low" | "nominal" | "high";
  satellite: string;
  instrument: string;
  acqDate: string; // YYYY-MM-DD
  acqTime: string; // HHMM in UTC
  acqDatetime: Date;
  daynight: "D" | "N";
}

// Broad geographic bounding box for India query (west, south, east, north)
// NASA FIRMS Area API requires whole degree bounding box
export const INDIA_BROAD_BBOX = "67,5,98,38";

// North India Focus Region of Interest (Punjab, Haryana, Delhi-NCR, Western UP, Northern Rajasthan)
export const NORTH_INDIA_BBOX = "73,27,81,33";

// Locked source list per ADR-006: Suomi-NPP VIIRS permanently retired
export const FIRMS_SOURCES_LIST = ["VIIRS_NOAA20_NRT", "VIIRS_NOAA21_NRT", "MODIS_NRT"] as const;
export const FIRMS_SOURCES = FIRMS_SOURCES_LIST.join(",");

/**
 * Normalizes disparate confidence representations across MODIS and VIIRS products.
 * - VIIRS returns categorical: 'l' (low), 'n' (nominal), 'h' (high)
 * - MODIS returns numeric: 0-100 percentage
 */
export function normalizeConfidence(rawConfidence: string): "low" | "nominal" | "high" {
  const trimmed = rawConfidence.trim().toLowerCase();

  if (trimmed === "h" || trimmed === "high") return "high";
  if (trimmed === "n" || trimmed === "nominal") return "nominal";
  if (trimmed === "l" || trimmed === "low") return "low";

  const numeric = parseFloat(trimmed);
  if (!isNaN(numeric)) {
    if (numeric >= 75) return "high";
    if (numeric >= 50) return "nominal";
    return "low";
  }

  return "nominal";
}

/**
 * Normalizes satellite identifiers across NASA products (N20, N21, Aqua, Terra).
 */
export function normalizeSatellite(rawSat: string): string {
  const s = rawSat.trim();
  if (s === "N20" || s === "NOAA20" || s === "NOAA-20" || s === "20") return "NOAA-20";
  if (s === "N21" || s === "NOAA21" || s === "NOAA-21" || s === "21") return "NOAA-21";
  if (s.toLowerCase() === "aqua" || s === "A") return "AQUA";
  if (s.toLowerCase() === "terra" || s === "T") return "TERRA";
  if (s.toLowerCase().includes("sentinel")) return "SENTINEL-3";
  return s;
}

/**
 * Parses FIRMS CSV response into strongly-typed detection objects.
 */
export function parseFirmsCsv(csvText: string): RawFireDetection[] {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length <= 1) {
    return [];
  }

  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const latIdx = header.indexOf("latitude");
  const lonIdx = header.indexOf("longitude");
  const frpIdx = header.indexOf("frp");
  const confIdx = header.indexOf("confidence");
  const satIdx = header.indexOf("satellite");
  const instIdx = header.indexOf("instrument");
  const dateIdx = header.indexOf("acq_date");
  const timeIdx = header.indexOf("acq_time");
  const dnIdx = header.indexOf("daynight");

  if (latIdx === -1 || lonIdx === -1 || dateIdx === -1 || timeIdx === -1) {
    throw new Error("FIRMS CSV is missing required coordinate or acquisition timestamp columns");
  }

  const detections: RawFireDetection[] = [];

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].split(",");
    if (row.length < header.length) continue;

    const latitude = parseFloat(row[latIdx]);
    const longitude = parseFloat(row[lonIdx]);
    const frp = frpIdx !== -1 ? parseFloat(row[frpIdx]) || 0.0 : 0.0;
    const rawConf = confIdx !== -1 ? row[confIdx] : "nominal";
    const rawSat = satIdx !== -1 ? row[satIdx] : "Unknown";
    const satellite = normalizeSatellite(rawSat);
    const instrument = instIdx !== -1 ? row[instIdx] : "VIIRS";
    const acqDate = row[dateIdx];
    const acqTime = row[timeIdx].padStart(4, "0"); // Ensure HHMM format
    const daynight = (dnIdx !== -1 && row[dnIdx] === "N" ? "N" : "D") as "D" | "N";

    // Parse UTC datetime: YYYY-MM-DD + HHMM
    const hours = parseInt(acqTime.substring(0, 2), 10);
    const minutes = parseInt(acqTime.substring(2, 4), 10);
    const acqDatetime = new Date(`${acqDate}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00.000Z`);

    if (!isNaN(latitude) && !isNaN(longitude)) {
      detections.push({
        latitude,
        longitude,
        frp,
        confidence: rawConf,
        confidenceNormalized: normalizeConfidence(rawConf),
        satellite,
        instrument,
        acqDate,
        acqTime,
        acqDatetime,
        daynight,
      });
    }
  }

  return detections;
}

/**
 * Fetches near-real-time fire detections from NASA FIRMS Area API.
 *
 * @param mapKey User's free MAP_KEY (from env var FIRMS_MAP_KEY)
 * @param bbox Bounding box string 'west,south,east,north' (default: NORTH_INDIA_BBOX)
 * @param dayRange Days to query (1-5, default: 1)
 */
export async function fetchFirmsDetections(
  mapKey: string,
  bbox: string = NORTH_INDIA_BBOX,
  dayRange: number = 3
): Promise<RawFireDetection[]> {
  if (!mapKey || mapKey.trim() === "" || mapKey === "your_firms_map_key_here") {
    throw new Error("Missing FIRMS_MAP_KEY in environment variables");
  }

  const clampedDays = Math.min(Math.max(1, dayRange), 5);
  const allDetections: RawFireDetection[] = [];

  const results = await Promise.allSettled(
    FIRMS_SOURCES_LIST.map(async (src) => {
      const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${mapKey}/${src}/${bbox}/${clampedDays}`;
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": "StubbleWatch-Dashboard/0.1 (Academic Project)",
        },
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        console.warn(`NASA FIRMS API responded with status ${response.status} for ${src}`);
        return [];
      }

      const csvText = await response.text();
      return parseFirmsCsv(csvText);
    })
  );

  for (const res of results) {
    if (res.status === "fulfilled") {
      allDetections.push(...res.value);
    }
  }

  return allDetections;
}
