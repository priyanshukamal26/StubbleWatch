"use client";

// Ground Verification & Telemetry Reporting Workbench (/report)
// Consumes UserContext, React Query grid data, and Zustand selected sector cleanly.

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import TopHeader from "@/components/top-header";
import ReportingView from "@/components/reporting-view";
import StatusFooter from "@/components/status-footer";
import type { DashboardGridCell } from "@/components/grid-cell-layer";
import { useUser } from "@/lib/user-context";
import { useDashboardUiStore } from "@/lib/ui-store";
import { useGridData } from "@/hooks/use-grid-data";

export default function ReportingPage() {
  const router = useRouter();
  const { user: currentUser, userKey: currentUserKey, setUserKey } = useUser();
  const { selectedCellId, setSelectedCellId, setActiveTab } = useDashboardUiStore();
  const gridQuery = useGridData();

  const cells = useMemo(() => gridQuery.data?.cells || [], [gridQuery.data]);

  const selectedCell: DashboardGridCell | null = useMemo(() => {
    if (cells.length === 0) return null;
    if (selectedCellId) {
      const found = cells.find((c) => c.id === selectedCellId);
      if (found) return found;
    }
    if (currentUser.districtName) {
      const own = cells.find(
        (c) =>
          c.district?.toLowerCase() === currentUser.districtName?.toLowerCase() &&
          c.detectionCount > 0
      );
      if (own) return own;
    }
    return cells.find((c) => c.detectionCount > 0) || cells[0];
  }, [cells, selectedCellId, currentUser.districtName]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-black font-mono">
      <TopHeader
        activeTab="verification"
        onSelectTab={(tab) => {
          if (tab === "grid") {
            setActiveTab("grid");
            router.push("/dashboard");
          }
        }}
        currentUser={currentUser}
        currentUserKey={currentUserKey}
        onSelectUserKey={setUserKey}
        locationLabel={
          selectedCell
            ? `${selectedCell.district}, ${selectedCell.state} // SURVEILLANCE GRID`
            : "Verification Grid"
        }
        coordsLabel={
          selectedCell?.centerLat && selectedCell?.centerLng
            ? `${selectedCell.centerLat.toFixed(4)}° N, ${selectedCell.centerLng.toFixed(4)}° E`
            : "India"
        }
      />

      <main className="flex-1 flex flex-col">
        <ReportingView
          cells={cells}
          selectedCell={selectedCell}
          currentUser={currentUser}
          onClose={() => {
            setActiveTab("grid");
            router.push("/dashboard");
          }}
          onSelectCell={(cell) => setSelectedCellId(cell.id)}
        />
      </main>

      <StatusFooter />
    </div>
  );
}
