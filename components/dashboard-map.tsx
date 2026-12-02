"use client";

// Dashboard Leaflet Map Component
// Renders the national grid with severity fills and official Survey of India boundary.
// Architecture reference: docs/ARCHITECTURE.md §3, §8
// Spec reference: docs/SPEC.md FR-3, FR-4

import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { TileLayer, GeoJSON, useMap, CircleMarker, Popup } from "react-leaflet";
import { LeafletContext, createLeafletContext } from "@react-leaflet/core";
import { Map as LeafletMap, type PathOptions } from "leaflet";
import "leaflet/dist/leaflet.css";
import GridCellLayer, { DashboardGridCell } from "./grid-cell-layer";
import { FALLBACK_BBOX_GEOJSON } from "@/lib/fallback-boundary";
import type { GeoJsonObject } from "geojson";

// All-India default view center [lat, lng]
const INDIA_CENTER: [number, number] = [22.8, 79.5];
const DEFAULT_ZOOM = 5;

// Helper component that programmatically pans the map when search target changes (SPEC FR-6)
function MapFlyTo({ target }: { target: { lat: number; lng: number } | null | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (target?.lat != null && target?.lng != null) {
      map.flyTo([target.lat, target.lng], 8, { duration: 1.2 });
    }
  }, [target?.lat, target?.lng, map]);
  return null;
}

// Clean administrative map controls
function CustomMapControls() {
  const map = useMap();
  return (
    <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1 font-mono text-xs shadow-xs">
      <button
        type="button"
        title="Zoom In"
        onClick={() => map.zoomIn()}
        className="h-7 w-7 bg-white border border-slate-300 rounded-xs flex items-center justify-center font-bold text-slate-800 hover:bg-slate-100 hover:text-black transition-colors cursor-pointer text-sm"
      >
        +
      </button>
      <button
        type="button"
        title="Zoom Out"
        onClick={() => map.zoomOut()}
        className="h-7 w-7 bg-white border border-slate-300 rounded-xs flex items-center justify-center font-bold text-slate-800 hover:bg-slate-100 hover:text-black transition-colors cursor-pointer text-sm"
      >
        -
      </button>
      <button
        type="button"
        title="Reset All-India View"
        onClick={() => map.setView(INDIA_CENTER, DEFAULT_ZOOM)}
        className="h-7 w-7 bg-white border border-slate-300 rounded-xs flex items-center justify-center font-bold text-slate-800 hover:bg-slate-100 hover:text-black transition-colors cursor-pointer text-xs"
      >
        🇮🇳
      </button>
    </div>
  );
}

interface DashboardMapProps {
  cells: DashboardGridCell[];
  selectedCellId?: string | null;
  authorizedDistrictId?: string | null;
  onSelectCell?: (cell: DashboardGridCell) => void;
  searchTarget?: { lat: number; lng: number; displayName?: string } | null;
  className?: string;
  telemetryMode?: boolean;
  targetCellLabel?: string;
}

const subscribeNoop = () => () => {};

/**
 * React 19 / Next.js 16 <Activity>-safe Leaflet container.
 * Creates an isolated child DOM node on ref attach and tears it down completely
 * on ref detach so route caching / <Activity> hide-show never triggers
 * "Map container is being reused by another instance".
 */
function SafeMapContainer({
  center,
  zoom,
  minZoom,
  maxZoom,
  className,
  children,
}: {
  center: [number, number];
  zoom: number;
  minZoom: number;
  maxZoom: number;
  className?: string;
  children: ReactNode;
}) {
  const [context, setContext] = useState<ReturnType<typeof createLeafletContext> | null>(null);

  const hostRef = useCallback(
    (host: HTMLDivElement | null) => {
      if (!host) return;

      const mapDiv = document.createElement("div");
      mapDiv.className = "w-full h-full";
      host.appendChild(mapDiv);

      const map = new LeafletMap(mapDiv, {
        center,
        zoom,
        minZoom,
        maxZoom,
        zoomControl: false,
        attributionControl: false,
      });
      map.setView(center, zoom);
      setContext(createLeafletContext(map));

      return () => {
        setContext(null);
        try {
          map.remove();
        } catch {
          // Ignore if already detached
        }
        mapDiv.remove();
      };
    },
    // Center/zoom/bounds are static map initialization constants
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div ref={hostRef} className={className}>
      {context ? (
        <LeafletContext.Provider value={context}>{children}</LeafletContext.Provider>
      ) : null}
    </div>
  );
}

