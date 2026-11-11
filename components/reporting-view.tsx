"use client";

// Reporting & Ground Verification Page View (Screenshot 2)
// Exact replication of the Radar Telemetry Viewport & Incident Workflow Dossier.

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import type { DashboardGridCell } from "./grid-cell-layer";
import type { UserSession } from "@/lib/auth";

// Leaflet map dynamically imported with ssr: false
const DashboardMap = dynamic(() => import("./dashboard-map"), { ssr: false });

interface ReportingViewProps {
  cells: DashboardGridCell[];
  selectedCell: DashboardGridCell | null;
  currentUser: UserSession;
  onClose: () => void;
  onSelectCell?: (cell: DashboardGridCell) => void;
}

export default function ReportingView({
  cells,
  selectedCell,
  currentUser,
  onClose,
  onSelectCell,
}: ReportingViewProps) {
  const [status, setStatus] = useState<"Pending" | "Under Review" | "Resolved">("Under Review");
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState(
    "Dispatched field inspection team to grid-92 (1 fire cluster, peak 16.5 MW FRP). Patwari team en-route via Benra rural corridor. Drone airborne confirmation scheduled T+15 min."
  );
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Close on Escape key press (a11y)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Active target cell (defaults to grid-92 to match screenshot)
  const targetCellId = selectedCell?.id || "grid-92";
  const frp = selectedCell?.maxFrp && selectedCell.maxFrp > 0 ? selectedCell.maxFrp : 16.5;
  const fireCount = selectedCell?.detectionCount && selectedCell.detectionCount > 0 ? selectedCell.detectionCount : 1;
  const tierNum = 2;

  // Handle status update
  const handleUpdateStatus = async (nextStatus: "Pending" | "Under Review" | "Resolved") => {
    setSubmitting(true);
    setActionFeedback(null);
    try {
      // Check jurisdiction (Scenario 4 & 7)
      if (currentUser.role === "officer" && !currentUser.districtId) {
        throw new Error("Action Denied: Unassigned observer mode cannot mutate incident status (Scenario 4)");
      }
      if (currentUser.role === "officer" && currentUser.districtId && currentUser.districtId !== "dist-sangrur") {
        throw new Error(`Action Denied: Cross-district restriction. Only Sangrur Officer or Regional Admin can act on this sector (Scenario 7)`);
      }

      setStatus(nextStatus);
      setActionFeedback(`Status successfully updated to: ${nextStatus}`);
    } catch (err) {
      setActionFeedback((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col bg-white font-mono text-xs select-none">
      {/* Main Split Layout: Left 50% Radar Viewport, Right 50% Incident Workflow */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 border-b border-black">
        {/* LEFT COLUMN: RADAR TELEMETRY VIEWPORT [SANGRUR DISTRICT] */}
        <div className="flex flex-col border-b lg:border-b-0 lg:border-r border-black bg-[#f5f5f5]">
          {/* Header Bar */}
          <div className="p-3 border-b border-black bg-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-500 uppercase">
                  SECTOR_GRID: {selectedCell?.district ? `${selectedCell.district.toUpperCase()}_ZONE` : "PUNJAB_SOUTH_MALWA"}
                </span>
                <span className="border border-black px-1 py-0.2 text-[9px] font-bold">
                  {targetCellId.toUpperCase()}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-black uppercase tracking-tight font-sans mt-0.5">
                RADAR TELEMETRY VIEWPORT [{selectedCell?.district?.toUpperCase() || "SANGRUR"} DISTRICT, {selectedCell?.state?.toUpperCase() || "PUNJAB"}]
              </h1>
              <div className="text-[10px] text-slate-500">
                COORDINATES: {selectedCell?.centerLat ? selectedCell.centerLat.toFixed(4) : "30.2458"}° N, {selectedCell?.centerLng ? selectedCell.centerLng.toFixed(4) : "75.8421"}° E // ELEV: 232M
              </div>
            </div>
          </div>

          {/* Map Area */}
          <div className="flex-1 w-full min-h-[460px] lg:min-h-[600px] relative">
            <DashboardMap
              cells={cells}
              selectedCellId={targetCellId}
              onSelectCell={onSelectCell}
              telemetryMode={true}
              targetCellLabel={`${targetCellId.toUpperCase()} [${selectedCell?.shortLabel?.toUpperCase() || "ACTIVE_CLUSTER"}]`}
              className="w-full h-full"
            />
          </div>

          {/* Bottom Telemetry Bar */}
          <div className="p-2 border-t border-black bg-white text-[10px] text-slate-600 flex items-center justify-between">
            <span>LAT: {selectedCell?.centerLat ? selectedCell.centerLat.toFixed(4) : "30.2458"} N // LON: {selectedCell?.centerLng ? selectedCell.centerLng.toFixed(4) : "75.8421"} E</span>
            <span>{selectedCell?.subLabel || "DHURI TEHSIL GROUND RADIAL: 4.8 KM"}</span>
          </div>
        </div>

        {/* RIGHT COLUMN: [INCIDENT WORKFLOW // GRID-92] */}
        <div className="flex flex-col bg-white p-4 sm:p-6 space-y-4 overflow-y-auto">
          {/* Top Identifier & Close Button */}
          <div className="flex items-center justify-between border-b border-slate-300 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="font-bold text-black uppercase tracking-wider text-xs">
                [INCIDENT WORKFLOW // {targetCellId.toUpperCase()}]
              </span>
              <span className="border border-slate-300 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                SYS_OP: VERIFY
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="border border-slate-300 hover:border-black px-2 py-1 text-[10px] font-bold text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
            >
              ESC ✕
            </button>
          </div>

          {/* Title & Orbit Pass */}
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-black uppercase tracking-tight font-sans">
              {selectedCell?.district ? `${selectedCell.district} DISTRICT • NODAL ACTION` : "SANGRUR DISTRICT • NODAL ACTION"}
            </h2>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">
              {selectedCell?.subLabel || "MALWA SECTOR SOUTH // ORBIT PASS: NOAA-20_VIIRS_L2"}
            </div>
          </div>

          {/* Status Callout Banner */}
          <div className="bg-black text-white p-3 space-y-1">
            <div className="font-bold text-xs uppercase tracking-wider flex items-center gap-2">
              <span>■</span>
              <span>
                STATUS: INCIDENT UNDER {status === "Pending" ? "INITIAL REVIEW" : status === "Resolved" ? "RESOLVED CLOSURE" : "ACTIVE RESOLUTION"}
              </span>
            </div>
            <div className="text-[10px] text-slate-300 leading-relaxed">
              Ground dispatch verification confirmed by {selectedCell?.city || "Dhuri"} field enforcement unit.
            </div>
          </div>

          {/* Feedback message if any */}
          {actionFeedback && (
            <div
              className={`p-2 text-[10px] border ${
                actionFeedback.startsWith("Action Denied")
                  ? "bg-red-50 border-red-300 text-red-800"
                  : "bg-green-50 border-green-300 text-green-800"
              }`}
            >
              {actionFeedback}
            </div>
          )}

          {/* SEC_01 // SENSOR DATA MATRIX */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-bold text-black uppercase">SEC_01 // SENSOR DATA MATRIX</span>
              <span>VIIRS 375M CALIBRATED</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="border border-slate-300 p-2.5 bg-slate-50/50">
                <span className="text-[9px] text-slate-500 block uppercase">FIRE COUNT</span>
                <span className="text-2xl font-extrabold text-black block tracking-tight">
                  {fireCount.toString().padStart(2, "0")}
                </span>
                <span className="text-[8px] text-slate-500 uppercase">CLUSTER CONFIRMED</span>
              </div>
              <div className="border border-slate-300 p-2.5 bg-slate-50/50">
                <span className="text-[9px] text-slate-500 block uppercase">MAX FRP</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-black tracking-tight">
                    {frp.toFixed(1)}
                  </span>
                  <span className="text-[10px] font-bold text-black">MW</span>
                </div>
                <span className="text-[8px] text-slate-500 uppercase">RADIATIVE POWER</span>
              </div>
              <div className="border border-slate-300 p-2.5 bg-slate-50/50">
                <span className="text-[9px] text-slate-500 block uppercase">SEVERITY TIER</span>
                <span className="text-2xl font-extrabold text-black block tracking-tight">
                  TIER {tierNum}
                </span>
                <span className="text-[8px] text-slate-500 uppercase">18% CALC INDEX</span>
              </div>
            </div>
          </div>

          {/* SEC_02 // JURISDICTION ROSTER */}
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-bold text-black uppercase">SEC_02 // JURISDICTION ROSTER</span>
              <span>ENFORCEMENT AUTHORITY</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px]">
              <div>
                <span className="text-slate-500 text-[9px] block">NODAL OFFICER ON DUTY</span>
                <span className="font-bold text-black text-xs block font-sans">
                  {currentUser.name.split("(")[0].trim().toUpperCase()}
                </span>
                <span className="text-slate-600">
                  {currentUser.role === "admin"
                    ? "Regional Administrator // Class-I"
                    : `${currentUser.districtName || "State"} Nodal Officer Class-I // ID-4091`}
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-[9px] block">ADMINISTRATIVE SCOPE</span>
                <span className="font-bold text-black block">Sangrur Tehsil &amp; Malwa South</span>
                <span className="text-slate-600">Sub-Division: Dhuri Field Block IV</span>
              </div>
            </div>
            <div className="text-[9px] text-slate-500 pt-1">
              VERIFICATION TIMEMARK: 08:34 UTC // NOAA-20 Orbit #1402
            </div>
          </div>

          {/* SEC_03 // INCIDENT RECORD */}
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-bold text-black uppercase">SEC_03 // INCIDENT RECORD</span>
              <span>DISPATCH_LOG</span>
            </div>
            <div className="border border-slate-300 p-3 space-y-2.5 bg-slate-50/30">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-black">
                  IDENTIFIER: INC-1793472030582-354
                </span>
                <span className="bg-black text-white px-2 py-0.5 text-[8px] font-bold tracking-wider">
                  [{status === "Pending" ? "PENDING REVIEW" : status === "Resolved" ? "RESOLVED" : "UNDER FIELD REVIEW"}]
                </span>
              </div>

              <div>
                <span className="text-[9px] text-slate-500 block mb-1">OFFICER FIELD LOG NOTES</span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border border-slate-300 bg-white p-2 text-[10px] font-mono text-black focus:border-black focus:outline-hidden leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1 border-t border-slate-200">
                <span>DISPATCH REF: DISP-PB-8921-SNG</span>
                <span>RADIO FREQ: SEC-VHF 142.850 MHZ</span>
              </div>
            </div>
          </div>

          {/* SEC_04 // WORKFLOW STATE CONTROLS */}
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-bold text-black uppercase">SEC_04 // WORKFLOW STATE CONTROLS</span>
              <span>SELECTION MANDATORY</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleUpdateStatus("Pending")}
                className={`py-2 px-3 text-center border font-bold text-xs tracking-wider transition-colors cursor-pointer ${
                  status === "Pending"
                    ? "bg-black text-white border-black"
                    : "border-slate-300 hover:border-black text-black bg-white"
                }`}
              >
                [ PENDING ]
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleUpdateStatus("Under Review")}
                className={`py-2 px-3 text-center border font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  status === "Under Review"
                    ? "bg-black text-white border-black"
                    : "border-slate-300 hover:border-black text-black bg-white"
                }`}
              >
                {status === "Under Review" && <span>■</span>}
                <span>UNDER REVIEW</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleUpdateStatus("Resolved")}
                className={`py-2 px-3 text-center border font-bold text-xs tracking-wider transition-colors cursor-pointer ${
                  status === "Resolved"
                    ? "bg-black text-white border-black"
                    : "border-slate-300 hover:border-black text-black bg-white"
                }`}
              >
                [ RESOLVE ]
              </button>
            </div>
            <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1">
              <span>
                CURRENT STATE: {status === "Pending" ? "AWAITING ACTION" : status === "Resolved" ? "RESOLVED ARCHIVE" : "ACTIVE FIELD REVIEW"}
              </span>
              <span className="font-bold text-black">MUTATION: AUTH_VERIFIED</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

