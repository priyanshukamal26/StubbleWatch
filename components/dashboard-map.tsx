"use client";

// Dashboard Leaflet Map Component
// Renders the 50km severity grid layer and Survey of India boundary.
// Architecture reference: docs/ARCHITECTURE.md §3, §8
// Spec reference: docs/SPEC.md FR-3, FR-4

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, ZoomControl, useMap, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import GridCellLayer, { DashboardGridCell } from "./grid-cell-layer";
import { SEVERITY_HEX } from "@/lib/severity";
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

interface DashboardMapProps {
  cells: DashboardGridCell[];
  selectedCellId?: string | null;
  onSelectCell?: (cell: DashboardGridCell) => void;
  searchTarget?: { lat: number; lng: number; displayName?: string } | null;
  className?: string;
}

export default function DashboardMap({
  cells,
  selectedCellId,
  onSelectCell,
  searchTarget,
  className = "w-full h-full",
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
    color: "#1F7A74", // brand-600 outline
    weight: 2,
    dashArray: "4, 4",
    fillColor: "transparent",
    fillOpacity: 0,
    interactive: false,
  };

  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={NORTH_INDIA_CENTER}
        zoom={DEFAULT_ZOOM}
        minZoom={5}
        maxZoom={12}
        zoomControl={false}
        className="w-full h-full z-0 rounded-lg overflow-hidden"
      >
        {/* Carto Positron clean light basemap */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />

        {/* Zoom Control at top-right */}
        <ZoomControl position="topright" />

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

        {/* Programmatic Pan/Zoom to Searched Location (SPEC FR-6) */}
        <MapFlyTo target={searchTarget} />

        {/* Searched Location Marker & Highlight */}
        {searchTarget && (
          <CircleMarker
            center={[searchTarget.lat, searchTarget.lng]}
            radius={8}
            pathOptions={{
              color: "#1F7A74",
              fillColor: "#2D9A93",
              fillOpacity: 0.9,
              weight: 3,
            }}
          >
            <Popup>
              <div className="p-1 font-sans text-xs">
                <span className="font-semibold text-slate-900 block">Searched Location</span>
                <span className="text-slate-600 block text-[11px] mt-0.5">
                  {searchTarget.displayName || `${searchTarget.lat.toFixed(4)}, ${searchTarget.lng.toFixed(4)}`}
                </span>
              </div>
            </Popup>
          </CircleMarker>
        )}
      </MapContainer>

      {/* Boundary Fallback Indicator (Error Matrix Scenario 5) */}
      {isBoundaryDegraded && (
        <div className="absolute top-3 left-3 z-[1000] rounded bg-amber-600/90 text-white px-2.5 py-1 text-[11px] font-medium shadow-md backdrop-blur-sm flex items-center gap-1.5 border border-amber-700">
          <span>⚠️</span>
          <span>Degraded: Sovereign boundary offline, ROI bounding box active</span>
        </div>
      )}

      {/* Floating Severity Legend (FRONTEND_DESIGN §3.1 ColorBrewer YlOrRd-7) */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-md shadow-md p-2.5 text-xs text-slate-800">
        <div className="font-semibold text-slate-900 mb-1.5 flex items-center justify-between gap-4">
          <span>Fire Severity Tier</span>
          <span className="font-mono text-[10px] text-slate-500">50km cells</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-500">Low</span>
          <div className="flex gap-0.5">
            {SEVERITY_HEX.map((hex, index) => (
              <div
                key={index}
                className="w-4 h-3.5 rounded-[2px] border border-black/10"
                style={{ backgroundColor: hex }}
                title={`Tier ${index + 1} (${index === 0 ? "Minimal" : index === 6 ? "Critical >20MW FRP" : "Moderate"})`}
              />
            ))}
          </div>
          <span className="text-[10px] text-slate-500">High</span>
        </div>
      </div>
    </div>
  );
}

