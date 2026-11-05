"use client";

// Snapped Satellite-Pass Time Slider
// Discrete satellite pass controller that snaps strictly to real orbital overpasses.
// Never interpolates positions (SPEC FR-5, FRONTEND_DESIGN §4).
// Architecture reference: docs/ARCHITECTURE.md §3
// Data reference: docs/DATA_AND_ML.md §1.2

import { useRef } from "react";

export interface SatellitePass {
  id: string; // e.g. "pass-all", "pass-n21-0731", "pass-n20-0828", "pass-n21-0911", "pass-modis-1045"
  satellite: string; // "NOAA-21" | "NOAA-20" | "MODIS" | "All Passes"
  timeUtc: string; // "07:31" | "08:28" | "09:11" | "10:45" | "Full Day"
  timeIst: string; // "13:01 IST" | "13:58 IST" | "14:41 IST" | "16:15 IST" | "All Day"
  detectionCount: number;
  color: string; // Satellite categorical token
  description: string;
}

// Verified satellite overpass clusters over North India (DATA_AND_ML §1.2)
export const DEFAULT_SATELLITE_PASSES: SatellitePass[] = [
  {
    id: "pass-all",
    satellite: "All Passes",
    timeUtc: "Composite",
    timeIst: "All Day",
    detectionCount: 1562,
    color: "#1F7A74", // Brand teal
    description: "Daily composite of all 4 satellite overpasses",
  },
  {
    id: "pass-n21-0731",
    satellite: "NOAA-21",
    timeUtc: "07:31 UTC",
    timeIst: "13:01 IST",
    detectionCount: 184,
    color: "#5B6B8C", // Slate-blue (NOAA-21 token)
    description: "NOAA-21 VIIRS morning swath",
  },
  {
    id: "pass-n20-0828",
    satellite: "NOAA-20",
    timeUtc: "08:28 UTC",
    timeIst: "13:58 IST",
    detectionCount: 503,
    color: "#B08968", // Warm tan (NOAA-20 token)
    description: "NOAA-20 VIIRS primary afternoon pass",
  },
  {
    id: "pass-n21-0911",
    satellite: "NOAA-21-b",
    timeUtc: "09:11 UTC",
    timeIst: "14:41 IST",
    detectionCount: 14,
    color: "#5B6B8C", // Slate-blue (NOAA-21 token)
    description: "NOAA-21 orbital overlap secondary pass",
  },
  {
    id: "pass-modis-1045",
    satellite: "MODIS Aqua",
    timeUtc: "10:45 UTC",
    timeIst: "16:15 IST",
    detectionCount: 275,
    color: "#1F7A74", // Brand teal (MODIS token)
    description: "EOS-Aqua MODIS afternoon pass",
  },
];

interface TimeSliderProps {
  passes?: SatellitePass[];
  selectedPassId: string;
  onSelectPass: (pass: SatellitePass) => void;
  className?: string;
}

