"use client";

// SYLLABUS: Custom Hooks + React Query useMutation + Cache Invalidation (React Unit III & V)
// Triggers on-demand NASA FIRMS satellite ingestion via POST /api/fires-sync and
// invalidates grid, detections, incidents, and reconciled district reports automatically.

import { useMutation, useQueryClient } from "@tanstack/react-query";

export interface FirmsSyncResult {
  status: string;
  syncedAt: string;
  bbox: string;
  days: number;
  totalFetched: number;
  insideIndiaCount: number;
  clippedOutsideIndiaCount: number;
  gridCellsTotal: number;
  activeGridCellsCount: number;
  maxSeverityScore: number;
  savedCellsCount: number;
  savedDetectionsCount: number;
  dbStatus: string;
}

export function useFirmsSync(userId: string) {
  const queryClient = useQueryClient();

  return useMutation<
    FirmsSyncResult,
    Error,
    { days?: number; bboxScope?: "india" | "north" } | void
  >({
    mutationFn: async (vars) => {
      const payload = vars || { days: 3, bboxScope: "india" };
      const res = await fetch("/api/fires-sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `FIRMS sync failed: HTTP ${res.status}`);
      }
      return data as FirmsSyncResult;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grid"] });
      queryClient.invalidateQueries({ queryKey: ["detections"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
    },
  });
}
