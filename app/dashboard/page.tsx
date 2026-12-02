"use client";

// StubbleWatch National Satellite Stubble Burning Monitoring & Administrative Dashboard
// - Code Splitting: dynamic() import for Leaflet map (ssr: false)
// - Context API (useUser): Role & District RBAC without prop drilling
// - React Query + Custom Hooks (useGridData, useIncidents, useReports)
// - Performance Hooks: explicit useCallback + useMemo derived state

import dynamic from "next/dynamic";
import { useState, useEffect, useMemo, useCallback } from "react";
import type { DashboardGridCell } from "@/components/grid-cell-layer";
import TopHeader from "@/components/top-header";
import KpiMetricsRow from "@/components/kpi-metrics-row";
import IncidentDossier from "@/components/incident-dossier";
import IncidentDrawer from "@/components/incident-drawer";
import SearchBar from "@/components/search-bar";
import type { GeocodeResult } from "@/lib/geocode";
import { isCentralAdmin, isDistrictScopedOfficer, isReadOnlyUser } from "@/lib/auth";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import { isWithinIndiaGrid } from "@/lib/gazetteer";
import { computeIncidentStatusCounts } from "@/lib/incident-types";
import { useUser } from "@/lib/user-context";
import { useGridData } from "@/hooks/use-grid-data";
import { useIncidents } from "@/hooks/use-incidents";
import { useReports } from "@/hooks/use-reports";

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
  // 1. Global Session Context (React Context API)
  const { user: currentUser, userKey: currentUserKey, isSignedOut, setUserKey } = useUser();

  // Persist active demo session cookie once entered via Dashboard so /reports links work seamlessly
  useEffect(() => {
    if (!isSignedOut && typeof document !== "undefined" && !document.cookie.includes("sw_session=")) {
      setUserKey(currentUserKey);
    }
  }, [isSignedOut, currentUserKey, setUserKey]);

  // 2. Local Dashboard UI State
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [drawerIncidentId, setDrawerIncidentId] = useState<string | null>(null);
  const [searchTarget, setSearchTarget] = useState<{
    lat: number;
    lng: number;
    displayName?: string;
  } | null>(null);
  const [searchNotice, setSearchNotice] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);

  // 3. Server State via Custom Hooks & React Query
  const gridQuery = useGridData();
  const incidentsQuery = useIncidents(currentUser.id);
  const { invalidateIncidents } = incidentsQuery;
  const reportsQuery = useReports(
    currentUser.id,
    isCentralAdmin(currentUser) ? null : currentUser.districtId
  );
  const incidentCounts = useMemo(
    () => computeIncidentStatusCounts(incidentsQuery.data?.incidents || []),
    [incidentsQuery.data?.incidents]
  );

  const cells = useMemo(() => gridQuery.data?.cells || [], [gridQuery.data]);

  // Selected cell resolved seamlessly from canonical grid without duplicate useEffect state
  const selectedCell: DashboardGridCell | null = useMemo(() => {
    if (cells.length === 0) return null;
    if (selectedCellId) {
      const explicit = cells.find(
        (c) => c.id.toLowerCase() === selectedCellId.toLowerCase()
      );
      if (explicit) return explicit;
    }
    if (!isCentralAdmin(currentUser) && currentUser.districtName) {
      const ownDistrictActive = cells.find(
        (c) =>
          c.district?.toLowerCase() === currentUser.districtName?.toLowerCase() &&
          c.detectionCount > 0
      );
      if (ownDistrictActive) return ownDistrictActive;
    }
    return (
      cells.find((c) => c.district?.toLowerCase() === "sangrur") ||
      cells.find((c) => c.realFireCount && c.realFireCount > 0) ||
      cells[0]
    );
  }, [cells, selectedCellId, currentUser]);

  // SYLLABUS: useCallback -> stable event handlers passed to memoized map & child components
  const handleSelectCell = useCallback(
    (cell: DashboardGridCell) => {
      setSelectedCellId(cell.id);
    },
    [setSelectedCellId]
  );

  const handleSelectCellById = useCallback(
    (id: string) => {
      const target = cells.find((c) => c.id.toLowerCase() === id.toLowerCase());
      if (target) setSelectedCellId(target.id);
    },
    [cells, setSelectedCellId]
  );

  const handleLocationFound = useCallback(
    (result: GeocodeResult) => {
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
        setSelectedCellId(closestCell.id);
        setSearchNotice({
          message: `Located: ${result.displayName} — Centered on ${
            closestCell.locationLabel || closestCell.shortLabel || closestCell.id.toUpperCase()
          }.`,
          isError: false,
        });
      } else if (!isInside) {
        setSearchNotice({
          message: `Queried location "${result.displayName}" is outside Indian sovereign territory boundaries.`,
          isError: true,
        });
      }
    },
    [cells, setSearchTarget, setSelectedCellId, setSearchNotice]
  );

  // Reconciled KPI derivation: uses District Ledger for officers, Central Summary (or filter) for Admins
  const kpiMetrics = useMemo(() => {
    const report = reportsQuery.data;
    const isAdminOrObs = isCentralAdmin(currentUser) || isReadOnlyUser(currentUser);

    // When report ledger is hydrated, use exact reconciled ledger numbers across all constellations
    if (report) {
      if (!isAdminOrObs && report.scopedDistrict) {
        const d = report.scopedDistrict;
        return {
          activeCellCount: d.activeSectors,
          totalCellCount: d.totalSectors,
          totalDetections: d.totalDetections,
          maxFrp: d.maxFrp,
          peakDistrictName: `${d.districtName}, ${d.state}`,
          affectedDistrictsCount: d.activeSectors > 0 ? 1 : 0,
          scopeLabel: `${d.districtName} District`,
          incidentsSummary: {
            total: d.incidentsTotal,
            pending: d.incidentsPending,
            underReview: d.incidentsUnderReview,
            resolved: d.incidentsResolved,
          },
        };
      }

      const cs = report.centralSummary;
      return {
        activeCellCount: cs.activeSectors,
        totalCellCount: cs.totalSectors,
        totalDetections: cs.totalDetections,
        maxFrp: cs.maxFrp,
        peakDistrictName: cs.peakDistrictName,
        affectedDistrictsCount: cs.affectedDistrictsCount,
        scopeLabel: "All-India Central",
        incidentsSummary: {
          total: cs.incidentsTotal,
          pending: cs.incidentsPending,
          underReview: cs.incidentsUnderReview,
          resolved: cs.incidentsResolved,
        },
      };
    }

    // Immediate client calculation while report query is still hydrating
    const scopedCells =
      !isAdminOrObs && currentUser.districtId
        ? cells.filter(
            (c) => normalizeDistrictId(c.districtId || c.district) === normalizeDistrictId(currentUser.districtId)
          )
        : cells;

    const activeCells = scopedCells.filter(
      (c) => (c.realFireCount && c.realFireCount > 0) || c.detectionCount > 0
    );
    const totalDetections = scopedCells.reduce(
      (sum, c) => sum + (c.realFireCount || c.detectionCount || 0),
      0
    );
    const maxFrp = activeCells.reduce((max, c) => Math.max(max, c.maxFrp), 0);
    const peakCell =
      activeCells.length > 0
        ? [...activeCells].sort((a, b) => b.maxFrp - a.maxFrp)[0]
        : selectedCell || scopedCells[0];
    const distSet = new Set(activeCells.map((c) => c.district).filter(Boolean));

    return {
      activeCellCount: activeCells.length,
      totalCellCount: scopedCells.length,
      totalDetections,
      maxFrp,
      peakDistrictName:
        peakCell?.locationLabel || peakCell?.district || currentUser.districtName || "India",
      affectedDistrictsCount: distSet.size,
      scopeLabel:
        !isAdminOrObs && currentUser.districtName
          ? `${currentUser.districtName} District`
          : "VIIRS + MODIS Unified",
      incidentsSummary: incidentCounts.total > 0 ? incidentCounts : undefined,
    };
  }, [reportsQuery.data, currentUser, cells, selectedCell, incidentCounts]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#141413] font-sans selection:bg-[#141413] selection:text-[#FAF9F5]">
      {/* 1. Administrative Header */}
      <TopHeader currentUser={currentUser} />

      <main className="flex-1 flex flex-col max-w-[1600px] w-full mx-auto p-3 sm:p-5 space-y-3.5">
          {/* 2. Top Reconciled KPI Metrics Row */}
          <KpiMetricsRow
            activeCellCount={kpiMetrics.activeCellCount}
            totalCellCount={kpiMetrics.totalCellCount}
            totalDetections={kpiMetrics.totalDetections}
            maxFrp={kpiMetrics.maxFrp}
            peakDistrictName={kpiMetrics.peakDistrictName}
            affectedDistrictsCount={kpiMetrics.affectedDistrictsCount}
            scopeLabel={kpiMetrics.scopeLabel}
            incidentsSummary={kpiMetrics.incidentsSummary}
          />

          {/* 3. Search Bar */}
          <div className="flex flex-wrap items-center gap-3 bg-white border border-[#DEDCD1] p-2.5 text-xs shadow-2xs rounded-md">
            <span className="text-[11px] text-[#5E5D59] font-semibold uppercase tracking-[0.1em] whitespace-nowrap pl-1">
              Search Location:
            </span>
            <div className="flex-1 min-w-[240px]">
              <SearchBar onLocationFound={handleLocationFound} className="w-full" />
            </div>
          </div>

          {/* Search Result Feedback Banner */}
          {searchNotice && (
            <div
              className={`p-2.5 text-xs font-sans border rounded-md flex items-center justify-between gap-3 shadow-2xs ${
                searchNotice.isError
                  ? "bg-amber-50 border-amber-300 text-amber-950"
                  : "bg-[#F0EEE6] border-[#DEDCD1] text-[#141413]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span>{searchNotice.isError ? "⚠️" : "✓"}</span>
                <span>{searchNotice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setSearchNotice(null)}
                className="text-[#5E5D59] hover:text-[#141413] font-bold text-xs cursor-pointer ml-2"
              >
                ✕
              </button>
            </div>
          )}

          {/* 4. Main Split Viewport */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            <div className="lg:col-span-8 flex flex-col space-y-3">
              <div className="bg-white border border-[#DEDCD1] shadow-2xs flex flex-col rounded-md overflow-hidden">
                <div className="p-3.5 border-b border-[#E2DFD5] flex flex-wrap items-center justify-between gap-y-1 bg-[#F0EEE6]/60">
                  <h3 className="text-xs font-bold text-[#141413] uppercase tracking-[0.08em] font-sans">
                    Interactive Satellite Hotspot Map &bull; All India Sovereign Grid
                  </h3>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] bg-[#FDF2EE] text-[#B85A3A] border border-[#EAC3B5] px-2.5 py-0.5 rounded-full font-mono font-semibold">
                      VIIRS + MODIS Unified Data
                    </span>
                  </div>
                </div>

                <div className="w-full h-[520px] sm:h-[600px] relative">
                  {gridQuery.error ? (
                    <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
                      <p className="text-xs font-bold text-red-600 uppercase">Map Loading Error</p>
                      <p className="text-xs text-slate-600 mt-1">{gridQuery.error.message}</p>
                    </div>
                  ) : (
                    <DashboardMap
                      cells={cells}
                      selectedCellId={selectedCell?.id}
                      authorizedDistrictId={
                        isDistrictScopedOfficer(currentUser) ? currentUser.districtId : null
                      }
                      onSelectCell={handleSelectCell}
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
            </div>

            <div className="lg:col-span-4 flex flex-col space-y-3">
              <IncidentDossier
                selectedCell={selectedCell}
                cells={cells}
                currentUser={currentUser}
                onSelectCellById={handleSelectCellById}
                onOpenDrawer={(incidentId) => {
                  setDrawerIncidentId(incidentId || null);
                  setDrawerOpen(true);
                }}
              />
            </div>
          </div>
        </main>

      {/* Incident Detections & Dispatch Drawer */}
      <IncidentDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setDrawerIncidentId(null);
        }}
        selectedCell={selectedCell}
        initialIncidentId={drawerIncidentId}
        currentUser={currentUser}
        onIncidentCreated={() => invalidateIncidents()}
        onIncidentUpdated={() => invalidateIncidents()}
      />
    </div>
  );
}
