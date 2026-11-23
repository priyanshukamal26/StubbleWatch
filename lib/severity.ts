// Severity Score Calculator for Grid Cells
// Computes a normalized 0.0 – 1.0 composite severity from detection aggregates.
// Formula from DATA_AND_ML.md §3:
//   severity = normalize( log(1 + detectionCount) * mean(normalizedConfidence) * mean(frp) )
//
// Architecture reference: docs/ARCHITECTURE.md §5
// Data reference: docs/DATA_AND_ML.md §3

import type { BinnedGridCell } from "./grid";

/**
 * Calibration constants derived from real FIRMS data distribution (DATA_AND_ML §1.2):
 * - Median FRP = 4.5 MW, Mean FRP = 6.6 MW
 * - 96% of detections ≤ 20 MW, max observed = 104 MW
 * - North India ROI had ~1562 detections in a single pre-peak day
 * - For a 50km cell, typical count ranges from 0 to ~80 detections per pass
 *
 * The MAX_RAW_SCORE is calibrated so that a "very bad" cell scores ~1.0:
 *   A cell with 50 detections (log(51)≈3.93), mean confidence 100 (all high),
 *   mean FRP 20 MW = 3.93 * 100 * 20 = 7860
 * This gives us a reasonable normalization ceiling.
 */
const MAX_RAW_SCORE = 8000;

/**
 * Computes a single cell's raw (unnormalized) severity score.
 *
 * Formula: log(1 + detectionCount) * meanConfidence * meanFrp
 *
 * Why log-dampen the count? Raw detection count is dominated by how many
 * satellite passes overlap the cell (orbital geometry), not fire intensity.
 * A cell with 60 detections isn't 6x worse than one with 10 — the log
 * curve ensures diminishing returns while still rewarding more detections.
 */
export function computeRawSeverity(
  detectionCount: number,
  meanConfidenceNumeric: number,
  meanFrp: number
): number {
  if (detectionCount === 0) return 0;

  return Math.log(1 + detectionCount) * meanConfidenceNumeric * meanFrp;
}

/**
 * Normalizes a raw severity score to 0.0 – 1.0 range.
 * Scores above MAX_RAW_SCORE are clamped to 1.0 (not an error — just an extreme fire).
 */
export function normalizeSeverity(rawScore: number): number {
  if (rawScore <= 0) return 0;
  return Math.min(rawScore / MAX_RAW_SCORE, 1.0);
}

/**
 * Convenience helper combining raw computation and normalization.
 */
export function calculateSeverityScore(
  detectionCount: number,
  meanConfidenceNumeric: number,
  meanFrp: number
): number {
  const raw = computeRawSeverity(detectionCount, meanConfidenceNumeric, meanFrp);
  return normalizeSeverity(raw);
}

/**
 * Maps a normalized severity score (0–1) to a YlOrRd-7 color bucket index (0–6).
 * Percentile thresholds from FRONTEND_DESIGN §3.1:
 *   Bucket 0 (lightest yellow): 0.00 – 0.10
 *   Bucket 1: 0.10 – 0.25
 *   Bucket 2: 0.25 – 0.40
 *   Bucket 3: 0.40 – 0.55
 *   Bucket 4: 0.55 – 0.70
 *   Bucket 5: 0.70 – 0.85
 *   Bucket 6 (darkest red):   0.85 – 1.00
 *
 * These thresholds are calibrated against the observed FRP distribution:
 * most cells will be in buckets 0–2 (medians around 4.5 MW), with only the
 * extreme tail (>20 MW FRP, high count) reaching buckets 5–6.
 */
export function severityToBucket(normalizedScore: number): number {
  if (normalizedScore < 0.10) return 0;
  if (normalizedScore < 0.25) return 1;
  if (normalizedScore < 0.40) return 2;
  if (normalizedScore < 0.55) return 3;
  if (normalizedScore < 0.70) return 4;
  if (normalizedScore < 0.85) return 5;
  return 6;
}

// YlOrRd-7 CSS custom property names matching FRONTEND_DESIGN §3.1 design tokens
export const SEVERITY_COLORS = [
  "var(--color-sev-1)", // bucket 0 — lightest yellow
  "var(--color-sev-2)", // bucket 1
  "var(--color-sev-3)", // bucket 2
  "var(--color-sev-4)", // bucket 3
  "var(--color-sev-5)", // bucket 4
  "var(--color-sev-6)", // bucket 5
  "var(--color-sev-7)", // bucket 6 — darkest red
] as const;

// YlOrRd-7 hex color values for direct Leaflet map canvas rendering (ColorBrewer sequential)
export const SEVERITY_HEX = [
  "#ffffb2", // bucket 0 — lightest yellow
  "#fed976", // bucket 1
  "#feb24c", // bucket 2
  "#fd8d3c", // bucket 3
  "#fc4e2a", // bucket 4
  "#e31a1c", // bucket 5
  "#b10026", // bucket 6 — darkest red
] as const;

export type ScoredGridCell = BinnedGridCell & {
  severityScore: number;
  severityBucket: number;
};

/**
 * Computes severity scores for an array of binned grid cells.
 *
 * This is the main entry point — call after binDetectionsIntoCells().
 * Mutates each cell's data by adding the computed severity score.
 *
 * @param cells Array of binned grid cells with detection aggregates
 * @returns Same cells array, each with severityScore populated (0.0 – 1.0)
 */
export function scoreCells(cells: BinnedGridCell[]): ScoredGridCell[] {
  return cells.map((cell) => {
    const raw = computeRawSeverity(
      cell.detectionCount,
      cell.meanConfidenceNumeric,
      cell.meanFrp
    );
    const severityScore = normalizeSeverity(raw);
    const severityBucket = severityToBucket(severityScore);

    return {
      ...cell,
      severityScore,
      severityBucket,
    };
  });
}

