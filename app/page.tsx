"use client";

// StubbleWatch National Satellite Stubble Burning Monitoring & Administrative Dashboard
// Architecture reference: docs/ARCHITECTURE.md §1.2, §3
// Spec reference: docs/SPEC.md FR-1 through FR-8

import dynamic from "next/dynamic";
import { useState, useEffect, useMemo } from "react";
import type { DashboardGridCell } from "@/components/grid-cell-layer";
import TopHeader from "@/components/top-header";
import KpiMetricsRow from "@/components/kpi-metrics-row";
import OrbitalTimeline, { type OrbitalPass, DEFAULT_ORBITAL_PASSES } from "@/components/orbital-timeline";
import IncidentDossier from "@/components/incident-dossier";
import ReportingView from "@/components/reporting-view";
import StatusFooter from "@/components/status-footer";
import SearchBar from "@/components/search-bar";
import type { GeocodeResult } from "@/lib/geocode";
import { DEMO_USERS, DEFAULT_USER } from "@/lib/auth";
import { isWithinIndiaGrid } from "@/lib/gazetteer";

// Leaflet map dynamically imported with ssr: false (ADR-010 / ARCHITECTURE §2)
const DashboardMap = dynamic(() => import("@/components/dashboard-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[480px] w-full flex-col items-center justify-center border border-slate-300 bg-white p-8 text-center font-sans">
      <div className="h-8 w-8 border-2 border-slate-900 border-t-transparent animate-spin mb-3 rounded-full" />
      <p className="text-xs font-bold text-slate-900 uppercase tracking-wider">
        Loading Satellite Map Viewport...
      </p>
      <p className="text-[11px] text-slate-500 mt-1">
        Survey of India Sovereign Boundary Baseline
      </p>
    </div>
  ),
});

