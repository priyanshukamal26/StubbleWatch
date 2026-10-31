import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StubbleWatch — Satellite Fire Monitoring Dashboard",
  description: "District-officer dashboard for NASA FIRMS satellite fire detections over North India",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
