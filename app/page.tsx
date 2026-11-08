"use client";

// StubbleWatch Dashboard Page
// Interactive North India satellite fire monitoring dashboard.
// Architecture reference: docs/ARCHITECTURE.md §1.2, §3
// Design reference: docs/FRONTEND_DESIGN.md §3, §4, §5

import dynamic from "next/dynamic";
import { useState, useEffect, useMemo } from "react";
import type { DashboardGridCell } from "@/components/grid-cell-layer";
import { SEVERITY_HEX, severityToBucket } from "@/lib/severity";
import TimeSlider, { SatellitePass, DEFAULT_SATELLITE_PASSES } from "@/components/time-slider";
import IncidentDrawer from "@/components/incident-drawer";
import SearchBar from "@/components/search-bar";
import type { GeocodeResult } from "@/lib/geocode";
import { DEMO_USERS, DEFAULT_USER } from "@/lib/auth";

// Leaflet map must be dynamically imported with ssr: false (ADR-010 / ARCHITECTURE §2)
const DashboardMap = dynamic(() => import("@/components/dashboard-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[460px] w-full flex-col items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-slate-50 dark:bg-slate-900/50 p-8 text-center animate-pulse">
      <div className="h-10 w-10 rounded-full border-2 border-brand-600 border-t-transparent animate-spin mb-3" />
      <p className="text-sm font-medium text-[var(--text-primary)]">
        Loading Satellite Observation Grid...
      </p>
      <p className="text-xs text-[var(--text-secondary)] mt-1">
        Preparing 50km true-km cells clipped to Survey of India boundary
      </p>
    </div>
  ),
});

