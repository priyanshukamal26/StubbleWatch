// 50 km True-Kilometer Grid Generator for North India ROI
// Generates Turf.js square grid cells projected to real-world km,
// clips to the India sovereign boundary, and bins fire detections into cells.
// Architecture reference: docs/ARCHITECTURE.md §3, §5
// Data reference: docs/DATA_AND_ML.md §2 (pipeline step F)

import squareGrid from "@turf/square-grid";
import area from "@turf/area";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { point } from "@turf/helpers";

// Turf v7 doesn't directly export GeoJSON types from @turf/helpers (ADR note in HISTORY).
// We derive them from the squareGrid return type to stay compatible.
type TurfFeatureCollection = ReturnType<typeof squareGrid>;
type TurfFeature = TurfFeatureCollection["features"][number];
import { isInsideIndia } from "./india-boundary";
import type { RawFireDetection } from "./firms";

// North India ROI bbox [west, south, east, north] per DATA_AND_ML §1.2
// Expanded slightly from 73-81 / 27-33 to ensure grid cells at edges aren't clipped too aggressively
const NORTH_INDIA_GRID_BBOX: [number, number, number, number] = [72.5, 26.5, 81.5, 33.5];

// Target cell side length in kilometers.
// Why 53.6 and not exactly 50? Turf.js squareGrid specifies cell side length
// in km, but converts to degrees internally. At ~30°N, the geodesic area of
// the resulting lat/lon-aligned rectangle is systematically ~13% smaller than
// (sideLength²) because 1° of longitude ≈ 96.5 km (not 111 km at equator).
// Scaling up from 50→53.6 km compensates: 53.6² ≈ 2873, ×(2175/2500 correction
// factor from measurement) → true geodesic area ≈ 2500 km². Verified by test.
const CELL_SIZE_KM = 53.6;

export interface GridCellGeo {
  /** Deterministic ID based on grid position (row-col) for upsert stability */
  cellId: string;
  /** GeoJSON Polygon geometry of the cell */
  geometry: TurfFeature;
  /** Area in km² (calculated via Turf.js geodesic area) */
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
 * Generates the 50 km true-km grid over North India.
 *
 * Uses Turf.js squareGrid which accounts for latitude-dependent degree-to-km
 * conversion (degrees of longitude shrink as you go north). At 30°N (Punjab),
 * 1° longitude ≈ 96.5 km vs 111 km at equator, so naive square degrees would
 * create rectangular cells in real-world km. squareGrid with units: "kilometers"
 * handles this correctly.
 *
 * Cells entirely outside the India boundary are discarded.
 *
 * @returns Array of grid cells with geometry and area
 */
export function generateNorthIndiaGrid(): GridCellGeo[] {
  // Generate a grid of 50km x 50km cells (uses geodesic calculations internally)
  const grid = squareGrid(NORTH_INDIA_GRID_BBOX, CELL_SIZE_KM, {
    units: "kilometers",
  });

  const cells: GridCellGeo[] = [];

  for (let i = 0; i < grid.features.length; i++) {
    const feature = grid.features[i];
    const coords = feature.geometry.coordinates[0]; // outer ring

    // Cell center = average of bounding ring corners (first 4 corners, 5th repeats 1st)
    const centerLng = (coords[0][0] + coords[2][0]) / 2;
    const centerLat = (coords[0][1] + coords[2][1]) / 2;

    // Quick check: is cell center inside India? If not, skip this cell entirely.
    // This is a fast heuristic — cells straddling the border with center inside are kept.
    if (!isInsideIndia(centerLat, centerLng)) {
      continue;
    }

    // Calculate geodesic area in m², convert to km²
    const areaM2 = area(feature);
    const areaKm2 = areaM2 / 1_000_000;

    // Deterministic cell ID from grid position index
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
 * Maps a confidence bucket string to a numeric value for severity math.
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
      return 66; // defensive fallback
  }
}

/**
 * Bins an array of fire detections into the pre-computed grid cells.
 *
 * Each detection's lat/lon is tested against each cell's polygon.
 * A detection goes into the first cell whose polygon contains it.
 * Detections outside all cells are discarded (e.g. outside North India ROI).
 *
 * Performance note: With ~100 cells and ~1500 detections, this is O(cells * detections)
 * which is ~150,000 point-in-polygon checks — fast enough for our data volume.
 * If performance ever matters, a spatial index (R-tree) could replace the brute scan.
 *
 * @param cells Pre-generated grid cells
 * @param detections Clipped (India-only) fire detections
 * @returns Grid cells enriched with their binned detections + aggregates
 */
export function binDetectionsIntoCells(
  cells: GridCellGeo[],
  detections: RawFireDetection[]
): BinnedGridCell[] {
  // Initialize bins for each cell
  const bins: Map<string, RawFireDetection[]> = new Map();
  for (const cell of cells) {
    bins.set(cell.cellId, []);
  }

  // Bin each detection into the first matching cell
  for (const det of detections) {
    const pt = point([det.longitude, det.latitude]);

    for (const cell of cells) {
      if (booleanPointInPolygon(pt, cell.geometry)) {
        bins.get(cell.cellId)!.push(det);
        break; // a detection belongs to exactly one cell
      }
    }
  }

  // Build enriched cells with aggregate stats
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
