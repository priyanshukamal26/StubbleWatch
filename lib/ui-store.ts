// SYLLABUS: Global State Management -> Lightweight global UI state using Zustand (React Unit VI)
// Demonstrates clear state separation boundaries:
// - Server/async cache state -> TanStack React Query (hooks/)
// - Transactional workflow slice -> Redux Toolkit (lib/incidents-slice.ts)
// - Ephemeral UI & layout controls -> Zustand (this store)

import { create } from "zustand";
import type { SupportedLocale } from "./i18n";

export type DashboardTab = "grid" | "verification" | "queue";

export interface SearchNotice {
  message: string;
  isError: boolean;
}

export interface SearchTarget {
  lat: number;
  lng: number;
  displayName?: string;
}

interface DashboardUiState {
  activeTab: DashboardTab;
  selectedCellId: string | null;
  isDrawerOpen: boolean;
  districtFilter: string; // "all" for Central Admin national overview, or districtId slug
  searchTarget: SearchTarget | null;
  searchNotice: SearchNotice | null;
  locale: SupportedLocale;

  setActiveTab: (tab: DashboardTab) => void;
  setSelectedCellId: (cellId: string | null) => void;
  setDrawerOpen: (open: boolean) => void;
  setDistrictFilter: (districtId: string) => void;
  setSearchTarget: (target: SearchTarget | null) => void;
  setSearchNotice: (notice: SearchNotice | null) => void;
  setLocale: (locale: SupportedLocale) => void;
}

export const useDashboardUiStore = create<DashboardUiState>((set) => ({
  activeTab: "grid",
  selectedCellId: null,
  isDrawerOpen: false,
  districtFilter: "all",
  searchTarget: null,
  searchNotice: null,
  locale: "en",

  setActiveTab: (activeTab) => set({ activeTab }),
  setSelectedCellId: (selectedCellId) => set({ selectedCellId }),
  setDrawerOpen: (isDrawerOpen) => set({ isDrawerOpen }),
  setDistrictFilter: (districtFilter) => set({ districtFilter }),
  setSearchTarget: (searchTarget) => set({ searchTarget }),
  setSearchNotice: (searchNotice) => set({ searchNotice }),
  setLocale: (locale) => set({ locale }),
}));
