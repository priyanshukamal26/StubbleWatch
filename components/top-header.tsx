"use client";

// Top Administrative Header Component
// Integrates Navigation Tabs, District Reports link, Manual NASA FIRMS Sync (React Query mutation),
// Internationalization switcher (Zustand locale), and RBAC Persona / Sign Out controls (Context API).

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, BarChart3, Globe, LogOut } from "lucide-react";
import { DEMO_USERS, canModifyIncidents, isReadOnlyUser, type UserSession } from "@/lib/auth";
import { useUser } from "@/lib/user-context";
import { useDashboardUiStore } from "@/lib/ui-store";
import { getMessages, LOCALE_LABELS, type SupportedLocale } from "@/lib/i18n";
import { useFirmsSync } from "@/hooks/use-firms-sync";

interface TopHeaderProps {
  activeTab?: "grid" | "verification" | "queue";
  onSelectTab?: (tab: "grid" | "verification" | "queue") => void;
  currentUser?: UserSession;
  currentUserKey?: string;
  onSelectUserKey?: (key: string) => void;
  locationLabel?: string;
  coordsLabel?: string;
}

export default function TopHeader({
  activeTab = "grid",
  onSelectTab,
  currentUser: propUser,
  currentUserKey: propUserKey,
  onSelectUserKey,
  locationLabel = "National Overview",
}: TopHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ text: string; isError: boolean } | null>(null);

  // Consume UserContext cleanly while honoring optional prop overrides
  const userCtx = useUser();
  const currentUser = propUser || userCtx.user;
  const currentUserKey = propUserKey || userCtx.userKey;
  const selectUserKey = onSelectUserKey || userCtx.setUserKey;

  const handleSelectPersona = (key: string) => {
    setSelectedCellId(null);
    setDistrictFilter("all");
    selectUserKey(key);
    queryClient.invalidateQueries();
    if (pathname?.startsWith("/reports")) {
      router.refresh();
    }
  };

  // Zustand UI state (locale selector & tab reset)
  const locale = useDashboardUiStore((s) => s.locale);
  const setLocale = useDashboardUiStore((s) => s.setLocale);
  const setActiveTab = useDashboardUiStore((s) => s.setActiveTab);
  const setSelectedCellId = useDashboardUiStore((s) => s.setSelectedCellId);
  const setDistrictFilter = useDashboardUiStore((s) => s.setDistrictFilter);
  const t = getMessages(locale);

  // React Query mutation for Manual NASA FIRMS Sync
  const syncMutation = useFirmsSync(currentUser.id);
  const canSync = canModifyIncidents(currentUser);

  const handleManualSync = async () => {
    if (!canSync) {
      setSyncNotice({
        text: "Observer mode cannot trigger satellite sync.",
        isError: true,
      });
      return;
    }
    setSyncNotice(null);
    try {
      const res = await syncMutation.mutateAsync({ days: 3, bboxScope: "india" });
      setSyncNotice({
        text: `Synced ${res.insideIndiaCount} India fires (${res.activeGridCellsCount} active cells, DB: ${res.dbStatus}).`,
        isError: false,
      });
    } catch (err) {
      setSyncNotice({
        text: (err as Error).message || "Sync failed — retaining cached satellite snapshot.",
        isError: true,
      });
    }
  };

  const handleSignOut = () => {
    userCtx.signOut();
    queryClient.clear();
    router.push("/login");
    router.refresh();
  };

  const isReportsRoute = pathname?.startsWith("/reports");

  return (
    <header className="w-full bg-white border-b border-slate-300 font-mono text-xs select-none">
      <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-y-2 gap-x-3">
        {/* Left: Branding & Location */}
        <div className="flex items-center gap-3 flex-wrap">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="font-extrabold tracking-tight text-base text-black font-sans">
              STUBBLEWATCH
            </span>
            <span className="bg-slate-900 text-white px-2 py-0.5 text-[10px] font-semibold tracking-wide rounded-xs">
              GOV.IN
            </span>
          </Link>

          <div className="text-[11px] text-slate-600 hidden lg:flex items-center gap-1.5 border-l border-slate-200 pl-3">
            <span className="text-slate-400">Location:</span>
            <span className="font-medium text-slate-900">{locationLabel}</span>
          </div>
        </div>

        {/* Center: Clean Navigation Tabs + District Reports Link */}
        <nav className="flex items-center gap-1 sm:gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
          {onSelectTab ? (
            <>
              <button
                type="button"
                onClick={() => onSelectTab("grid")}
                className={`py-1.5 px-3 transition-colors cursor-pointer rounded-xs ${
                  activeTab === "grid" && !isReportsRoute
                    ? "bg-slate-900 text-white font-bold"
                    : "text-slate-600 hover:text-black hover:bg-slate-100"
                }`}
              >
                {t.navMap}
              </button>
              <button
                type="button"
                onClick={() => onSelectTab("verification")}
                className={`py-1.5 px-3 transition-colors cursor-pointer rounded-xs ${
                  activeTab === "verification" && !isReportsRoute
                    ? "bg-slate-900 text-white font-bold"
                    : "text-slate-600 hover:text-black hover:bg-slate-100"
                }`}
              >
                {t.navWorkflow}
              </button>
            </>
          ) : (
            <Link
              href="/dashboard"
              onClick={() => setActiveTab("grid")}
              className="py-1.5 px-3 text-slate-600 hover:text-black hover:bg-slate-100 rounded-xs transition-colors"
            >
              {t.navMap}
            </Link>
          )}

          <Link
            href="/reports"
            className={`py-1.5 px-3 transition-colors rounded-xs inline-flex items-center gap-1.5 ${
              isReportsRoute
                ? "bg-[#1F7A74] text-white font-bold"
                : "text-slate-700 hover:text-black hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{t.navReports}</span>
          </Link>
        </nav>

        {/* Right: Manual FIRMS Sync, Locale Switcher, Officer Profile & Account Switcher */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          {/* Manual FIRMS Sync Button */}
          <button
            type="button"
            onClick={handleManualSync}
            disabled={syncMutation.isPending || !canSync}
            title={
              canSync
                ? "Fetch latest NASA FIRMS satellite detections and sync database"
                : "Read-only observer account cannot run satellite sync"
            }
            className={`px-2.5 py-1.5 border rounded-xs inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold transition-colors ${
              canSync
                ? "border-[#1F7A74] text-[#1F7A74] hover:bg-[#EEF9F8] bg-white cursor-pointer"
                : "border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed"
            } disabled:opacity-60`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            <span>{syncMutation.isPending ? t.syncingButton : t.syncButton}</span>
          </button>

          {/* Compact i18n Locale Switcher (EN / HI / PA) */}
          <div
            className="hidden sm:flex items-center border border-slate-200 rounded-xs bg-slate-50 p-0.5"
            aria-label="Language Selector"
          >
            <Globe className="w-3 h-3 text-slate-400 mx-1" strokeWidth={1.75} />
            {(Object.keys(LOCALE_LABELS) as SupportedLocale[]).map((locKey) => (
              <button
                key={locKey}
                type="button"
                onClick={() => setLocale(locKey)}
                className={`px-1.5 py-0.5 text-[10px] font-sans font-semibold rounded-xs cursor-pointer transition-colors ${
                  locale === locKey
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {LOCALE_LABELS[locKey]}
              </button>
            ))}
          </div>

          {/* User Details */}
          <div className="text-right leading-tight hidden xl:block">
            <div className="font-bold text-slate-900 text-xs font-sans">
              {currentUser.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              {currentUser.role === "central_admin" ? (
                <span className="text-blue-700 font-semibold">Central Command &bull; All India</span>
              ) : currentUser.role === "admin" ? (
                <span className="text-indigo-700 font-semibold">Regional Admin &bull; All India</span>
              ) : currentUser.role === "observer" ? (
                <span className="text-slate-600 font-semibold">Public Observer (Read-Only)</span>
              ) : isReadOnlyUser(currentUser) ? (
                <span className="text-amber-700 font-semibold">Unassigned Officer (Read-Only)</span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  {currentUser.districtName} District Authority
                </span>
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
                {currentUser.role === "central_admin"
                  ? "Central Admin"
                  : currentUser.role === "admin"
                  ? "Regional Admin"
                  : currentUser.districtName || (currentUser.role === "observer" ? "Observer" : "Unassigned")}
              </span>
              <span className="text-[9px] text-slate-500">▼</span>
            </button>

            {isPersonaOpen && (
              <div className="absolute right-0 top-9 z-50 w-80 bg-white border border-slate-300 rounded-sm shadow-xl p-2.5 space-y-1.5 text-xs font-sans">
                <div className="font-bold border-b border-slate-200 pb-1.5 mb-1.5 text-[11px] text-slate-500 uppercase tracking-wider flex items-center justify-between">
                  <span>Switch Role Account (RBAC)</span>
                  <span className="text-[9px] lowercase text-slate-400 font-mono">FR-7 compliant</span>
                </div>
                <div className="max-h-72 overflow-y-auto space-y-1">
                  {Object.entries(DEMO_USERS).map(([key, user]) => {
                    const isCurrent = currentUserKey === key;
                    const isCentral = user.role === "central_admin";
                    const isRegional = user.role === "admin";
                    const isObs = user.role === "observer";
                    const isUnassigned = !isCentral && !isRegional && !isObs && !user.districtId;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          handleSelectPersona(key);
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
                                : isRegional
                                ? "bg-indigo-100 text-indigo-800"
                                : isObs
                                ? "bg-slate-200 text-slate-700"
                                : isUnassigned
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isCentral
                              ? "CENTRAL"
                              : isRegional
                              ? "REGIONAL"
                              : isObs
                              ? "OBSERVER"
                              : isUnassigned
                              ? "UNASSIGNED"
                              : user.districtName?.toUpperCase()}
                          </span>
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            isCurrent ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {user.designation}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                  <Link
                    href="/login"
                    onClick={() => setIsPersonaOpen(false)}
                    className="text-[11px] text-slate-600 hover:text-black font-semibold"
                  >
                    Sign-In Portal &rarr;
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPersonaOpen(false);
                      handleSignOut();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-red-700 hover:text-red-900 font-semibold cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" strokeWidth={1.75} />
                    <span>{t.signOut}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Manual Sync Result Bar */}
      {syncNotice && (
        <div
          role="status"
          className={`px-4 py-1.5 text-[11px] font-sans border-t flex items-center justify-between ${
            syncNotice.isError
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-[#EEF9F8] border-[#A9E1DD] text-[#103835]"
          }`}
        >
          <span>{syncNotice.text}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </header>
  );
}
