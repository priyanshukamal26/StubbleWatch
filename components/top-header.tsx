"use client";

// Top Tactical Navigation Header (Screenshot 1 & 2)
// Monospace tactical header with location coordinate telemetry, tab navigation,
// and officer authentication status badge.

import { useState } from "react";
import { DEMO_USERS, type UserSession } from "@/lib/auth";

interface TopHeaderProps {
  activeTab: "grid" | "hotspots" | "verification" | "telemetry";
  onSelectTab: (tab: "grid" | "hotspots" | "verification" | "telemetry") => void;
  currentUser: UserSession;
  currentUserKey: string;
  onSelectUserKey: (key: string) => void;
  locationLabel?: string;
  coordsLabel?: string;
}

export default function TopHeader({
  activeTab,
  onSelectTab,
  currentUser,
  currentUserKey,
  onSelectUserKey,
  locationLabel = "Sangrur Central, Punjab // SURVEILLANCE GRID",
  coordsLabel = "30.2458° N, 75.8421° E",
}: TopHeaderProps) {
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);

  return (
    <header className="w-full bg-white border-b border-black font-mono text-xs select-none">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-y-2">
        {/* Left: Branding & Coordinate Telemetry */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold tracking-tight text-sm text-black uppercase font-sans">
              STUBBLEWATCH
            </span>
            <span className="border border-black px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-black">
              SYS.01
            </span>
          </div>

          <div className="text-[10px] text-slate-700 hidden md:block">
            <span className="text-slate-400">LOC: </span>
            <span className="font-semibold text-black">
              [{locationLabel} {coordsLabel}]
            </span>
          </div>
        </div>

        {/* Center: Tactical Tab Navigation */}
        <nav className="flex items-center gap-1 sm:gap-3 text-[11px] font-semibold tracking-wider uppercase">
          <button
            type="button"
            onClick={() => onSelectTab("grid")}
            className={`py-1 px-1.5 sm:px-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "grid"
                ? "border-black text-black font-bold"
                : "border-transparent text-slate-500 hover:text-black"
            }`}
          >
            SURVEILLANCE GRID
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("hotspots")}
            className={`py-1 px-1.5 sm:px-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "hotspots"
                ? "border-black text-black font-bold"
                : "border-transparent text-slate-500 hover:text-black"
            }`}
          >
            FIRE HOTSPOTS
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("verification")}
            className={`py-1 px-1.5 sm:px-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "verification"
                ? "border-black text-black font-bold"
                : "border-transparent text-slate-500 hover:text-black"
            }`}
          >
            GROUND VERIFICATION
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("telemetry")}
            className={`py-1 px-1.5 sm:px-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "telemetry"
                ? "border-black text-black font-bold"
                : "border-transparent text-slate-500 hover:text-black"
            }`}
          >
            SATELLITE TELEMETRY
          </button>
        </nav>

        {/* Right: Officer Profile, Sync Badge & Persona Switcher */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Officer Info */}
          <div className="text-right leading-tight hidden sm:block">
            <div className="font-bold text-black text-xs font-sans">
              {currentUser.name.split("(")[0].trim()}
            </div>
            <div className="text-[9px] text-slate-500 font-mono tracking-wider">
              {currentUser.role === "admin"
                ? "REGIONAL ADMIN // OVERSEER"
                : `${currentUser.districtName?.toUpperCase() || "STATE"} NODAL OFFICER // ID-4091`}
            </div>
          </div>

          {/* Satellite Sync Status Badge */}
          <div className="border border-slate-300 px-2 py-1 text-[10px] tracking-wider text-black flex items-center gap-1.5 bg-slate-50">
            <span className="h-1.5 w-1.5 bg-black"></span>
            <span className="font-semibold">SAT_SYNC: NOMINAL</span>
          </div>

          {/* Persona Switcher Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsPersonaOpen(!isPersonaOpen)}
              title="Switch Evaluation Persona"
              className="h-7 w-7 border border-black flex items-center justify-center text-xs font-bold hover:bg-black hover:text-white transition-colors cursor-pointer"
            >
              👤
            </button>

            {/* Persona Switcher Dropdown */}
            {isPersonaOpen && (
              <div className="absolute right-0 top-8 z-50 w-72 bg-white border border-black shadow-xl p-2.5 space-y-1.5 text-xs font-mono">
                <div className="font-bold border-b border-black pb-1 mb-1 tracking-wider text-[10px] text-slate-500 uppercase">
                  Select Evaluation Persona (FR-7)
                </div>
                {Object.entries(DEMO_USERS).map(([key, user]) => {
                  const isCurrent = currentUserKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        onSelectUserKey(key);
                        setIsPersonaOpen(false);
                      }}
                      className={`w-full text-left p-1.5 border transition-colors cursor-pointer ${
                        isCurrent
                          ? "bg-black text-white border-black font-semibold"
                          : "border-slate-200 hover:border-black text-black"
                      }`}
                    >
                      <div className="font-bold text-[11px]">{user.name}</div>
                      <div className={`text-[10px] ${isCurrent ? "text-slate-300" : "text-slate-500"}`}>
                        Scope: {user.districtName || "All North India / Unassigned"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

