"use client";

// Top Header Component
// Clean administrative header with active location, navigation tabs,
// role badge, and role switcher.

import { useState } from "react";
import Link from "next/link";
import { DEMO_USERS, type UserSession } from "@/lib/auth";

interface TopHeaderProps {
  activeTab: "grid" | "verification" | "queue";
  onSelectTab: (tab: "grid" | "verification" | "queue") => void;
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
  locationLabel = "National Overview",
  coordsLabel = "India",
}: TopHeaderProps) {
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);

  return (
    <header className="w-full bg-white border-b border-slate-300 font-mono text-xs select-none">
      <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-y-2">
        {/* Left: Branding & Location */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-extrabold tracking-tight text-base text-black font-sans">
              STUBBLEWATCH
            </span>
            <span className="bg-slate-900 text-white px-2 py-0.5 text-[10px] font-semibold tracking-wide rounded-xs">
              GOV.IN
            </span>
          </div>

          <div className="text-[11px] text-slate-600 hidden md:flex items-center gap-1.5 border-l border-slate-200 pl-3">
            <span className="text-slate-400">Location:</span>
            <span className="font-medium text-slate-900">
              {locationLabel}
            </span>
          </div>
        </div>

        {/* Center: Clean Navigation Tabs */}
        <nav className="flex items-center gap-1 sm:gap-2 text-[11px] font-semibold tracking-wide uppercase">
          <button
            type="button"
            onClick={() => onSelectTab("grid")}
            className={`py-1.5 px-3 transition-colors cursor-pointer rounded-xs ${
              activeTab === "grid"
                ? "bg-slate-900 text-white font-bold"
                : "text-slate-600 hover:text-black hover:bg-slate-100"
            }`}
          >
            Satellite Map
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("verification")}
            className={`py-1.5 px-3 transition-colors cursor-pointer rounded-xs ${
              activeTab === "verification"
                ? "bg-slate-900 text-white font-bold"
                : "text-slate-600 hover:text-black hover:bg-slate-100"
            }`}
          >
            Incident Workflow
          </button>
        </nav>

        {/* Right: Officer Profile, Role Badge & Account Switcher */}
        <div className="flex items-center gap-3">
          {/* User Details */}
          <div className="text-right leading-tight hidden sm:block">
            <div className="font-bold text-slate-900 text-xs font-sans">
              {currentUser.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              {currentUser.role === "central_admin" ? (
                <span className="text-blue-700 font-semibold">Central Command • National Oversight</span>
              ) : currentUser.role === "observer" ? (
                <span className="text-slate-600 font-semibold">Public Observer (Read-Only)</span>
              ) : (
                <span className="text-emerald-700 font-semibold">{currentUser.districtName} District Authority</span>
              )}
            </div>
          </div>

          {/* Role Pill Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsPersonaOpen(!isPersonaOpen)}
              title="Switch Account Role (RBAC)"
              className="px-2.5 py-1.5 border border-slate-300 hover:border-black rounded-xs flex items-center gap-1.5 text-xs font-medium bg-white hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span>👤</span>
              <span className="hidden sm:inline font-sans text-[11px] font-semibold">
                {currentUser.role === "central_admin" ? "Central Admin" : currentUser.districtName || "Account"}
              </span>
              <span className="text-[9px] text-slate-500">▼</span>
            </button>

            {/* Persona Switcher Dropdown */}
            {isPersonaOpen && (
              <div className="absolute right-0 top-9 z-50 w-80 bg-white border border-slate-300 rounded-sm shadow-xl p-2.5 space-y-1.5 text-xs font-sans">
                <div className="font-bold border-b border-slate-200 pb-1.5 mb-1.5 text-[11px] text-slate-500 uppercase tracking-wider flex items-center justify-between">
                  <span>Switch Role Account (RBAC)</span>
                  <span className="text-[9px] lowercase text-slate-400 font-mono">FR-7 compliant</span>
                </div>
                <div className="max-h-80 overflow-y-auto space-y-1">
                  {Object.entries(DEMO_USERS).map(([key, user]) => {
                    const isCurrent = currentUserKey === key;
                    const isCentral = user.role === "central_admin";
                    const isObs = user.role === "observer";

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          onSelectUserKey(key);
                          setIsPersonaOpen(false);
                        }}
                        className={`w-full text-left p-2 rounded-xs border transition-colors cursor-pointer ${
                          isCurrent
                            ? "bg-slate-900 text-white border-slate-900"
                            : "border-slate-100 hover:border-slate-300 hover:bg-slate-50 text-slate-900"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs">{user.name}</span>
                          <span
                            className={`text-[9px] font-mono px-1.5 py-0.2 rounded-xs font-bold ${
                              isCurrent
                                ? "bg-white text-slate-900"
                                : isCentral
                                ? "bg-blue-100 text-blue-800"
                                : isObs
                                ? "bg-slate-200 text-slate-700"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isCentral ? "CENTRAL" : isObs ? "OBSERVER" : user.districtName?.toUpperCase()}
                          </span>
                        </div>
                        <div className={`text-[10px] mt-0.5 ${isCurrent ? "text-slate-300" : "text-slate-500"}`}>
                          {user.designation}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="pt-2 border-t border-slate-200 text-center">
                  <Link
                    href="/login"
                    className="text-[11px] text-slate-600 hover:text-black font-semibold"
                  >
                    Open Full Sign-In Portal &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
