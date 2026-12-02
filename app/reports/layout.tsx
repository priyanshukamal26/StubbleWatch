// Nested Reports Layout & Metadata API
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
}: {
  children: ReactNode;
}) {
  return <ReportsShell>{children}</ReportsShell>;
}
