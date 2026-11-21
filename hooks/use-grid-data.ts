"use client";

// SYLLABUS: Hooks & Client-Server Communication -> Custom hooks + React Query (React Unit III & V)
// Replaces ad-hoc fetch + useEffect patterns with declarative server-state caching,
// automatic deduplication, and background synchronization.

import { useQuery } from "@tanstack/react-query";
import type { DashboardGridCell } from "@/components/grid-cell-layer";

export interface GridApiResponse {
  source: string;
  constellation?: string;
  totalCells: number;
  activeCellsCount: number;
  realFiresCount: number;
  cells: DashboardGridCell[];
}

export interface DetectionRow {
  id: string;
  gridCellId: string;
  latitude: number;
  longitude: number;
  frp: number;
  confidenceNormalized: string;
  satellite: string;
  acqDatetime: string;
}

export interface DetectionsApiResponse {
  source: string;
  cellId: string;
  count: number;
  detections: DetectionRow[];
}

/** Custom hook fetching canonical unified multi-satellite grid cells */
export function useGridData() {
  return useQuery<GridApiResponse, Error>({
    queryKey: ["grid"],
    queryFn: async () => {
      const res = await fetch("/api/grid");
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to load grid data: HTTP ${res.status}`);
      }
      return res.json();
    },
    staleTime: 60 * 1000,
  });
}

/** Custom hook fetching individual detections inside a clicked 50km/80km grid cell (SPEC FR-4) */
export function useCellDetections(cellId?: string | null) {
  return useQuery<DetectionsApiResponse, Error>({
    queryKey: ["detections", cellId],
    enabled: Boolean(cellId),
    queryFn: async () => {
      const res = await fetch(`/api/detections?cell=${encodeURIComponent(cellId!)}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to load detections: HTTP ${res.status}`);
      }
      return res.json();
    },
    staleTime: 60 * 1000,
  });
}
