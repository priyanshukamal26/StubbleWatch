// India Sovereign Boundary Validator & Point-in-Polygon Filter
// Sourced from DataMeet Census 2011 / Survey of India (SOI) Aligned Boundary
// Architecture reference: docs/ARCHITECTURE.md §3, ADR-008, ADR-013
// Spec reference: docs/SPEC.md FR-1, FR-3

import fs from "fs";
import path from "path";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { point } from "@turf/helpers";

type BoundaryFeature = Parameters<typeof booleanPointInPolygon>[1];

let cachedBoundary: BoundaryFeature | null = null;

/**
 * Loads and caches the official India boundary polygon from public/data/india-boundary.geojson.
 */
export function getIndiaBoundary(): BoundaryFeature {
  if (cachedBoundary) {
    return cachedBoundary;
  }

  const filePath = path.join(process.cwd(), "public", "data", "india-boundary.geojson");
  const rawData = fs.readFileSync(filePath, "utf8");
  const geojson = JSON.parse(rawData);

  if (geojson.type === "FeatureCollection" && geojson.features?.length > 0) {
    cachedBoundary = geojson.features[0] as BoundaryFeature;
  } else if (geojson.type === "Feature") {
    cachedBoundary = geojson as BoundaryFeature;
  } else {
    throw new Error("Invalid GeoJSON format in public/data/india-boundary.geojson");
  }

  return cachedBoundary;
}

/**
 * Point-in-polygon test against the official India sovereign boundary.
 *
 * Replaces naive rectangular bounding boxes which allow false positives
 * (e.g. Thailand regression point 14.52128, 99.91885 - SPEC FR-1).
 *
 * @param latitude Decimal latitude (-90 to 90)
 * @param longitude Decimal longitude (-180 to 180)
 * @returns true if the coordinate falls strictly within Indian sovereign territory
 */
export function isInsideIndia(latitude: number, longitude: number): boolean {
  if (
    isNaN(latitude) ||
    isNaN(longitude) ||
    latitude < 5.0 ||
    latitude > 38.0 ||
    longitude < 68.0 ||
    longitude > 98.0
  ) {
    // Quick outer bounding envelope check before doing polygon math
    return false;
  }

  const boundary = getIndiaBoundary();
  const pt = point([longitude, latitude]); // GeoJSON coordinates are [lon, lat]

  return booleanPointInPolygon(pt, boundary);
}