export default function TimeSlider({
  passes = DEFAULT_SATELLITE_PASSES,
  selectedPassId,
  onSelectPass,
  className = "",
}: TimeSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const currentIndex = passes.findIndex((p) => p.id === selectedPassId);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  const currentPass = passes[safeIndex];

  // Keyboard navigation per FRONTEND_DESIGN §4: ArrowLeft / ArrowRight / Home / End
  const handleKeyDown = (e: React.KeyboardEvent) => {
    let nextIndex = safeIndex;

    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        nextIndex = Math.min(passes.length - 1, safeIndex + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        nextIndex = Math.max(0, safeIndex - 1);
        break;
      case "Home":
        e.preventDefault();
        nextIndex = 0;
        break;
      case "End":
        e.preventDefault();
        nextIndex = passes.length - 1;
        break;
      default:
        return;
    }

    if (nextIndex !== safeIndex) {
      onSelectPass(passes[nextIndex]);
    }
  };

  // Human-readable aria-valuetext per FRONTEND_DESIGN §4
  const ariaValueText = `${currentPass.satellite}, ${currentPass.timeUtc} (${currentPass.timeIst}), ${currentPass.detectionCount} fires`;

  return (
    <div
      ref={containerRef}
      className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4 shadow-xs ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Discrete Satellite Passes
            </span>
            <span className="text-[10px] rounded bg-brand-100 dark:bg-brand-950 px-1.5 py-0.2 font-medium text-brand-700 dark:text-brand-300">
              Snapped (No Interpolation)
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Sun-synchronous orbital snapshots over North India · Select pass to filter grid
          </p>
        </div>

        {/* Active pass badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-[var(--bg-primary)] border border-[var(--border-subtle)] rounded-full px-3 py-1 text-xs">
          <span
            className="h-2.5 w-2.5 rounded-full shadow-xs"
            style={{ backgroundColor: currentPass.color }}
          />
          <span className="font-semibold text-[var(--text-primary)]">
            {currentPass.satellite}
          </span>
          <span className="text-slate-400">·</span>
          <span className="font-mono text-slate-600 dark:text-slate-400 text-[11px]">
            {currentPass.timeUtc}
          </span>
          <span className="text-slate-400">·</span>
          <span className="font-mono text-brand-700 dark:text-brand-400 font-medium text-[11px]">
            {currentPass.detectionCount} fires
          </span>
        </div>
      </div>

      {/* Interactive Snapped Slider Track */}
      <div
        role="slider"
        aria-label="Satellite Pass Snapshot Time Slider"
        aria-valuemin={0}
        aria-valuemax={passes.length - 1}
        aria-valuenow={safeIndex}
        aria-valuetext={ariaValueText}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="relative py-4 outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 rounded-md select-none"
      >
        {/* Connecting horizontal track line */}
        <div className="absolute top-1/2 left-3 right-3 -translate-y-1/2 h-1 bg-slate-200 dark:bg-slate-700 rounded-full" />

        {/* Active track highlight */}
        <div
          className="absolute top-1/2 left-3 -translate-y-1/2 h-1 bg-brand-600 rounded-full transition-all duration-200"
          style={{
            width: passes.length > 1 ? `${(safeIndex / (passes.length - 1)) * 100}%` : "0%",
          }}
        />

        {/* Discrete Pass Ticks */}
        <div className="relative flex justify-between items-center z-10 px-1">
          {passes.map((pass) => {
            const isSelected = pass.id === selectedPassId;

            // Tick size scaled by detection volume (FRONTEND_DESIGN §4)
            // Range from 14px (low count) to 22px (high count)
            const baseSize = pass.id === "pass-all" ? 20 : pass.detectionCount > 300 ? 22 : pass.detectionCount > 100 ? 18 : 14;

            return (
              <button
                key={pass.id}
                type="button"
                onClick={() => onSelectPass(pass)}
                title={`${pass.satellite}: ${pass.timeUtc} (${pass.timeIst}) — ${pass.detectionCount} detections`}
                className="group flex flex-col items-center cursor-pointer focus:outline-hidden"
              >
                {/* Visual Node */}
                <div
                  className={`flex items-center justify-center rounded-full transition-all duration-150 ${
                    isSelected
                      ? "ring-4 ring-brand-300 dark:ring-brand-800 scale-110 shadow-md"
                      : "hover:scale-110 opacity-80 hover:opacity-100"
                  }`}
                  style={{
                    width: `${baseSize}px`,
                    height: `${baseSize}px`,
                    backgroundColor: pass.color,
                  }}
                >
                  {isSelected && (
                    <div className="h-2 w-2 rounded-full bg-white shadow-xs" />
                  )}
                </div>

                {/* Satellite Name & Time Labels */}
                <div className="mt-2 text-center pointer-events-none">
                  <span
                    className={`block text-[11px] leading-tight font-medium ${
                      isSelected
                        ? "text-brand-700 dark:text-brand-300 font-semibold"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {pass.satellite}
                  </span>
                  <span className="block font-mono text-[10px] text-slate-400 mt-0.5">
                    {pass.timeUtc.replace(" UTC", "")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
