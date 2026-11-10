"use client";

// Dashboard Leaflet Map Component
// Renders the 50km severity grid layer and Survey of India boundary.
// Architecture reference: docs/ARCHITECTURE.md §3, §8
// Spec reference: docs/SPEC.md FR-3, FR-4

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import GridCellLayer, { DashboardGridCell } from "./grid-cell-layer";
import { FALLBACK_BBOX_GEOJSON } from "@/lib/fallback-boundary";
import type { PathOptions } from "leaflet";
import type { GeoJsonObject } from "geojson";

// North India default view center [lat, lng] — covers Punjab, Haryana, Delhi NCR
const NORTH_INDIA_CENTER: [number, number] = [30.2, 76.5];
const DEFAULT_ZOOM = 7;

// Helper component that programmatically pans the map when search target changes (SPEC FR-6)
function MapFlyTo({ target }: { target: { lat: number; lng: number } | null | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (target?.lat != null && target?.lng != null) {
      map.flyTo([target.lat, target.lng], 9, { duration: 1.2 });
    }
  }, [target?.lat, target?.lng, map]);
  return null;
}

// Tactical Map Zoom & Recenter Controls matching the screenshot UI
function CustomMapControls() {
  const map = useMap();
  return (
    <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1 font-mono text-xs shadow-xs">
      <button
        type="button"
        title="Zoom In"
        onClick={() => map.zoomIn()}
        className="h-6 w-6 bg-white/95 border border-black flex items-center justify-center font-bold text-black hover:bg-black hover:text-white transition-colors cursor-pointer text-xs"
      >
        +
      </button>
      <button
        type="button"
        title="Zoom Out"
        onClick={() => map.zoomOut()}
        className="h-6 w-6 bg-white/95 border border-black flex items-center justify-center font-bold text-black hover:bg-black hover:text-white transition-colors cursor-pointer text-xs"
      >
        -
      </button>
      <button
        type="button"
        title="Reset North India Scope"
        onClick={() => map.setView(NORTH_INDIA_CENTER, DEFAULT_ZOOM)}
        className="h-6 w-6 bg-white/95 border border-black flex items-center justify-center font-bold text-black hover:bg-black hover:text-white transition-colors cursor-pointer text-[10px]"
      >
        ⛶
      </button>
    </div>
  );
}

interface DashboardMapProps {
  cells: DashboardGridCell[];
  selectedCellId?: string | null;
  onSelectCell?: (cell: DashboardGridCell) => void;
  searchTarget?: { lat: number; lng: number; displayName?: string } | null;
  className?: string;
  telemetryMode?: boolean;
  targetCellLabel?: string;
  satellitePassCode?: string;
}

