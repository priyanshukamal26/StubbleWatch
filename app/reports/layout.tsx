// SYLLABUS: Nested Layouts, Metadata API, & Parallel Routes (Next.js Unit I, V, VI)
import type { Metadata } from "next";
import type { ReactNode } from "react";
import ReportsShell from "@/components/reports-shell";

export const metadata: Metadata = {
  title: "District & Central Admin Reports",
  description:
    "Unified, reconciled fire detection and enforcement incident reports across district and central command tiers.",
};

export default function ReportsLayout({
  children,
  summary,
  modal,
}: {
  children: ReactNode;
  summary: ReactNode;
  modal: ReactNode;
}) {
  return (
    <ReportsShell>
      {/* Parallel Route @summary slot (ISR cached ledger checksum header) */}
      {summary}
      {/* Main Route children */}
      {children}
      {/* Parallel + Intercepting Route @modal overlay slot */}
      {modal}
    </ReportsShell>
  );
}
