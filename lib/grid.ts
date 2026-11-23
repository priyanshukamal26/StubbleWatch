// National & Regional Grid Generator for India
// Generates Turf.js square grid cells projected to real-world km,
// clips to the India sovereign boundary (Survey of India), and bins fire detections into cells.
// Architecture reference: docs/ARCHITECTURE.md §3, §5
// Data reference: docs/DATA_AND_ML.md §2 (pipeline step F)

import squareGrid from "@turf/square-grid";
import area from "@turf/area";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { point } from "@turf/helpers";

type TurfFeatureCollection = ReturnType<typeof squareGrid>;
type TurfFeature = TurfFeatureCollection["features"][number];
import { isInsideIndia } from "./india-boundary";
import type { RawFireDetection } from "./firms";

// All-India ROI bbox [west, south, east, north]
export const INDIA_GRID_BBOX: [number, number, number, number] = [68.0, 6.0, 98.0, 37.5];

// North India focus bbox [west, south, east, north]
export const NORTH_INDIA_GRID_BBOX: [number, number, number, number] = [72.5, 26.5, 81.5, 33.5];

// Grid cell side lengths:
// 53.6 km produces 2500 km² cells at ~30°N
export const NORTH_INDIA_CELL_SIZE_KM = 53.6;
// 80 km produces ~450-550 cells across the entire country
export const ALL_INDIA_CELL_SIZE_KM = 80.0;

export interface GridCellGeo {
  /** Deterministic ID based on grid position for upsert stability */
  cellId: string;
  /** GeoJSON Polygon geometry of the cell */
  geometry: TurfFeature;
  /** Area in km² */
  areaKm2: number;
  /** Center latitude of cell */
  centerLat: number;
  /** Center longitude of cell */
  centerLng: number;
}

export interface BinnedGridCell extends GridCellGeo {
  detections: RawFireDetection[];
  detectionCount: number;
  maxFrp: number;
  meanFrp: number;
  meanConfidenceNumeric: number;
}

/**
 * Generates the 50 km true-km grid over North India (191 cells).
 * Preserves exact calibration for North India focus region (SPEC FR-2).
 */
export function generateNorthIndiaGrid(): GridCellGeo[] {
  const grid = squareGrid(NORTH_INDIA_GRID_BBOX, NORTH_INDIA_CELL_SIZE_KM, {
    units: "kilometers",
  });

  const cells: GridCellGeo[] = [];

  for (let i = 0; i < grid.features.length; i++) {
    const feature = grid.features[i];
    const coords = feature.geometry.coordinates[0];

    const centerLng = (coords[0][0] + coords[2][0]) / 2;
    const centerLat = (coords[0][1] + coords[2][1]) / 2;

    if (!isInsideIndia(centerLat, centerLng)) {
      continue;
    }

    const areaM2 = area(feature);
    const areaKm2 = areaM2 / 1_000_000;
    const cellId = `grid-${i}`;

    cells.push({
      cellId,
      geometry: feature as TurfFeature,
      areaKm2,
      centerLat,
      centerLng,
    });
  }

  return cells;
}

/**
 * Generates the national grid of cells covering all Indian territory.
 * Strictly filtered against the official Survey of India boundary.
 */
export function generateIndiaGrid(cellSizeKm: number = ALL_INDIA_CELL_SIZE_KM): GridCellGeo[] {
  const grid = squareGrid(INDIA_GRID_BBOX, cellSizeKm, {
    units: "kilometers",
  });

  const cells: GridCellGeo[] = [];

  for (let i = 0; i < grid.features.length; i++) {
    const feature = grid.features[i];
    const coords = feature.geometry.coordinates[0];

    const centerLng = (coords[0][0] + coords[2][0]) / 2;
    const centerLat = (coords[0][1] + coords[2][1]) / 2;

    if (!isInsideIndia(centerLat, centerLng)) {
      continue;
    }

    const areaM2 = area(feature);
    const areaKm2 = areaM2 / 1_000_000;
    const cellId = `grid-${i}`;

    cells.push({
      cellId,
      geometry: feature as TurfFeature,
      areaKm2,
      centerLat,
      centerLng,
    });
  }

  return cells;
}

/**
 * Maps a confidence bucket string to a numeric value for severity calculation.
 * Per DATA_AND_ML §3: low=33, nominal=66, high=100
 */
export function confidenceToNumeric(conf: "low" | "nominal" | "high"): number {
  switch (conf) {
    case "high":
      return 100;
    case "nominal":
      return 66;
    case "low":
      return 33;
    default:
      return 66;
  }
}

/**
 * Bins an array of fire detections into grid cells using bounding-box pre-filtering
 * before exact polygon checks so thousands of points resolve in single-digit ms.
 */
export function binDetectionsIntoCells(
  cells: GridCellGeo[],
  detections: RawFireDetection[]
): BinnedGridCell[] {
  const bins: Map<string, RawFireDetection[]> = new Map();
  const cellBoxes = cells.map((cell) => {
    bins.set(cell.cellId, []);
    const ring = cell.geometry.geometry.coordinates[0];
    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    return { cell, minLng, maxLng, minLat, maxLat };
  });

  for (const det of detections) {
    let pt: ReturnType<typeof point> | null = null;

    for (const box of cellBoxes) {
      if (
        det.longitude < box.minLng ||
        det.longitude > box.maxLng ||
        det.latitude < box.minLat ||
        det.latitude > box.maxLat
      ) {
        continue;
      }
      if (!pt) {
        pt = point([det.longitude, det.latitude]);
      }
      if (booleanPointInPolygon(pt, box.cell.geometry)) {
        bins.get(box.cell.cellId)!.push(det);
        break;
      }
    }
  }

  const binnedCells: BinnedGridCell[] = [];

  for (const cell of cells) {
    const cellDetections = bins.get(cell.cellId) ?? [];
    const detectionCount = cellDetections.length;

    if (detectionCount === 0) {
      binnedCells.push({
        ...cell,
        detections: [],
        detectionCount: 0,
        maxFrp: 0,
        meanFrp: 0,
        meanConfidenceNumeric: 0,
      });
      continue;
    }

    const frpValues = cellDetections.map((d) => d.frp);
    const maxFrp = Math.max(...frpValues);
    const meanFrp = frpValues.reduce((sum, v) => sum + v, 0) / detectionCount;

    const confValues = cellDetections.map((d) => confidenceToNumeric(d.confidenceNormalized));
    const meanConfidenceNumeric = confValues.reduce((sum, v) => sum + v, 0) / detectionCount;

    binnedCells.push({
      ...cell,
      detections: cellDetections,
      detectionCount,
      maxFrp,
      meanFrp,
      meanConfidenceNumeric,
    });
  }

  return binnedCells;
}