export default function DashboardMap({
  cells,
  selectedCellId,
  onSelectCell,
  searchTarget,
  className = "w-full h-full",
  telemetryMode = false,
  targetCellLabel = "GRID-91",
  satellitePassCode = "N-20_ASC",
}: DashboardMapProps) {
  const [boundaryGeoJson, setBoundaryGeoJson] = useState<GeoJsonObject | null>(null);
  const [isBoundaryDegraded, setIsBoundaryDegraded] = useState(false);

  // Load official India sovereign boundary outline on mount (Error Matrix Scenario 5)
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
        console.warn("Could not load official India boundary outline. Falling back to ROI bounding box (degraded):", err);
        setBoundaryGeoJson(FALLBACK_BBOX_GEOJSON);
        setIsBoundaryDegraded(true);
      });
  }, []);

  const boundaryStyle: PathOptions = {
    color: "#1F7A74", // brand teal sovereign boundary outline
    weight: 2,
    dashArray: "4, 4",
    fillColor: "transparent",
    fillOpacity: 0,
    interactive: false,
  };

  const selectedCell = cells.find((c) => c.id === selectedCellId);

  return (
    <div className={`relative ${className} bg-[#f5f5f5]`}>
      <MapContainer
        center={NORTH_INDIA_CENTER}
        zoom={DEFAULT_ZOOM}
        minZoom={5}
        maxZoom={12}
        zoomControl={false}
        attributionControl={false}
        className="w-full h-full z-0 overflow-hidden"
      >
        {/* Esri World Light Gray Base: 100% Free, NO API KEY required, Zero Watermark (Replaces watermarked Carto tiles) */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxZoom={16}
        />

        {/* Tactical Map Zoom Controls (Top-right) */}
        <CustomMapControls />

        {/* Official India Sovereign Boundary Layer */}
        {boundaryGeoJson && (
          <GeoJSON
            key={isBoundaryDegraded ? "degraded-boundary" : "official-boundary"}
            data={boundaryGeoJson}
            style={boundaryStyle}
          />
        )}

        {/* 50km True-km Grid Cell Layer with Severity Fills */}
        <GridCellLayer
          cells={cells}
          selectedCellId={selectedCellId}
          onSelectCell={onSelectCell}
        />

        {/* Target Reticle concentric circles on the active cell (Screenshot 1 & 2) */}
        {selectedCell && selectedCell.centerLat && selectedCell.centerLng && (
          <>
            <CircleMarker
              center={[selectedCell.centerLat, selectedCell.centerLng]}
              radius={22}
              pathOptions={{
                color: "#000000",
                weight: 1.5,
                dashArray: "3, 3",
                fillColor: "transparent",
                fillOpacity: 0,
                interactive: false,
              }}
            />
            <CircleMarker
              center={[selectedCell.centerLat, selectedCell.centerLng]}
              radius={10}
              pathOptions={{
                color: "#000000",
                weight: 1.5,
                fillColor: "#000000",
                fillOpacity: 0.15,
                interactive: false,
              }}
            />
            <CircleMarker
              center={[selectedCell.centerLat, selectedCell.centerLng]}
              radius={2}
              pathOptions={{
                color: "#b10026",
                weight: 2,
                fillColor: "#b10026",
                fillOpacity: 1,
                interactive: false,
              }}
            />
          </>
        )}

        {/* Programmatic Pan/Zoom to Searched Location (SPEC FR-6) */}
        <MapFlyTo target={searchTarget} />

        {/* Searched Location Marker & Highlight */}
        {searchTarget && (
          <CircleMarker
            center={[searchTarget.lat, searchTarget.lng]}
            radius={8}
            pathOptions={{
              color: "#000000",
              fillColor: "#1F7A74",
              fillOpacity: 0.9,
              weight: 2,
            }}
          >
            <Popup>
              <div className="p-1 font-mono text-xs">
                <span className="font-bold text-black block">Searched Location</span>
                <span className="text-slate-600 block text-[11px] mt-0.5">
                  {searchTarget.displayName || `${searchTarget.lat.toFixed(4)}, ${searchTarget.lng.toFixed(4)}`}
                </span>
              </div>
            </Popup>
          </CircleMarker>
        )}
      </MapContainer>

      {/* Top-left: SURVEILLANCE HUD Overlay Box (Screenshot 1 & 2) */}
      {!telemetryMode ? (
        <div className="absolute top-3 left-3 z-[1000] bg-white/95 border border-black p-2 font-mono text-[9px] sm:text-[10px] space-y-0.5 shadow-xs pointer-events-none">
          <div className="font-bold border-b border-black pb-0.5 mb-1 tracking-wider text-black">
            SURVEILLANCE HUD
          </div>
          <div className="flex justify-between gap-3 text-slate-700">
            <span>ORBIT_TRACK:</span>
            <span className="font-semibold text-black">{satellitePassCode}</span>
          </div>
          <div className="flex justify-between gap-3 text-slate-700">
            <span>SWATH_WIDTH:</span>
            <span className="font-semibold text-black">3,040 KM</span>
          </div>
          <div className="flex justify-between gap-3 text-slate-700">
            <span>NADIR_ZENITH:</span>
            <span className="font-semibold text-black">21.4°</span>
          </div>
          <div className="flex justify-between gap-3 text-slate-700">
            <span>CLOUD_ATTEN:</span>
            <span className="font-semibold text-black">0.02% [CLEAR]</span>
          </div>
        </div>
      ) : (
        /* Screenshot 2 Telemetry Overlay */
        <div className="absolute top-3 left-3 z-[1000] bg-white/95 border border-black px-2.5 py-1.5 font-mono text-xs shadow-xs pointer-events-none flex items-center gap-2">
          <span className="h-2 w-2 bg-black animate-pulse"></span>
          <span className="font-bold tracking-wider text-black">
            TARGET: {targetCellLabel} [ACTIVE_CLUSTER]
          </span>
        </div>
      )}

      {/* Boundary Fallback Indicator (Error Matrix Scenario 5) */}
      {isBoundaryDegraded && (
        <div className="absolute top-3 left-40 z-[1000] bg-black text-white px-2 py-0.5 font-mono text-[10px] border border-black flex items-center gap-1.5">
          <span>⚠️</span>
          <span>ROI BOUNDING BOX ACTIVE [SOI OFFLINE]</span>
        </div>
      )}

      {/* Bottom-left: FIG 1.1 - FIRE RADIATIVE POWER (FRP SCALE) (Screenshot 1 & 2) */}
      <div className="absolute bottom-2.5 left-2.5 z-[1000] bg-white/95 border border-black p-1.5 font-mono text-[9px] shadow-xs pointer-events-none">
        <div className="font-bold text-[8px] uppercase tracking-wider mb-0.5 text-black">
          FIG 1.1 - FIRE RADIATIVE POWER (FRP SCALE)
        </div>
        <div className="flex items-center gap-1">
          <div className="flex h-3 border border-black">
            <span className="w-5 bg-[#ffffb2] text-[8px] text-center font-bold text-black flex items-center justify-center">
              0
            </span>
            <span className="w-5 bg-[#feb24c] text-[8px] text-center font-bold text-black flex items-center justify-center">
              10
            </span>
            <span className="w-5 bg-[#fd8d3c] text-[8px] text-center font-bold text-white flex items-center justify-center">
              20
            </span>
            <span className="w-8 bg-[#b10026] text-[8px] text-center font-bold text-white flex items-center justify-center">
              &gt;35 MW
            </span>
          </div>
        </div>
      </div>

      {/* Bottom-right: Graphic Distance Scale 1:250,000 (Screenshot 1) */}
      <div className="absolute bottom-2.5 right-2.5 z-[1000] bg-white/95 border border-black px-1.5 py-1 font-mono text-[8px] flex items-center gap-2 shadow-xs pointer-events-none">
        <div className="flex items-center gap-1">
          <div className="h-2 w-10 border border-black flex">
            <div className="w-5 h-full bg-black"></div>
            <div className="w-5 h-full bg-white"></div>
          </div>
          <span className="font-semibold text-black">0</span>
          <span className="font-semibold text-black">10 KM</span>
          <span className="font-semibold text-black">20 KM</span>
        </div>
        <div className="border-l border-black pl-1.5 text-slate-600 font-semibold">
          SCALE 1:250,000
        </div>
      </div>
    </div>
  );
}
