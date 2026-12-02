"use client";

// Top Administrative Header Component
// Integrates Navigation Tabs, District Reports link, Manual NASA FIRMS Sync (React Query mutation),
// and Signed-In Account Details / Sign Out controls (Context API).

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, BarChart3, LogOut } from "lucide-react";
import { canModifyIncidents, isReadOnlyUser, type UserSession } from "@/lib/auth";
import { useUser } from "@/lib/user-context";
import { useFirmsSync } from "@/hooks/use-firms-sync";

interface TopHeaderProps {
  currentUser?: UserSession;
}

export default function TopHeader({
  currentUser: propUser,
}: TopHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ text: string; isError: boolean } | null>(null);

  // Consume UserContext cleanly while honoring optional prop override
  const userCtx = useUser();
  const currentUser = propUser || userCtx.user;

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
    <header className="w-full bg-[#FAF9F5]/95 backdrop-blur-xs border-b border-[#E2DFD5] font-mono text-xs select-none sticky top-0 z-40">
      <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-y-2 gap-x-3">
        {/* Left: Branding */}
        <div className="flex items-center gap-3 flex-wrap">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="font-extrabold tracking-tight text-base text-[#141413] font-sans">
              STUBBLEWATCH
            </span>
            <span className="bg-[#141413] text-[#FAF9F5] px-2 py-0.5 text-[10px] font-semibold tracking-wide rounded-xs">
              GOV.IN
            </span>
          </Link>
        </div>

        {/* Center: Clean Navigation Links */}
        <nav className="flex items-center gap-1 sm:gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase">
          <Link
            href="/dashboard"
            className={`py-1.5 px-3 transition-colors rounded-md ${
              !isReportsRoute
                ? "bg-[#141413] text-[#FAF9F5] font-bold"
                : "text-[#5E5D59] hover:text-[#141413] hover:bg-[#F0EEE6]"
            }`}
          >
            Satellite Map
          </Link>

          <Link
            href="/reports"
            className={`py-1.5 px-3 transition-colors rounded-md inline-flex items-center gap-1.5 ${
              isReportsRoute
                ? "bg-[#141413] text-[#FAF9F5] font-bold"
                : "text-[#5E5D59] hover:text-[#141413] hover:bg-[#F0EEE6] border border-[#E2DFD5]"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Reports</span>
          </Link>
        </nav>

        {/* Right: Manual FIRMS Sync & Account Menu */}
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
            className={`px-3 py-1.5 border rounded-md inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold transition-colors ${
              canSync
                ? "border-[#D97757] text-[#B85A3A] hover:bg-[#FDF2EE] bg-white cursor-pointer"
                : "border-[#E2DFD5] text-[#87867F] bg-[#F0EEE6] cursor-not-allowed"
            } disabled:opacity-60`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            <span>{syncMutation.isPending ? "Syncing..." : "Sync FIRMS"}</span>
          </button>

          {/* Account Details & Sign Out Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsAccountOpen(!isAccountOpen)}
              title="Account Details & Sign Out"
              className="px-2.5 py-1.5 border border-[#DEDCD1] hover:border-[#141413] rounded-md flex items-center gap-1.5 text-xs font-medium text-[#141413] bg-white hover:bg-[#F0EEE6] transition-colors cursor-pointer"
            >
              <span>👤</span>
              <span className="hidden sm:inline font-sans text-[11px] font-semibold">
                {currentUser.role === "central_admin"
                  ? "Central Admin"
                  : currentUser.role === "admin"
                    ? "Regional Admin"
                    : currentUser.districtName || (currentUser.role === "observer" ? "Observer" : "Unassigned")}
              </span>
              <span className="text-[9px] text-[#87867F]">▼</span>
            </button>

            {isAccountOpen && (
              <div className="absolute right-0 top-9 z-50 w-72 bg-white border border-[#DEDCD1] rounded-md shadow-xl p-3 space-y-2.5 text-xs font-sans">
                <div className="font-bold border-b border-[#E2DFD5] pb-1.5 text-[11px] text-[#87867F] uppercase tracking-[0.1em] flex items-center justify-between">
                  <span>Account Details</span>
                  <span
                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded-xs font-bold ${
                      currentUser.role === "central_admin"
                        ? "bg-[#FDF2EE] text-[#B85A3A]"
                        : currentUser.role === "admin"
                          ? "bg-[#F0EEE6] text-[#141413]"
                          : currentUser.role === "observer"
                            ? "bg-[#F0EEE6] text-[#5E5D59]"
                            : isReadOnlyUser(currentUser)
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {currentUser.role === "central_admin"
                      ? "CENTRAL"
                      : currentUser.role === "admin"
                        ? "REGIONAL"
                        : currentUser.role === "observer"
                          ? "OBSERVER"
                          : isReadOnlyUser(currentUser)
                            ? "UNASSIGNED"
                            : currentUser.districtName?.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="font-bold text-[#141413] text-sm">{currentUser.name}</div>
                  <div className="text-[11px] text-[#5E5D59]">{currentUser.designation}</div>
                  <div className="text-[11px] font-mono text-[#87867F]">{currentUser.email}</div>
                  <div className="text-[11px] text-[#5E5D59] pt-1">
                    <span className="text-[#87867F]">Jurisdiction: </span>
                    <span className="font-semibold text-[#141413]">
                      {currentUser.districtName
                        ? `${currentUser.districtName}${currentUser.state ? `, ${currentUser.state}` : ""}`
                        : currentUser.roleLabel}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2DFD5]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountOpen(false);
                      handleSignOut();
                    }}
                    className="w-full py-1.5 px-2.5 border border-[#EAC3B5] bg-[#FDF2EE] hover:bg-[#F9E3DA] rounded-md inline-flex items-center justify-center gap-1.5 text-[11px] text-[#B85A3A] hover:text-[#8E3F24] font-semibold cursor-pointer transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Sign Out</span>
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
              : "bg-[#F0EEE6] border-[#E2DFD5] text-[#141413]"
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