export default function DashboardMap({
  cells,
  selectedCellId,
  authorizedDistrictId = null,
  onSelectCell,
  searchTarget,
  className = "w-full h-full",
  telemetryMode = false,
  targetCellLabel = "Selected Sector",
}: DashboardMapProps) {
  // React 19 hydration-safe client mount check without setState inside useEffect
  const isMounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const [boundaryGeoJson, setBoundaryGeoJson] = useState<GeoJsonObject | null>(null);
  const [isBoundaryDegraded, setIsBoundaryDegraded] = useState(false);

  // Load official Survey of India boundary outline on mount
  useEffect(() => {
    fetch("/data/india-boundary.geojson")
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("Failed to load boundary GeoJSON");
      })
      .then((data) => {
        setBoundaryGeoJson(data);
        setIsBoundaryDegraded(false);
      })
      .catch((err) => {
        console.warn("Could not load official India boundary outline. Falling back:", err);
        setBoundaryGeoJson(FALLBACK_BBOX_GEOJSON);
        setIsBoundaryDegraded(true);
      });
  }, []);

  if (!isMounted) {
    return (
      <div className={`relative ${className} bg-[#f8fafc] flex flex-col items-center justify-center p-8 text-center font-sans`}>
        <div className="h-7 w-7 border-2 border-slate-900 border-t-transparent animate-spin mb-2 rounded-full" />
        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Initializing Map Viewport...
        </span>
        <span className="text-[11px] text-slate-500 mt-0.5">
          Survey of India Sovereign Boundary Baseline
        </span>
      </div>
    );
  }

  const boundaryStyle: PathOptions = {
    color: "#0f766e", // Teal sovereign border
    weight: 2,
    dashArray: "4, 4",
    fillColor: "transparent",
    fillOpacity: 0,
    interactive: false,
  };

  const selectedCell = cells.find((c) => c.id === selectedCellId);

  return (
    <div className={`relative ${className} bg-[#f8fafc]`}>
      <SafeMapContainer
        center={INDIA_CENTER}
        zoom={DEFAULT_ZOOM}
        minZoom={4}
        maxZoom={12}
        className="w-full h-full z-0 overflow-hidden"
      >
        {/* Esri World Light Gray Base: 100% Free, NO API KEY required */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxZoom={16}
        />

        {/* Map Zoom Controls (Top-right) */}
        <CustomMapControls />

        {/* Official Survey of India Boundary Outline */}
        {boundaryGeoJson && (
          <GeoJSON
            key={isBoundaryDegraded ? "degraded-boundary" : "official-boundary"}
            data={boundaryGeoJson}
            style={boundaryStyle}
          />
        )}

        {/* Grid Cell Layer with Severity Fills */}
        <GridCellLayer
          cells={cells}
          selectedCellId={selectedCellId}
          authorizedDistrictId={authorizedDistrictId}
          onSelectCell={onSelectCell}
        />

        {/* Target Reticle on the active selected cell */}
        {selectedCell && selectedCell.centerLat && selectedCell.centerLng && (
          <>
            <CircleMarker
              center={[selectedCell.centerLat, selectedCell.centerLng]}
              radius={20}
              pathOptions={{
                color: "#1e293b",
                weight: 1.5,
                dashArray: "3, 3",
                fillColor: "transparent",
                fillOpacity: 0,
                interactive: false,
              }}
            />
            <CircleMarker
              center={[selectedCell.centerLat, selectedCell.centerLng]}
              radius={3}
              pathOptions={{
                color: "#b91c1c",
                weight: 2,
                fillColor: "#b91c1c",
                fillOpacity: 1,
                interactive: false,
              }}
            />
          </>
        )}

        {/* Programmatic Pan/Zoom to Searched Location */}
        <MapFlyTo target={searchTarget} />

        {/* Searched Location Marker */}
        {searchTarget && (
          <CircleMarker
            center={[searchTarget.lat, searchTarget.lng]}
            radius={8}
            pathOptions={{
              color: "#0f766e",
              fillColor: "#14b8a6",
              fillOpacity: 0.9,
              weight: 2,
            }}
          >
            <Popup>
              <div className="p-1 font-sans text-xs">
                <span className="font-bold text-slate-900 block">Searched Location</span>
                <span className="text-slate-600 block text-[11px] mt-0.5">
                  {searchTarget.displayName || `${searchTarget.lat.toFixed(4)}, ${searchTarget.lng.toFixed(4)}`}
                </span>
              </div>
            </Popup>
          </CircleMarker>
        )}
      </SafeMapContainer>

      {/* Clean Active Target Badge */}
      {telemetryMode ? (
        <div className="absolute top-3 left-3 z-[1000] bg-[#FAF9F5]/95 border border-[#DEDCD1] px-3 py-1.5 font-sans text-xs shadow-xs rounded-md pointer-events-none flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-red-600 animate-ping"></span>
          <span className="font-semibold text-[#141413]">
            {targetCellLabel}
          </span>
        </div>
      ) : selectedCell ? (
        <div className="absolute top-3 left-3 z-[1000] bg-[#FAF9F5]/95 border border-[#DEDCD1] px-3 py-1.5 font-sans text-xs shadow-xs rounded-md pointer-events-none flex items-center gap-2">
          <span className="text-[#87867F] text-[11px]">Selected:</span>
          <span className="font-semibold text-[#141413]">
            {selectedCell.locationLabel || selectedCell.district || selectedCell.id.toUpperCase()}
          </span>
        </div>
      ) : null}

      {/* Clean Severity Legend on Bottom-Left */}
      <div className="absolute bottom-3 left-3 z-[1000] bg-[#FAF9F5]/95 border border-[#DEDCD1] p-2 font-sans text-[11px] shadow-xs rounded-md pointer-events-none">
        <div className="font-semibold text-[#5E5D59] text-[10px] uppercase tracking-[0.08em] mb-1">
          Fire Radiative Power (MW)
        </div>
        <div className="flex items-center gap-1 font-mono text-[9px]">
          <span className="px-1.5 py-0.5 bg-[#ffffb2] text-[#141413] font-bold border border-[#E2DFD5]">
            0-10
          </span>
          <span className="px-1.5 py-0.5 bg-[#feb24c] text-[#141413] font-bold border border-[#E2DFD5]">
            10-20
          </span>
          <span className="px-1.5 py-0.5 bg-[#fd8d3c] text-white font-bold">
            20-30
          </span>
          <span className="px-1.5 py-0.5 bg-[#b10026] text-white font-bold">
            &gt;35 MW
          </span>
        </div>
      </div>
    </div>
  );
}
