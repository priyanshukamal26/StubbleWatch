"use client";

// StubbleWatch Officer & Authority Sign-In Page
// Demonstrates Role-Based Access Control (RBAC) across Central and District levels.
// Architecture reference: docs/ARCHITECTURE.md §1.3

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DEMO_USERS } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = (selectedEmail?: string) => {
    setSubmitting(true);
    setError(null);

    const emailToUse = selectedEmail || email;
    const matched = Object.entries(DEMO_USERS).find(([, u]) => u.email === emailToUse);

    if (matched) {
      const [key] = matched;
      // Set session cookie for the selected persona
      document.cookie = `sw_session=${key}; path=/; max-age=86400; SameSite=Lax`;
      setTimeout(() => {
        window.location.href = "/";
      }, 150);
    } else {
      setTimeout(() => {
        setSubmitting(false);
        setError("Invalid credentials. Please select one of the authorized accounts below.");
      }, 400);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-12 sm:px-6 lg:px-8 font-sans">
      <div className="w-full max-w-xl space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm bg-slate-900 text-white font-bold text-lg shadow-sm">
            SW
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            StubbleWatch Administrative Portal
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            National Satellite Stubble Burning Monitoring &amp; District Enforcement Dashboard
          </p>
        </div>

        {/* Credentials & Persona Selection Card */}
        <div className="rounded-sm border border-slate-300 bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSignIn();
            }}
            className="space-y-4"
          >
            {error && (
              <div
                role="alert"
                className="rounded-xs bg-red-50 border border-red-200 p-3 text-xs text-red-800"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700"
              >
                Government Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@stubblewatch.gov.in"
                className="mt-1 block w-full rounded-xs border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs focus:border-slate-800 focus:outline-hidden font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1 block w-full rounded-xs border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 shadow-2xs focus:border-slate-800 focus:outline-hidden font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xs bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-black focus:outline-hidden disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? "Signing in..." : "Sign in to Dashboard"}
            </button>
          </form>

          {/* Quick RBAC Persona Switcher for Evaluation */}
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Evaluation Accounts &bull; Role-Based Access Control
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Select to login</span>
            </div>

            {/* 1. Master Central Command Account */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wide">
                Central Command (All-India Oversight)
              </span>
              <button
                type="button"
                onClick={() => {
                  setEmail(DEMO_USERS["central-admin"].email);
                  setPassword("admin123");
                  handleSignIn(DEMO_USERS["central-admin"].email);
                }}
                className="w-full flex items-center justify-between p-3 rounded-xs border border-blue-200 bg-blue-50/50 hover:bg-blue-50 text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-blue-950">
                    Dr. Rajesh Sharma &bull; Central Command
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Full national access, review &amp; direct incidents across all districts, state oversight
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-blue-700 bg-white border border-blue-200 px-2 py-0.5 rounded-xs">
                  CENTRAL ADMIN
                </span>
              </button>
            </div>

            {/* 2. District-Level Accounts (5 key districts) */}
            <div className="space-y-1.5 pt-2">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wide">
                District Authorities (District-Scoped Enforcement)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Sangrur */}
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_USERS["sangrur-officer"].email);
                    setPassword("demo123");
                    handleSignIn(DEMO_USERS["sangrur-officer"].email);
                  }}
                  className="p-2.5 rounded-xs border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Gurpreet Kaur</span>
                    <span className="text-[9px] font-mono font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-xs">
                      Sangrur (PB)
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    District Nodal Officer
                  </div>
                </button>

                {/* Ludhiana */}
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_USERS["ludhiana-officer"].email);
                    setPassword("demo123");
                    handleSignIn(DEMO_USERS["ludhiana-officer"].email);
                  }}
                  className="p-2.5 rounded-xs border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Harpreet Singh</span>
                    <span className="text-[9px] font-mono font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-xs">
                      Ludhiana (PB)
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    District Agricultural Officer
                  </div>
                </button>

                {/* Karnal */}
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_USERS["karnal-officer"].email);
                    setPassword("demo123");
                    handleSignIn(DEMO_USERS["karnal-officer"].email);
                  }}
                  className="p-2.5 rounded-xs border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Anil Kumar</span>
                    <span className="text-[9px] font-mono font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-xs">
                      Karnal (HR)
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Sub-Divisional Magistrate
                  </div>
                </button>

                {/* Bathinda */}
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_USERS["bathinda-officer"].email);
                    setPassword("demo123");
                    handleSignIn(DEMO_USERS["bathinda-officer"].email);
                  }}
                  className="p-2.5 rounded-xs border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Manpreet Singh</span>
                    <span className="text-[9px] font-mono font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-xs">
                      Bathinda (PB)
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Flying Squad In-Charge
                  </div>
                </button>

                {/* Bulandshahr */}
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_USERS["bulandshahr-officer"].email);
                    setPassword("demo123");
                    handleSignIn(DEMO_USERS["bulandshahr-officer"].email);
                  }}
                  className="p-2.5 rounded-xs border border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 text-left transition-colors cursor-pointer sm:col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Priya Verma</span>
                    <span className="text-[9px] font-mono font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-xs">
                      Bulandshahr (UP)
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Deputy Director of Agriculture (Western UP Range)
                  </div>
                </button>
              </div>
            </div>

            {/* 3. Read-Only Observer */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setEmail(DEMO_USERS["observer"].email);
                  setPassword("observer123");
                  handleSignIn(DEMO_USERS["observer"].email);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xs border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    Sunil Verma &bull; Public Observer Mode
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Read-only monitoring across India, cannot dispatch or alter incidents
                  </div>
                </div>
                <span className="text-[9px] font-mono font-bold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-xs">
                  OBSERVER
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-500">
          StubbleWatch &bull; Official National Crop Residue Fire Surveillance System
        </p>
      </div>
    </div>
  );
}
