"use client";

// SYLLABUS: Custom Hooks + React Query + Redux Synchronization (React Unit III, V, VI)
// Fetches district-scoped incidents from /api/incidents and hydrates the Redux Toolkit store.

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppDispatch } from "@/lib/store";
import { setIncidents, type ReduxIncidentItem } from "@/lib/incidents-slice";

interface IncidentsApiResponse {
  source: string;
  role: string;
  districtId: string | null;
  total: number;
  incidents: ReduxIncidentItem[];
}

export function useIncidents(userId: string, districtId?: string | null) {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  const query = useQuery<IncidentsApiResponse, Error>({
    queryKey: ["incidents", userId, districtId || "default"],
    queryFn: async () => {
      const qs = districtId ? `?districtId=${encodeURIComponent(districtId)}` : "";
      const res = await fetch(`/api/incidents${qs}`, {
        headers: { "x-user-id": userId },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to fetch incidents: HTTP ${res.status}`);
      }
      return data;
    },
  });

  // Synchronize React Query server state cleanly into the Redux Toolkit workflow store
  useEffect(() => {
    if (query.data?.incidents) {
      dispatch(
        setIncidents({
          items: query.data.incidents,
          source: query.data.source,
        })
      );
    }
  }, [query.data, dispatch]);

  const invalidateIncidents = () => {
    queryClient.invalidateQueries({ queryKey: ["incidents"] });
    queryClient.invalidateQueries({ queryKey: ["reports"] });
  };

  return { ...query, invalidateIncidents };
}
