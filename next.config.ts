import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Prevent react-leaflet@5 MapContainer.remove() stale-context crash under React 19 Strict Mode in dev
  reactStrictMode: false,
  serverExternalPackages: [
    "ws",
    "bufferutil",
    "utf-8-validate",
    "@neondatabase/serverless",
    "@prisma/adapter-neon",
    "@prisma/client",
  ],
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
