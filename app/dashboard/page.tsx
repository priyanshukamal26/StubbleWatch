"use client";

// StubbleWatch National Satellite Stubble Burning Monitoring & Administrative Dashboard
// SYLLABUS DEMONSTRATION:
// - Code Splitting: dynamic() import for Leaflet map (ssr: false)
// - Context API (useUser): Role & District RBAC without prop drilling
// - React Query + Custom Hooks (useGridData, useIncidents, useReports)
// - Zustand (useDashboardUiStore): lightweight UI selection & drawer state
// - Redux Toolkit (selectIncidentCountsByStatus): synchronized workflow counts
// - Performance Hooks: explicit useCallback + useMemo derived state

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useCallback } from "react";
import type { DashboardGridCell } from "@/components/grid-cell-layer";
import TopHeader from "@/components/top-header";
import KpiMetricsRow from "@/components/kpi-metrics-row";
import IncidentDossier from "@/components/incident-dossier";
import IncidentDrawer from "@/components/incident-drawer";
import ReportingView from "@/components/reporting-view";
import StatusFooter from "@/components/status-footer";
import SearchBar from "@/components/search-bar";
import type { GeocodeResult } from "@/lib/geocode";
import { isCentralAdmin, isDistrictScopedOfficer, isReadOnlyUser } from "@/lib/auth";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import { isWithinIndiaGrid } from "@/lib/gazetteer";
import { useUser } from "@/lib/user-context";
import { useDashboardUiStore } from "@/lib/ui-store";
import { useGridData } from "@/hooks/use-grid-data";
import { useIncidents } from "@/hooks/use-incidents";
import { useReports } from "@/hooks/use-reports";
import { useAppSelector } from "@/lib/store";
import { selectIncidentCountsByStatus } from "@/lib/incidents-slice";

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

  // Persist active demo session cookie once entered via Dashboard so /reports & /report links work seamlessly
  useEffect(() => {
    if (!isSignedOut && typeof document !== "undefined" && !document.cookie.includes("sw_session=")) {
      setUserKey(currentUserKey);
    }
  }, [isSignedOut, currentUserKey, setUserKey]);

  // 2. Ephemeral UI State (Zustand)
  const {
    activeTab,
    setActiveTab,
    selectedCellId,
    setSelectedCellId,
    isDrawerOpen,
    setDrawerOpen,
    searchTarget,
    setSearchTarget,
    searchNotice,
    setSearchNotice,
    districtFilter,
    setDistrictFilter,
  } = useDashboardUiStore();

  // 3. Server State via Custom Hooks & React Query
  const gridQuery = useGridData();
  const { invalidateIncidents } = useIncidents(currentUser.id);
  const reportsQuery = useReports(
    currentUser.id,
    isCentralAdmin(currentUser) ? districtFilter : currentUser.districtId
  );
  const reduxIncidentCounts = useAppSelector(selectIncidentCountsByStatus);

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
          reconciled: report.reconciled,
        };
      }

      if (isAdminOrObs && districtFilter !== "all") {
        const matched = report.districts.find(
          (d) => d.districtId === normalizeDistrictId(districtFilter)
        );
        if (matched) {
          return {
            activeCellCount: matched.activeSectors,
            totalCellCount: matched.totalSectors,
            totalDetections: matched.totalDetections,
            maxFrp: matched.maxFrp,
            peakDistrictName: `${matched.districtName}, ${matched.state}`,
            affectedDistrictsCount: matched.activeSectors > 0 ? 1 : 0,
            scopeLabel: `${matched.districtName} Filter`,
            incidentsSummary: {
              total: matched.incidentsTotal,
              pending: matched.incidentsPending,
              underReview: matched.incidentsUnderReview,
              resolved: matched.incidentsResolved,
            },
            reconciled: report.reconciled,
          };
        }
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
        reconciled: cs.reconciled,
      };
    }

    // Immediate client calculation while report query is still hydrating
    const scopedCells =
      !isAdminOrObs && currentUser.districtId
        ? cells.filter(
            (c) => normalizeDistrictId(c.districtId || c.district) === normalizeDistrictId(currentUser.districtId)
          )
        : districtFilter !== "all"
        ? cells.filter(
            (c) => normalizeDistrictId(c.districtId || c.district) === normalizeDistrictId(districtFilter)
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
      incidentsSummary: reduxIncidentCounts.total > 0 ? reduxIncidentCounts : undefined,
      reconciled: true,
    };
  }, [reportsQuery.data, currentUser, districtFilter, cells, selectedCell, reduxIncidentCounts]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 font-sans selection:bg-slate-900 selection:text-white">
      {/* 1. Administrative Header */}
      <TopHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        currentUserKey={currentUserKey}
        onSelectUserKey={setUserKey}
        locationLabel={
          selectedCell
            ? `${
                selectedCell.district
                  ? `${selectedCell.district}, ${selectedCell.state || "India"}`
                  : "National Map"
              }`
            : "National Monitoring Grid"
        }
        coordsLabel={
          selectedCell
            ? `${selectedCell.centerLat?.toFixed(4)}° N, ${selectedCell.centerLng?.toFixed(4)}° E`
            : "India"
        }
      />

      {activeTab === "verification" ? (
        <main className="flex-1 flex flex-col">
          <ReportingView
            cells={cells}
            selectedCell={selectedCell}
            currentUser={currentUser}
            onClose={() => setActiveTab("grid")}
            onSelectCell={handleSelectCell}
          />
        </main>
      ) : (
        <main className="flex-1 flex flex-col max-w-[1600px] w-full mx-auto p-3 sm:p-4 space-y-3">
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
            reconciled={kpiMetrics.reconciled}
          />

          {/* Visible RBAC Jurisdiction & Capability Banner */}
          <div
            className={`px-3.5 py-2 border rounded-xs text-[11px] font-sans flex flex-wrap items-center justify-between gap-2 ${
              isCentralAdmin(currentUser)
                ? "bg-blue-50 border-blue-200 text-blue-950"
                : isReadOnlyUser(currentUser)
                ? "bg-amber-50 border-amber-300 text-amber-950"
                : "bg-emerald-50 border-emerald-200 text-emerald-950"
            }`}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-bold uppercase text-[10px] px-1.5 py-0.5 rounded-xs bg-white border border-current/20">
                {currentUser.role === "central_admin"
                  ? "CENTRAL COMMAND"
                  : currentUser.role === "admin"
                  ? "REGIONAL ADMIN"
                  : currentUser.role === "observer"
                  ? "PUBLIC OBSERVER • READ-ONLY"
                  : isReadOnlyUser(currentUser)
                  ? "UNASSIGNED OFFICER • READ-ONLY"
                  : `DISTRICT LOCK: ${currentUser.districtName?.toUpperCase()}`}
              </span>
              <span>
                {isCentralAdmin(currentUser)
                  ? `${currentUser.name}: All-India oversight active — dispatch across any sector, transition statuses, and reopen Resolved audits.`
                  : isReadOnlyUser(currentUser)
                  ? `${currentUser.name}: National telemetry & audit history visible in strict Read-Only mode (dispatch, transitions & FIRMS sync return HTTP 403).`
                  : `${currentUser.name}: Scoped strictly to ${currentUser.districtName}, ${currentUser.state}. Foreign sectors show on map for context but are read-only locked (SEC-1).`}
              </span>
            </div>
            {isDistrictScopedOfficer(currentUser) && currentUser.districtName && (
              <button
                type="button"
                onClick={() => {
                  const ownCell =
                    cells.find(
                      (c) =>
                        c.district?.toLowerCase() === currentUser.districtName?.toLowerCase() &&
                        c.detectionCount > 0
                    ) ||
                    cells.find(
                      (c) => c.district?.toLowerCase() === currentUser.districtName?.toLowerCase()
                    );
                  if (ownCell) setSelectedCellId(ownCell.id);
                }}
                className="font-semibold underline cursor-pointer hover:text-black"
              >
                Focus {currentUser.districtName} Sector &rarr;
              </button>
            )}
          </div>

          {/* 3. Search Bar + Central Admin District Filter + Reports Reconciliation Link */}
          <div className="flex flex-wrap items-center gap-3 bg-white border border-slate-300 p-2 text-xs shadow-2xs rounded-xs">
            <span className="text-xs text-slate-700 font-semibold uppercase tracking-wide whitespace-nowrap pl-1">
              Search Location:
            </span>
            <div className="flex-1 min-w-[240px]">
              <SearchBar onLocationFound={handleLocationFound} className="w-full" />
            </div>

            {isCentralAdmin(currentUser) && reportsQuery.data?.districts && (
              <div className="flex items-center gap-2">
                <label htmlFor="central-dist-filter" className="text-[11px] font-semibold text-slate-600">
                  Scope:
                </label>
                <select
                  id="central-dist-filter"
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  className="border border-slate-300 rounded-xs px-2 py-1.5 text-xs bg-white text-slate-900 font-medium max-w-[260px]"
                >
                  <option value="all">
                    All India ({reportsQuery.data.districts.length} districts)
                  </option>
                  {reportsQuery.data.districts.map((d) => (
                    <option key={d.districtId} value={d.districtId}>
                      {d.districtName} ({d.totalDetections} det &bull; {d.incidentsTotal} cases)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Link
              href={
                !isCentralAdmin(currentUser) && currentUser.districtId
                  ? `/reports/${currentUser.districtId}`
                  : "/reports"
              }
              className="px-3 py-1.5 text-[11px] font-semibold bg-[#EEF9F8] text-[#1F7A74] border border-[#A9E1DD] hover:bg-[#D4F0EE] rounded-xs transition-colors whitespace-nowrap"
            >
              View Reconciled Report ({reportsQuery.data?.source || "sync"}) &rarr;
            </Link>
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

          {/* 4. Main Split Viewport */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div className="lg:col-span-8 flex flex-col space-y-3">
              <div className="bg-white border border-slate-300 shadow-2xs flex flex-col rounded-xs overflow-hidden">
                <div className="p-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-y-1 bg-white">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide font-sans">
                      Interactive Satellite Hotspot Map &bull; All India Sovereign Grid
                    </h3>
                    <div className="text-[11px] text-slate-500 font-sans">
                      {selectedCell?.subLabel ||
                        "National observation baseline clipped to official Survey of India boundary"}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] bg-[#EEF9F8] text-[#1F7A74] border border-[#A9E1DD] px-2 py-1 rounded-xs font-mono font-semibold">
                      VIIRS + MODIS Unified
                    </span>
                    <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 px-2 py-1 rounded-xs font-mono">
                      {cells.length} Sectors &bull; {gridQuery.data?.source || "loading"}
                    </div>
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
                onOpenReportView={() => setActiveTab("verification")}
                onSelectCellById={handleSelectCellById}
              />
            </div>
          </div>
        </main>
      )}

      {/* Incident Detections & Dispatch Drawer */}
      <IncidentDrawer
        isOpen={isDrawerOpen}
        onClose={() => setDrawerOpen(false)}
        selectedCell={selectedCell}
        currentUser={currentUser}
        onIncidentCreated={() => invalidateIncidents()}
        onIncidentUpdated={() => invalidateIncidents()}
      />

      <StatusFooter />
    </div>
  );
}
