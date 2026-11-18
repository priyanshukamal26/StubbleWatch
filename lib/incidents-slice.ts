// SYLLABUS: Global State Management -> Redux Toolkit slice, async thunks, and selectors (React Unit VI)
// Manages the shared administrative incident queue, status counts, and optimistic state updates
// across the Dashboard, Incident Drawer, Verification Workbench, and District Reports.

import {
  createSlice,
  createAsyncThunk,
  createSelector,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { normalizeDistrictId } from "./demo-baseline";

export interface ReduxIncidentStatusLog {
  id: string;
  fromStatus: string;
  toStatus: string;
  changedBy: string | null;
  changedByRole?: string | null;
  note: string | null;
  changedAt: string;
}

export interface ReduxIncidentItem {
  id: string;
  gridCellId: string;
  detectionId: string | null;
  assigneeId: string | null;
  assigneeName?: string;
  districtId: string;
  districtName?: string;
  state?: string;
  status: "Pending" | "Under Review" | "Resolved";
  note: string | null;
  evidenceName?: string | null;
  evidenceSize?: number | null;
  createdAt: string;
  updatedAt: string;
  statusLogs?: ReduxIncidentStatusLog[];
}

interface IncidentsState {
  items: ReduxIncidentItem[];
  source: string;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  lastSyncedAt: string | null;
}

const initialState: IncidentsState = {
  items: [],
  source: "uninitialized",
  loading: false,
  mutating: false,
  error: null,
  lastSyncedAt: null,
};

// Async thunk fetching incidents with RBAC header
export const fetchIncidentsThunk = createAsyncThunk<
  { incidents: ReduxIncidentItem[]; source: string },
  { userId?: string; districtId?: string | null }
>("incidents/fetchAll", async ({ userId, districtId }) => {
  const qs = districtId ? `?districtId=${encodeURIComponent(districtId)}` : "";
  const res = await fetch(`/api/incidents${qs}`, {
    headers: userId ? { "x-user-id": userId } : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Failed to load incidents (HTTP ${res.status})`);
  }
  return {
    incidents: data.incidents || [],
    source: data.source || "unknown",
  };
});

// Async thunk dispatching a new incident
export const createIncidentThunk = createAsyncThunk<
  ReduxIncidentItem,
  {
    userId: string;
    gridCellId: string;
    districtId?: string;
    districtName?: string;
    state?: string;
    assigneeId?: string;
    note: string;
  }
>("incidents/createOne", async (payload) => {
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
  return data.incident as ReduxIncidentItem;
});

// Async thunk transitioning an incident status
export const updateIncidentStatusThunk = createAsyncThunk<
  ReduxIncidentItem,
  {
    userId: string;
    incidentId: string;
    status: "Pending" | "Under Review" | "Resolved";
    note: string;
    assigneeName?: string;
  }
>("incidents/updateStatus", async ({ userId, incidentId, status, note, assigneeName }) => {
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
  return data.incident as ReduxIncidentItem;
});

const incidentsSlice = createSlice({
  name: "incidents",
  initialState,
  reducers: {
    setIncidents: (
      state,
      action: PayloadAction<{ items: ReduxIncidentItem[]; source?: string }>
    ) => {
      state.items = action.payload.items;
      if (action.payload.source) {
        state.source = action.payload.source;
      }
      state.lastSyncedAt = new Date().toISOString();
      state.error = null;
    },
    upsertIncidentLocal: (state, action: PayloadAction<ReduxIncidentItem>) => {
      const idx = state.items.findIndex((i) => i.id === action.payload.id);
      if (idx >= 0) {
        state.items[idx] = action.payload;
      } else {
        state.items.unshift(action.payload);
      }
    },
    clearIncidentError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchIncidentsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchIncidentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.incidents;
        state.source = action.payload.source;
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(fetchIncidentsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch incidents";
      })
      .addCase(createIncidentThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(createIncidentThunk.fulfilled, (state, action) => {
        state.mutating = false;
        state.items.unshift(action.payload);
      })
      .addCase(createIncidentThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.error.message || "Failed to create incident";
      })
      .addCase(updateIncidentStatusThunk.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(updateIncidentStatusThunk.fulfilled, (state, action) => {
        state.mutating = false;
        const idx = state.items.findIndex((i) => i.id === action.payload.id);
        if (idx >= 0) {
          state.items[idx] = action.payload;
        }
      })
      .addCase(updateIncidentStatusThunk.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.error.message || "Failed to update incident status";
      });
  },
});

export const { setIncidents, upsertIncidentLocal, clearIncidentError } =
  incidentsSlice.actions;

// Selectors
export const selectIncidentsState = (state: { incidents: IncidentsState }) =>
  state.incidents;

export const selectAllIncidents = createSelector(
  [selectIncidentsState],
  (slice) => slice.items
);

export const selectIncidentCountsByStatus = createSelector(
  [selectAllIncidents],
  (items) => {
    let pending = 0;
    let underReview = 0;
    let resolved = 0;
    for (const item of items) {
      if (item.status === "Resolved") resolved++;
      else if (item.status === "Under Review") underReview++;
      else pending++;
    }
    return {
      total: items.length,
      pending,
      underReview,
      resolved,
    };
  }
);

export const makeSelectIncidentsForDistrict = (districtId?: string | null) =>
  createSelector([selectAllIncidents], (items) => {
    if (!districtId || districtId === "all") return items;
    const norm = normalizeDistrictId(districtId);
    return items.filter((item) => normalizeDistrictId(item.districtId) === norm);
  });

export default incidentsSlice.reducer;
