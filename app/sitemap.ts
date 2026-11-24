// SYLLABUS: Performance & SEO -> Metadata File Convention (sitemap.ts)
import type { MetadataRoute } from "next";
import { CANONICAL_DISTRICTS } from "@/lib/demo-baseline";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/dashboard`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${baseUrl}/reports`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${baseUrl}/login`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const districtRoutes: MetadataRoute.Sitemap = CANONICAL_DISTRICTS.slice(0, 5).map((d) => ({
    url: `${baseUrl}/reports/${d.id}`,
    changeFrequency: "hourly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...districtRoutes];
}
