// SYLLABUS: Metadata API & Nested Layouts (Next.js Unit I & V)
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live Monitoring Dashboard",
  description:
    "Interactive All-India unified multi-satellite (VIIRS NOAA-20 + NOAA-21 + MODIS) fire surveillance grid and district-scoped incident dispatch.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
