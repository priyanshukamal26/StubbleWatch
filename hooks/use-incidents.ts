"use client";

// Custom React Query Hooks & Mutation Helpers for Incidents
// Single client-side source of truth backed by /api/incidents and /api/incidents/[id].

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { IncidentItem, IncidentStatusLog } from "@/lib/incident-types";

export type { IncidentItem, IncidentStatusLog };

interface IncidentsApiResponse {
  source: string;
  role: string;
  districtId: string | null;
  total: number;
  incidents: IncidentItem[];
}

export interface CreateIncidentPayload {
  userId: string;
  gridCellId: string;
  districtId?: string;
  districtName?: string;
  state?: string;
  assigneeId?: string;
  note: string;
  evidenceName?: string | null;
  evidenceSize?: number | null;
}

export interface UpdateIncidentStatusPayload {
  userId: string;
  incidentId: string;
  status: "Pending" | "Under Review" | "Resolved";
  note: string;
  assigneeName?: string;
}

export async function createIncidentApi(payload: CreateIncidentPayload): Promise<IncidentItem> {
  const res = await fetch("/api/incidents", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": payload.userId,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data.incident as IncidentItem;
}

export async function updateIncidentStatusApi({
  userId,
  incidentId,
  status,
  note,
  assigneeName,
}: UpdateIncidentStatusPayload): Promise<IncidentItem> {
  const res = await fetch(`/api/incidents/${incidentId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": userId,
    },
    body: JSON.stringify({ status, note, assigneeName }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data.incident as IncidentItem;
}

export function useIncidents(userId: string, districtId?: string | null) {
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

  const invalidateIncidents = () => {
    queryClient.invalidateQueries({ queryKey: ["incidents"] });
    queryClient.invalidateQueries({ queryKey: ["reports"] });
  };

  return { ...query, invalidateIncidents };
}

export function useCreateIncident() {
  const queryClient = useQueryClient();
  return useMutation<IncidentItem, Error, CreateIncidentPayload>({
    mutationFn: createIncidentApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useUpdateIncidentStatus() {
  const queryClient = useQueryClient();
  return useMutation<IncidentItem, Error, UpdateIncidentStatusPayload>({
    mutationFn: updateIncidentStatusApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}
