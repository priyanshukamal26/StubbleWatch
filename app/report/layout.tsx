// SYLLABUS: Metadata API (Next.js Unit V)
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ground Verification Workbench",
  description:
    "Ground telemetry verification and officer dispatch status progression view.",
};

export default function ReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
