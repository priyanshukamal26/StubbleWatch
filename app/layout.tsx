// SYLLABUS: Routing & Metadata API (Next.js Unit I & V)
// Root Server Layout hosting global theme, SEO Metadata API, and unified Client Providers.

import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || "http://localhost:3000"),
  title: {
    default: "StubbleWatch — Satellite Crop Burning & District Incident Dashboard",
    template: "%s | StubbleWatch",
  },
  description:
    "District-officer administrative dashboard turning NASA FIRMS satellite thermal detections over India into an assignable, auditable incident workflow.",
  keywords: [
    "StubbleWatch",
    "NASA FIRMS",
    "Crop Residue Burning",
    "Satellite Fire Monitoring",
    "District Enforcement",
    "Next.js",
  ],
  openGraph: {
    title: "StubbleWatch — Satellite Crop Burning Surveillance",
    description:
      "Real-time India-clipped satellite fire grid and district-scoped enforcement workflow.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
