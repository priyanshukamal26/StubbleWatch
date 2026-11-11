"use client";

// Grid Cell Layer for Leaflet Map
// Renders 50km true-km cells with ColorBrewer YlOrRd-7 severity fills.
// Architecture reference: docs/ARCHITECTURE.md §3
// Design reference: docs/FRONTEND_DESIGN.md §3.1, §4

import { useState } from "react";
import { Polygon, Tooltip } from "react-leaflet";
import { SEVERITY_HEX, severityToBucket } from "@/lib/severity";
import type { PathOptions } from "leaflet";

export interface DashboardGridCell {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry: any;
  passTimestamp?: string;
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
}

interface GridCellLayerProps {
  cells: DashboardGridCell[];
  selectedCellId?: string | null;
  onSelectCell?: (cell: DashboardGridCell) => void;
}

export default function GridCellLayer({
  cells,
  selectedCellId,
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
        const bucket = cell.severityBucket ?? severityToBucket(cell.severityScore);
        const fillColor = hasDetections ? SEVERITY_HEX[bucket] : "transparent";

        // Styling based on state (FRONTEND_DESIGN §4 Grid Cells)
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
            color: "#000000",
            weight: 1.5,
            fillColor: hasDetections ? fillColor : "rgba(0, 0, 0, 0.1)",
            fillOpacity: hasDetections ? 0.8 : 0.1,
          };
        } else if (hasDetections) {
          style = {
            color: "#475569", // slate-600
            weight: 1.2,
            fillColor,
            fillOpacity: 0.65,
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
            <Tooltip sticky direction="top" opacity={0.95}>
              <div className="p-1 font-sans text-xs">
                <div className="font-semibold text-slate-900">Cell: {cell.id}</div>
                {hasDetections ? (
                  <div className="mt-1 space-y-0.5 text-slate-700">
                    <div>Fires: <span className="font-mono font-medium">{cell.detectionCount}</span></div>
                    <div>Max FRP: <span className="font-mono font-medium">{cell.maxFrp.toFixed(1)} MW</span></div>
                    <div>Severity: <span className="font-mono font-medium">{(cell.severityScore * 100).toFixed(0)}%</span> (Tier {bucket + 1}/7)</div>
                  </div>
                ) : (
                  <div className="mt-0.5 text-slate-500 italic">No fires detected</div>
                )}
              </div>
            </Tooltip>
          </Polygon>
        );
      })}
    </>
  );
}

