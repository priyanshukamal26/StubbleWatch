// Geocoding Module (Nominatim OpenStreetMap Proxy)
// Resolves place names and raw lat/lng coordinates to map coordinates.
// Adheres strictly to Nominatim 1 req/sec usage policy via search-on-submit and caching.
// Architecture reference: docs/ARCHITECTURE.md §2, §4
// Spec reference: docs/SPEC.md FR-6

import { isWithinNorthIndiaGrid } from "./gazetteer";

export interface GeocodeResult {
  displayName: string;
  latitude: number;
  longitude: number;
  boundingbox?: [number, number, number, number]; // [south, north, west, east]
  source: "coordinate_parse" | "cache" | "nominatim";
  isWithinCoverage?: boolean;
}

// In-memory cache for demo-day resilience and upstream rate protection
const GEOCODE_CACHE = new Map<string, GeocodeResult>();

// Pre-cached common North India locations for zero-network demo reliability (FRONTEND_DESIGN §13)
// Also includes key national benchmark cities to ensure immediate accurate resolution
const PRECACHED_LOCATIONS: Record<string, { lat: number; lng: number; name: string }> = {
  ludhiana: { lat: 30.9010, lng: 75.8573, name: "Ludhiana, Punjab, India" },
  amritsar: { lat: 31.6340, lng: 74.8723, name: "Amritsar, Punjab, India" },
  sangrur: { lat: 30.2458, lng: 75.8421, name: "Sangrur, Punjab, India" },
  bathinda: { lat: 30.2110, lng: 74.9455, name: "Bathinda, Punjab, India" },
  jalandhar: { lat: 31.3260, lng: 75.5762, name: "Jalandhar, Punjab, India" },
  patiala: { lat: 30.3398, lng: 76.3869, name: "Patiala, Punjab, India" },
  karnal: { lat: 29.6857, lng: 76.9905, name: "Karnal, Haryana, India" },
  delhi: { lat: 28.6139, lng: 77.2090, name: "New Delhi, Delhi, India" },
  chandigarh: { lat: 30.7333, lng: 76.7794, name: "Chandigarh, India" },
  bhagalpur: { lat: 25.2861, lng: 87.1304, name: "Bhagalpur, Bihar, India" },
  patna: { lat: 25.5941, lng: 85.1376, name: "Patna, Bihar, India" },
  bulandshahr: { lat: 28.4000, lng: 77.8500, name: "Bulandshahr, Uttar Pradesh, India" },
  aligarh: { lat: 27.8900, lng: 78.0800, name: "Aligarh, Uttar Pradesh, India" },
};

// Populate initial cache
for (const [key, loc] of Object.entries(PRECACHED_LOCATIONS)) {
  GEOCODE_CACHE.set(key, {
    displayName: loc.name,
    latitude: loc.lat,
    longitude: loc.lng,
    source: "cache",
    isWithinCoverage: isWithinNorthIndiaGrid(loc.lat, loc.lng),
  });
}

/**
 * Attempts to parse raw coordinate string format:
 * Examples: "30.9, 75.85", "30.9 75.85", "30.901,75.857"
 */
export function parseCoordinates(query: string): { latitude: number; longitude: number } | null {
  const trimmed = query.trim();
  // Regex matches two decimal numbers separated by comma or space
  const coordRegex = /^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/;
  const match = trimmed.match(coordRegex);

  if (!match) return null;

  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);

  // Validate standard latitude [-90, 90] and longitude [-180, 180]
  if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
    return { latitude: lat, longitude: lng };
  }

  return null;
}

/**
 * Geocodes a place name or raw coordinate query.
 *
 * Checks:
 * 1. Raw coordinate pattern (e.g. "30.9, 75.85")
 * 2. In-memory local cache
 * 3. OpenStreetMap Nominatim REST API with North India viewbox prioritizing
 */
export async function geocodeQuery(query: string): Promise<GeocodeResult | null> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;

  // 1. Check raw coordinates
  const coords = parseCoordinates(normalized);
  if (coords) {
    return {
      displayName: `Coordinate: ${coords.latitude.toFixed(4)}°N, ${coords.longitude.toFixed(4)}°E`,
      latitude: coords.latitude,
      longitude: coords.longitude,
      source: "coordinate_parse",
      isWithinCoverage: isWithinNorthIndiaGrid(coords.latitude, coords.longitude),
    };
  }

  // 2. Check cache
  if (GEOCODE_CACHE.has(normalized)) {
    return GEOCODE_CACHE.get(normalized)!;
  }

  // 3. Upstream Nominatim query (queries pan-India, ranked by OSM importance without biasing to hamlets)
  try {
    const encoded = encodeURIComponent(query.trim());
    const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&countrycodes=in&limit=5`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "StubbleWatch-Academic-Project/1.0 (contact: student-eval@stubblewatch.gov.in)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(5000), // 5 second safe timeout
    });

    if (!res.ok) {
      if (res.status === 429) {
        throw new Error("Geocoding rate limit exceeded. Please try again in a moment.");
      }
      throw new Error(`Nominatim error: HTTP ${res.status}`);
    }

    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }

    const item = data[0];
    const lat = parseFloat(item.lat);
    const lon = parseFloat(item.lon);

    if (isNaN(lat) || isNaN(lon)) return null;

    const result: GeocodeResult = {
      displayName: item.display_name || query,
      latitude: lat,
      longitude: lon,
      source: "nominatim",
      isWithinCoverage: isWithinNorthIndiaGrid(lat, lon),
    };

    // Cache result to protect rate limit
    GEOCODE_CACHE.set(normalized, result);
    return result;
  } catch (err) {
    console.warn("Geocoding lookup failed:", err);
    // If upstream fails (e.g. rate limit or offline), check if partial match in pre-cached locations
    for (const [key, cached] of Object.entries(PRECACHED_LOCATIONS)) {
      if (normalized.includes(key)) {
        return {
          displayName: cached.name,
          latitude: cached.lat,
          longitude: cached.lng,
          source: "cache",
          isWithinCoverage: isWithinNorthIndiaGrid(cached.lat, cached.lng),
        };
      }
    }
    throw err;
  }
}