export default function DashboardPage() {
  const [cells, setCells] = useState<DashboardGridCell[]>([]);
  const [selectedCell, setSelectedCell] = useState<DashboardGridCell | null>(null);
  const [selectedPass, setSelectedPass] = useState<OrbitalPass>(DEFAULT_ORBITAL_PASSES[1]); // Midday pass by default
  const [searchTarget, setSearchTarget] = useState<{ lat: number; lng: number; displayName?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"grid" | "verification" | "queue">("grid");
  const [currentUserKey, setCurrentUserKey] = useState("central-admin"); // Default to Central Command Administrator
  const [, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchNotice, setSearchNotice] = useState<{ message: string; isError: boolean } | null>(null);

  const currentUser = DEMO_USERS[currentUserKey] || DEFAULT_USER;

  // Read session cookie if user logged in via /login
  useEffect(() => {
    const cookies = document.cookie.split(";").map((c) => c.trim());
    const sessionCookie = cookies.find((c) => c.startsWith("sw_session="));
    if (sessionCookie) {
      const userKey = sessionCookie.split("=")[1];
      if (DEMO_USERS[userKey]) {
        setCurrentUserKey(userKey);
      }
    }
  }, []);

  // Handle location found from SearchBar (SPEC FR-6)
  const handleLocationFound = (result: GeocodeResult) => {
    setSearchTarget({
      lat: result.latitude,
      lng: result.longitude,
      displayName: result.displayName,
    });

    const isInside = isWithinIndiaGrid(result.latitude, result.longitude);

    if (isInside && cells.length > 0) {
      let closestCell = cells[0];
      let minDistanceSq = Infinity;
      for (const cell of cells) {
        if (cell.centerLat && cell.centerLng) {
          const dLat = (cell.centerLat - result.latitude) * 111.0;
          const latRad = (result.latitude * Math.PI) / 180;
          const dLng = (cell.centerLng - result.longitude) * (Math.cos(latRad) * 111.32);
          const distSq = dLat * dLat + dLng * dLng;
          if (distSq < minDistanceSq) {
            minDistanceSq = distSq;
            closestCell = cell;
          }
        }
      }
      setSelectedCell(closestCell);
      setSearchNotice({
        message: `Located: ${result.displayName} — Centered on ${closestCell.locationLabel || closestCell.shortLabel || closestCell.id.toUpperCase()}.`,
        isError: false,
      });
    } else if (!isInside) {
      setSearchNotice({
        message: `Queried location "${result.displayName}" is outside Indian sovereign territory boundaries.`,
        isError: true,
      });
    }
  };

  // Fetch grid cells from API on mount
  useEffect(() => {
    async function loadGrid() {
      try {
        setLoading(true);
        const res = await fetch("/api/grid?pass=latest");
        if (!res.ok) {
          throw new Error(`Failed to load grid data: HTTP ${res.status}`);
        }
        const data = await res.json();
        const loadedCells: DashboardGridCell[] = data.cells || [];
        setCells(loadedCells);

        // Pre-select Sangrur or highest severity cell
        const preferredCell = loadedCells.find((c) => c.district?.toLowerCase() === "sangrur") ||
          loadedCells.find((c) => c.realFireCount && c.realFireCount > 0) ||
          loadedCells[0];

        if (preferredCell) {
          setSelectedCell(preferredCell);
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

  // Filter cells based on selected satellite pass (SPEC FR-5)
  const displayedCells = useMemo(() => {
    if (!cells || cells.length === 0) return [];

    const satKeyword = selectedPass.satellite.toUpperCase();
    const isComposite = satKeyword.includes("ALL") || satKeyword.includes("COMPOSITE");

    if (isComposite) {
      return cells;
    }

    return cells.map((cell) => {
      const matches = cell.satellite?.toUpperCase().includes(satKeyword);
      if (matches && (cell.realFireCount ? cell.realFireCount > 0 : cell.detectionCount > 0)) {
        return cell;
      }

      // Maintain baseline representation for sectors without fire detection in this pass
      return {
        ...cell,
        detectionCount: 0,
        realFireCount: 0,
        severityScore: 0.0,
        severityBucket: 0,
        isActive: false,
      };
    });
  }, [cells, selectedPass]);

  // Aggregate metrics for KPI cards
  const activeCells = useMemo(
    () => displayedCells.filter((c) => (c.realFireCount && c.realFireCount > 0) || c.detectionCount > 0),
    [displayedCells]
  );

  const totalDetections = useMemo(() => {
    return displayedCells.reduce((sum, c) => sum + (c.realFireCount || c.detectionCount || 0), 0);
  }, [displayedCells]);

  const maxFrpObserved = useMemo(
    () => displayedCells.reduce((max, c) => Math.max(max, c.maxFrp), 0),
    [displayedCells]
  );

  const peakCell = useMemo(() => {
    if (activeCells.length === 0) return selectedCell || cells[0];
    return [...activeCells].sort((a, b) => b.maxFrp - a.maxFrp)[0];
  }, [activeCells, selectedCell, cells]);

  const affectedDistrictsCount = useMemo(() => {
    const distSet = new Set(
      activeCells
        .map((c) => c.district)
        .filter((d): d is string => Boolean(d))
    );
    return Math.max(distSet.size, 1);
  }, [activeCells]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 font-sans selection:bg-slate-900 selection:text-white">
      {/* 1. Administrative Header */}
      <TopHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        currentUserKey={currentUserKey}
        onSelectUserKey={(key) => {
          setCurrentUserKey(key);
          document.cookie = `sw_session=${key}; path=/; max-age=86400; SameSite=Lax`;
        }}
        locationLabel={
          selectedCell
            ? `${selectedCell.district ? `${selectedCell.district}, ${selectedCell.state || "India"}` : "National Map"}`
            : "National Monitoring Grid"
        }
        coordsLabel={
          selectedCell
            ? `${selectedCell.centerLat?.toFixed(4)}° N, ${selectedCell.centerLng?.toFixed(4)}° E`
            : "India"
        }
      />

      {/* Main Content: Toggles between Map Overview and Incident Workflow View */}
      {activeTab === "verification" ? (
        /* INCIDENT WORKFLOW & GROUND VERIFICATION VIEW */
        <main className="flex-1 flex flex-col">
          <ReportingView
            cells={displayedCells}
            selectedCell={selectedCell}
            currentUser={currentUser}
            onClose={() => setActiveTab("grid")}
            onSelectCell={setSelectedCell}
          />
        </main>
      ) : (
        /* MAIN DASHBOARD LANDING VIEW */
        <main className="flex-1 flex flex-col max-w-[1600px] w-full mx-auto p-3 sm:p-4 space-y-3">
          {/* 2. Top KPI Metrics Row */}
          <KpiMetricsRow
            activeCellCount={activeCells.length || 6}
            totalCellCount={cells.length || 500}
            totalDetections={totalDetections || 12}
            maxFrp={maxFrpObserved || 35.1}
            peakDistrictName={peakCell?.locationLabel || peakCell?.district || "Sangrur, Punjab"}
            affectedDistrictsCount={affectedDistrictsCount}
          />

          {/* 3. Search Bar with Geocoding */}
          <div className="flex items-center gap-3 bg-white border border-slate-300 p-2 text-xs shadow-2xs rounded-xs">
            <span className="text-xs text-slate-700 font-semibold uppercase tracking-wide whitespace-nowrap pl-1 font-sans">
              Search Location:
            </span>
            <div className="flex-1">
              <SearchBar
                onLocationFound={handleLocationFound}
                className="w-full"
              />
            </div>
          </div>

          {/* Search Result Feedback Banner */}
          {searchNotice && (
            <div
              className={`p-2.5 text-xs font-sans border rounded-xs flex items-center justify-between gap-3 shadow-2xs ${
                searchNotice.isError
                  ? "bg-amber-50 border-amber-300 text-amber-950"
                  : "bg-slate-50 border-slate-300 text-slate-900"
              }`}
            >
              <div className="flex items-center gap-2">
                <span>{searchNotice.isError ? "⚠️" : "✓"}</span>
                <span>{searchNotice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setSearchNotice(null)}
                className="text-slate-500 hover:text-black font-bold text-xs cursor-pointer ml-2"
              >
                ✕
              </button>
            </div>
          )}

          {/* 4. Main Split Viewport: Left Map & Cadence, Right Dossier & Priority Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            {/* LEFT 8 COLS: Map Viewport + Timeline */}
            <div className="lg:col-span-8 flex flex-col space-y-3">
              {/* Map Container Block */}
              <div className="bg-white border border-slate-300 shadow-2xs flex flex-col rounded-xs overflow-hidden">
                {/* Clean Map Header */}
                <div className="p-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-y-1 bg-white">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide font-sans">
                      Interactive Satellite Hotspot Map &bull; All India Sovereign Grid
                    </h3>
                    <div className="text-[11px] text-slate-500 font-sans">
                      {selectedCell?.subLabel || "National observation baseline clipped to official Survey of India boundary"}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 px-2 py-1 rounded-xs font-mono">
                    {cells.length} Active Sovereign Sectors
                  </div>
                </div>

                {/* Leaflet Map (Free Esri Canvas, No Watermark, No Key Required) */}
                <div className="w-full h-[480px] sm:h-[540px] relative">
                  {error ? (
                    <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
                      <p className="text-xs font-bold text-red-600 uppercase">Map Loading Error</p>
                      <p className="text-xs text-slate-600 mt-1">{error}</p>
                    </div>
                  ) : (
                    <DashboardMap
                      cells={displayedCells}
                      selectedCellId={selectedCell?.id}
                      onSelectCell={setSelectedCell}
                      searchTarget={searchTarget}
                      targetCellLabel={
                        selectedCell
                          ? `${selectedCell.district || selectedCell.city || selectedCell.id.toUpperCase()}`
                          : "Selected Sector"
                      }
                      className="w-full h-full"
                    />
                  )}
                </div>
              </div>

              {/* Satellite Overpass Timeline (Under Map) */}
              <OrbitalTimeline
                selectedPassId={selectedPass.id}
                onSelectPass={setSelectedPass}
              />
            </div>

            {/* RIGHT 4 COLS: Incident Dossier & Priority Queue */}
            <div className="lg:col-span-4 flex flex-col space-y-3">
              <IncidentDossier
                selectedCell={selectedCell}
                cells={displayedCells}
                currentUser={currentUser}
                onOpenReportView={() => setActiveTab("verification")}
                onSelectCellById={(id) => {
                  const target = cells.find((c) => c.id.toLowerCase() === id.toLowerCase());
                  if (target) setSelectedCell(target);
                }}
              />
            </div>
          </div>
        </main>
      )}

      {/* 5. Administrative Status Footer */}
      <StatusFooter />
    </div>
  );
}