export default function DashboardPage() {
  const [cells, setCells] = useState<DashboardGridCell[]>([]);
  const [selectedCell, setSelectedCell] = useState<DashboardGridCell | null>(null);
  const [selectedPass, setSelectedPass] = useState<SatellitePass>(DEFAULT_SATELLITE_PASSES[0]);
  const [searchTarget, setSearchTarget] = useState<{ lat: number; lng: number; displayName?: string } | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [currentUserKey, setCurrentUserKey] = useState("ludhiana-officer");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<string>("loading");

  const currentUser = DEMO_USERS[currentUserKey] || DEFAULT_USER;

  // Handle location found from SearchBar (SPEC FR-6)
  const handleLocationFound = (result: GeocodeResult) => {
    setSearchTarget({
      lat: result.latitude,
      lng: result.longitude,
      displayName: result.displayName,
    });

    // Check if the coordinates fall within one of our displayed cells or select the closest one
    if (cells.length > 0) {
      let closestCell = cells[0];
      let minDistanceSq = Infinity;
      for (const cell of cells) {
        if (cell.centerLat && cell.centerLng) {
          const dLat = cell.centerLat - result.latitude;
          const dLng = cell.centerLng - result.longitude;
          const distSq = dLat * dLat + dLng * dLng;
          if (distSq < minDistanceSq) {
            minDistanceSq = distSq;
            closestCell = cell;
          }
        }
      }
      setSelectedCell(closestCell);
    }
  };

  // Fetch grid cells from API
  useEffect(() => {
    async function loadGrid() {
      try {
        setLoading(true);
        const res = await fetch("/api/grid?pass=latest");
        if (!res.ok) {
          throw new Error(`Failed to load grid data: HTTP ${res.status}`);
        }
        const data = await res.json();
        setCells(data.cells || []);
        setDataSource(data.source || "api");

        // Pre-select the highest severity cell if any fires exist
        const active = (data.cells || []).filter((c: DashboardGridCell) => c.detectionCount > 0);
        if (active.length > 0) {
          const topCell = [...active].sort((a, b) => b.severityScore - a.severityScore)[0];
          setSelectedCell(topCell);
        }
      } catch (err) {
        console.error("Grid load error:", err);
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }

    loadGrid();
  }, []);

  // Filter cells based on selected satellite pass (SPEC FR-5, FRONTEND_DESIGN §4)
  const displayedCells = useMemo(() => {
    if (selectedPass.id === "pass-all") {
      return cells;
    }

    const satKeyword = selectedPass.satellite.toUpperCase().split(" ")[0]; // e.g. "NOAA-21", "NOAA-20", "MODIS"
    return cells.map((cell) => {
      const matches = cell.satellite?.toUpperCase().includes(satKeyword);
      if (matches && cell.detectionCount > 0) {
        return cell;
      }
      return {
        ...cell,
        detectionCount: 0,
        maxFrp: 0,
        severityScore: 0,
        severityBucket: 0,
      };
    });
  }, [cells, selectedPass]);

  // Compute aggregate stats across the ROI for the selected pass
  const activeCells = displayedCells.filter((c) => c.detectionCount > 0);
  const totalDetections = activeCells.reduce((sum, c) => sum + c.detectionCount, 0);
  const maxFrpObserved = activeCells.length > 0 ? Math.max(...activeCells.map((c) => c.maxFrp)) : 0;

  // Top severity cells for the parallel accessible list (FRONTEND_DESIGN §4)
  const topCells = [...activeCells]
    .sort((a, b) => b.severityScore - a.severityScore)
    .slice(0, 5);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-primary)]">
      {/* Top Navigation Bar — FRONTEND_DESIGN §2 */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-brand-600 text-white font-semibold text-sm shadow-xs">
            SW
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              StubbleWatch
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              North India Satellite Fire Monitor · 50km Grid
            </p>
          </div>
        </div>

        {/* Desktop Search Bar (SPEC FR-6, FRONTEND_DESIGN §4) */}
        <div className="hidden md:flex flex-1 max-w-xs lg:max-w-md mx-4">
          <SearchBar onLocationFound={handleLocationFound} className="w-full" />
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1 text-xs">
            <span className="h-2 w-2 rounded-full bg-semantic-success animate-pulse" />
            <span className="font-medium text-[var(--text-secondary)]">
              {dataSource === "database" ? "Postgres Sync" : "In-Memory Demonstration"}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <label htmlFor="persona-select" className="sr-only">Active Officer Persona</label>
            <select
              id="persona-select"
              value={currentUserKey}
              onChange={(e) => {
                const key = e.target.value;
                setCurrentUserKey(key);
                document.cookie = `sw_session=${key}; path=/; max-age=86400; SameSite=Lax`;
              }}
              className="rounded bg-brand-100 dark:bg-brand-950 px-2 py-1 font-medium text-brand-700 dark:text-brand-300 text-xs border border-brand-200 dark:border-brand-900 cursor-pointer outline-hidden focus:ring-1 focus:ring-brand-500"
            >
              <option value="ludhiana-officer">Officer: Ludhiana (Harpreet Singh)</option>
              <option value="sangrur-officer">Officer: Sangrur (Gurpreet Kaur)</option>
              <option value="regional-admin">Admin: Regional (Dr. Rajesh Sharma)</option>
              <option value="unassigned-officer">Observer: Unassigned (Sunil Verma)</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex flex-1 flex-col p-3 sm:p-5 lg:p-6">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 sm:gap-6">
          {/* Mobile Search Bar (FRONTEND_DESIGN §2) */}
          <div className="md:hidden w-full">
            <SearchBar onLocationFound={handleLocationFound} className="w-full" />
          </div>

          {/* Quick Metrics Bar — FRONTEND_DESIGN §5 */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Active Fire Cells
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                  {loading ? "..." : activeCells.length}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">/ {cells.length || 191}</span>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Observed Fires
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-xl sm:text-2xl font-semibold text-brand-700 dark:text-brand-400">
                  {loading ? "..." : totalDetections}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">detections</span>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Peak Fire Radiative Power
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-xl sm:text-2xl font-semibold text-semantic-danger">
                  {loading ? "..." : maxFrpObserved.toFixed(1)}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">MW</span>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Cartographic Scope
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                  Survey of India (SOI)
                </span>
              </div>
              <span className="text-[10px] text-brand-600 block mt-0.5">Sovereign Boundary Clipped</span>
            </div>
          </div>

          {/* Grid Layout: Map Viewport + Cell Detail Panel */}
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Map Area — Leaflet Component with GeoJSON Grid */}
            <section
              aria-label="Satellite Fire Observation Map"
              className="flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4 lg:col-span-2 min-h-[480px] lg:min-h-[560px]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5 mb-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Satellite Observation Map
                  </h2>
                  <span className="text-[11px] text-brand-600 font-medium">
                    · 50km True-km Grid
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  <span className="font-mono text-[11px]">72.5°E–81.5°E, 26.5°N–33.5°N</span>
                </div>
              </div>

              {/* Empty Pass Banner (Error Matrix Scenario 6) */}
              {activeCells.length === 0 && !loading && (
                <div className="mb-2.5 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span className="text-slate-400">ℹ️</span>
                  <span>
                    No satellite fire detections observed during <strong>{selectedPass.satellite}</strong> pass ({selectedPass.timeUtc} UTC). Clear or cloud-obscured atmospheric conditions across North India.
                  </span>
                </div>
              )}

              {/* Map Container */}
              <div className="flex-1 w-full relative min-h-[400px]">
                {error ? (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <p className="text-sm font-semibold text-semantic-danger">Map Data Loading Error</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{error}</p>
                  </div>
                ) : (
                  <DashboardMap
                    cells={displayedCells}
                    selectedCellId={selectedCell?.id}
                    onSelectCell={(cell) => setSelectedCell(cell)}
                    searchTarget={searchTarget}
                    className="w-full h-full min-h-[400px]"
                  />
                )}
              </div>

              {/* Snapped Satellite Pass Time Slider (SPEC FR-5, FRONTEND_DESIGN §4) */}
              <div className="mt-3">
                <TimeSlider
                  selectedPassId={selectedPass.id}
                  onSelectPass={(pass) => {
                    setSelectedPass(pass);
                    // If the selected cell has no fires in the new pass, reset selection or pick top active cell
                    const activeInNewPass = displayedCells.filter((c) => c.detectionCount > 0);
                    if (activeInNewPass.length > 0) {
                      const stillActive = activeInNewPass.find((c) => c.id === selectedCell?.id);
                      if (!stillActive) {
                        setSelectedCell(activeInNewPass[0]);
                      }
                    }
                  }}
                />
              </div>
            </section>

            {/* Sidebar: Cell Detail Drawer & Incident Action Queue */}
            <aside
              aria-label="Selected Cell Inspection"
              className="flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Cell Inspection Panel
                  </h3>
                  <span className="text-xs text-brand-600 font-medium">
                    {selectedCell ? selectedCell.id : "No Selection"}
                  </span>
                </div>

                {selectedCell ? (
                  <div className="mt-4 space-y-4">
                    {/* Severity Badge */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--text-secondary)]">Severity Level</span>
                      <div className="flex items-center gap-2">
                        {selectedCell.detectionCount === 0 ? (
                          <span className="font-medium text-xs text-slate-500 flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                            Clear (0%) · Zero Fires
                          </span>
                        ) : (
                          <>
                            <span
                              className="h-3 w-3 rounded-full border border-black/20"
                              style={{
                                backgroundColor:
                                  SEVERITY_HEX[
                                    selectedCell.severityBucket ??
                                      severityToBucket(selectedCell.severityScore)
                                  ],
                              }}
                            />
                            <span className="font-semibold text-xs text-[var(--text-primary)]">
                              Tier {(selectedCell.severityBucket ?? severityToBucket(selectedCell.severityScore)) + 1} of 7 ({(selectedCell.severityScore * 100).toFixed(0)}%)
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
                        <span className="text-[10px] uppercase text-[var(--text-secondary)] block">Fires Detected</span>
                        <span className="font-mono text-lg font-semibold text-[var(--text-primary)]">
                          {selectedCell.detectionCount}
                        </span>
                      </div>
                      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
                        <span className="text-[10px] uppercase text-[var(--text-secondary)] block">Peak FRP</span>
                        <span className="font-mono text-lg font-semibold text-semantic-danger">
                          {selectedCell.maxFrp.toFixed(1)} <span className="text-xs font-normal">MW</span>
                        </span>
                      </div>
                    </div>

                    {/* Coordinates */}
                    {selectedCell.centerLat && selectedCell.centerLng && (
                      <div className="rounded-md border border-[var(--border-subtle)] p-2.5 text-xs">
                        <span className="text-[10px] uppercase text-[var(--text-secondary)] block mb-1">
                          Cell Center (Approx)
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-primary)]">
                          {selectedCell.centerLat.toFixed(2)}°N, {selectedCell.centerLng.toFixed(2)}°E
                        </span>
                      </div>
                    )}

                    {/* Action button for Incident Workflow (P2.5) */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setIsDrawerOpen(true)}
                        className={`w-full rounded-md px-3.5 py-2 text-xs font-medium shadow-xs transition-colors cursor-pointer ${
                          selectedCell.detectionCount === 0
                            ? "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700"
                            : "bg-brand-600 text-white hover:bg-brand-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                        }`}
                      >
                        {selectedCell.detectionCount === 0
                          ? "Inspect Clear Cell / Log Report"
                          : "Manage / Dispatch Incident"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-8 flex flex-col items-center justify-center text-center p-4">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Click any grid cell on the map to inspect its fire detections and severity score.
                    </p>
                  </div>
                )}

                {/* Parallel Accessible Cell List (FRONTEND_DESIGN §4) */}
                {topCells.length > 0 && (
                  <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                      Highest Severity Cells (Priority)
                    </h4>
                    <div className="space-y-1.5" role="list">
                      {topCells.map((cell) => {
                        const bucket = cell.severityBucket ?? severityToBucket(cell.severityScore);
                        const isCurrent = selectedCell?.id === cell.id;
                        return (
                          <button
                            key={cell.id}
                            type="button"
                            onClick={() => setSelectedCell(cell)}
                            className={`w-full flex items-center justify-between p-2 rounded text-xs transition-colors cursor-pointer ${
                              isCurrent
                                ? "bg-brand-50 dark:bg-brand-950/60 border border-brand-500 font-medium"
                                : "hover:bg-[var(--bg-primary)] border border-transparent"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: SEVERITY_HEX[bucket] }}
                              />
                              <span className="font-mono text-[11px] text-[var(--text-primary)]">{cell.id}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="font-mono text-slate-600 dark:text-slate-400">
                                {cell.detectionCount} fires
                              </span>
                              <span className="font-mono font-medium text-semantic-danger">
                                {cell.maxFrp.toFixed(1)} MW
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Status Footer */}
              <div className="border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-secondary)] flex items-center justify-between">
                <span>District Nodal Officer</span>
                <span className="font-mono text-[10px]">P2.5 Verified</span>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Incident Workflow Drawer (SPEC FR-7, FR-8) */}
      <IncidentDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        selectedCell={selectedCell}
        currentUser={currentUser}
      />
    </div>
  );
}
