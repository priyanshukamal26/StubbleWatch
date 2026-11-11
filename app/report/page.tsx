"use client";

// Reporting & Ground Verification Page (/report)
// Exact replication of Screenshot 2: Radar Telemetry Viewport & Incident Workflow Dossier.

import { useState, useEffect } from "react";
import TopHeader from "@/components/top-header";
import ReportingView from "@/components/reporting-view";
import StatusFooter from "@/components/status-footer";
import type { DashboardGridCell } from "@/components/grid-cell-layer";
import { DEMO_USERS, DEFAULT_USER } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function ReportingPage() {
  const router = useRouter();
  const [cells, setCells] = useState<DashboardGridCell[]>([]);
  const [selectedCell, setSelectedCell] = useState<DashboardGridCell | null>(null);
  const [currentUserKey, setCurrentUserKey] = useState("sangrur-officer");
  const currentUser = DEMO_USERS[currentUserKey] || DEFAULT_USER;

  // Load latest grid cells
  useEffect(() => {
    async function loadGrid() {
      try {
        const res = await fetch("/api/grid?pass=latest");
        if (res.ok) {
          const data = await res.json();
          setCells(data.cells || []);
          // Find grid-92 or highest severity cell in Sangrur
          const target = (data.cells || []).find((c: DashboardGridCell) => c.id === "grid-92") || (data.cells || [])[0];
          if (target) setSelectedCell(target);
        }
      } catch (err) {
        console.error("Failed to load reporting cells:", err);
      }
    }
    loadGrid();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-black font-mono">
      {/* Top Header matching Screenshot 2 */}
      <TopHeader
        activeTab="verification"
        onSelectTab={(tab) => {
          if (tab === "grid") router.push("/");
        }}
        currentUser={currentUser}
        currentUserKey={currentUserKey}
        onSelectUserKey={setCurrentUserKey}
        locationLabel="Sangrur Central, Punjab // SURVEILLANCE GRID"
        coordsLabel="30.2458° N, 75.8421° E"
      />

      {/* Main Reporting Workspace (Screenshot 2) */}
      <main className="flex-1 flex flex-col">
        <ReportingView
          cells={cells}
          selectedCell={selectedCell}
          currentUser={currentUser}
          onClose={() => router.push("/")}
          onSelectCell={setSelectedCell}
        />
      </main>

      {/* Bottom Global Status Bar */}
      <StatusFooter />
    </div>
  );
}

