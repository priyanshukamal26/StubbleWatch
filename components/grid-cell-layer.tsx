"use client";

// Grid Cell Layer for Leaflet Map
// Renders 50km true-km cells with ColorBrewer YlOrRd-7 severity fills.
// Architecture reference: docs/ARCHITECTURE.md §3
// Design reference: docs/FRONTEND_DESIGN.md §3.1, §4

import { useState } from "react";
import { Polygon, Tooltip } from "react-leaflet";
import { SEVERITY_HEX, severityToBucket } from "@/lib/severity";
import { normalizeDistrictId } from "@/lib/demo-baseline";
import type { PathOptions } from "leaflet";

export interface DashboardGridCell {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry: any;
  syncedAt?: string;
  satellite?: string;
  detectionCount: number;
  realFireCount?: number;
  maxFrp: number;
  severityScore: number;
  severityBucket?: number;
  centerLat?: number;
  centerLng?: number;
  isActive?: boolean;
  status?: string;
  district?: string;
  districtId?: string;
  city?: string;
  state?: string;
  locationLabel?: string;
  shortLabel?: string;
  subLabel?: string;
  parcelName?: string;
}

interface GridCellLayerProps {
  cells: DashboardGridCell[];
  selectedCellId?: string | null;
  authorizedDistrictId?: string | null;
  onSelectCell?: (cell: DashboardGridCell) => void;
}

export default function GridCellLayer({
  cells,
  selectedCellId,
  authorizedDistrictId,
  onSelectCell,
}: GridCellLayerProps) {
  const [hoveredCellId, setHoveredCellId] = useState<string | null>(null);

  if (!cells || cells.length === 0) {
    return null;
  }

  return (
    <>
      {cells.map((cell) => {
        // Extract polygon coordinates from GeoJSON Feature<Polygon>
        // GeoJSON uses [lng, lat], Leaflet uses [lat, lng]
        const rawCoords = cell.geometry?.geometry?.coordinates?.[0] || cell.geometry?.coordinates?.[0];
        if (!rawCoords || rawCoords.length === 0) {
          return null;
        }

        // Convert [lng, lat] to Leaflet's [lat, lng] format
        const positions: [number, number][] = rawCoords.map((coord: number[]) => [coord[1], coord[0]]);

        const isSelected = selectedCellId === cell.id;
        const isHovered = hoveredCellId === cell.id;
        const hasDetections = cell.detectionCount > 0;
        const cellDistNorm = normalizeDistrictId(cell.districtId || cell.district);
        const authDistNorm = authorizedDistrictId ? normalizeDistrictId(authorizedDistrictId) : null;
        const isOwnJurisdiction = Boolean(authDistNorm && cellDistNorm === authDistNorm);
        const isForeignRestricted = Boolean(authDistNorm && cellDistNorm !== authDistNorm);
        const bucket = cell.severityBucket ?? severityToBucket(cell.severityScore);
        const fillColor = hasDetections ? SEVERITY_HEX[bucket] : "transparent";

        // Styling based on state + visible RBAC district jurisdiction highlight
        let style: PathOptions;

        if (isSelected) {
          style = {
            color: "#000000", // crisp black tactical border
            weight: 2.5,
            fillColor: hasDetections ? fillColor : "#000000",
            fillOpacity: hasDetections ? 0.85 : 0.15,
          };
        } else if (isHovered) {
          style = {
            color: isOwnJurisdiction ? "#0F766E" : "#000000",
            weight: 1.8,
            fillColor: hasDetections ? fillColor : "rgba(0, 0, 0, 0.1)",
            fillOpacity: hasDetections ? 0.8 : 0.1,
          };
        } else if (isOwnJurisdiction) {
          style = {
            color: "#0F766E", // teal boundary outline highlights district officer jurisdiction
            weight: 2.2,
            fillColor: hasDetections ? fillColor : "#CCFBF1",
            fillOpacity: hasDetections ? 0.82 : 0.18,
          };
        } else if (hasDetections) {
          style = {
            color: isForeignRestricted ? "#94A3B8" : "#475569",
            weight: isForeignRestricted ? 0.9 : 1.2,
            fillColor,
            fillOpacity: isForeignRestricted ? 0.35 : 0.65,
          };
        } else {
          // Zero-detection cell: subtle neutral boundary, transparent fill
          style = {
            color: "#CBD5D5", // neutral-300
            weight: 0.6,
            fillColor: "transparent",
            fillOpacity: 0,
          };
        }

        return (
          <Polygon
            key={cell.id}
            positions={positions}
            pathOptions={style}
            eventHandlers={{
              click: () => onSelectCell?.(cell),
              mouseover: () => setHoveredCellId(cell.id),
              mouseout: () => setHoveredCellId(null),
            }}
          >
            <Tooltip sticky direction="top" opacity={0.96}>
              <div className="p-1.5 font-mono text-xs max-w-xs bg-white text-black shadow-md border border-black">
                <div className="font-bold flex items-center justify-between gap-3 border-b border-slate-300 pb-1">
                  <span className="tracking-wider">{cell.id.toUpperCase()}</span>
                  <span className="text-[10px] bg-black text-white px-1.5 py-0.2 font-semibold">
                    {cell.shortLabel || cell.district || "Sector"}
                  </span>
                </div>
                <div className="text-[10px] text-slate-600 mt-1 font-semibold">
                  {cell.locationLabel || (cell.centerLat && cell.centerLng ? `${cell.centerLat.toFixed(2)}°N, ${cell.centerLng.toFixed(2)}°E` : "")}
                </div>
                {authDistNorm && (
                  <div
                    className={`mt-1 px-1.5 py-0.5 text-[9px] font-bold uppercase border ${
                      isOwnJurisdiction
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : "bg-amber-50 text-amber-800 border-amber-300"
                    }`}
                  >
                    {isOwnJurisdiction
                      ? "✓ Authorized District Jurisdiction"
                      : "🔒 Foreign District (Read-Only)"}
                  </div>
                )}
                {cell.realFireCount && cell.realFireCount > 0 ? (
                  <div className="mt-1.5 pt-1 border-t border-slate-200 space-y-0.5 text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Active Fire Count:</span>
                      <span className="font-bold text-black">{cell.realFireCount} clusters</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Peak Thermal FRP:</span>
                      <span className="font-bold text-red-700">{cell.maxFrp.toFixed(1)} MW</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Classification:</span>
                      <span className="font-bold text-black">Tier {bucket + 1} of 7</span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-1.5 pt-1 border-t border-slate-200 text-[10px] text-slate-500 flex justify-between">
                    <span>Surveillance Baseline:</span>
                    <span className="font-semibold text-slate-700">Nominal ({cell.maxFrp.toFixed(1)} MW)</span>
                  </div>
                )}
              </div>
            </Tooltip>
          </Polygon>
        );
      })}
    </>
  );
}

