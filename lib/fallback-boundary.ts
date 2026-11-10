// Fallback Bounding Box for North India ROI
// Universal client/server constant for Error Matrix Scenario 5 (ARCHITECTURE §11)
// Used when india-boundary.geojson fails to load over the network.

import type { FeatureCollection, Polygon } from "geojson";

export const FALLBACK_BBOX_GEOJSON: FeatureCollection<Polygon> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "North India Conservative ROI Bounding Box (Degraded Fallback)" },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [72.5, 26.5],
            [81.5, 26.5],
            [81.5, 33.5],
            [72.5, 33.5],
            [72.5, 26.5],
          ],
        ],
      },
    },
  ],
};

