"use client";

// StubbleWatch Officer Sign-In Page
// Front-end login form with quick persona switching for demonstration (FRONTEND_DESIGN §5).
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
        router.push("/");
        router.refresh();
      }, 300);
    } else {
      setTimeout(() => {
        setSubmitting(false);
        setError("Couldn't sign you in — check your details and try again.");
      }, 400);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-brand-600 text-white font-bold text-lg shadow-sm">
            SW
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Sign in to StubbleWatch
          </h1>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            North India Satellite Fire Monitoring & District Enforcement Portal
          </p>
        </div>

        {/* Credentials Card */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-xs">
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
                className="rounded-md bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 p-3 text-xs text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Official Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@stubblewatch.gov.in"
                className="mt-1 block w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] shadow-2xs focus:border-brand-500 focus:outline-hidden focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[var(--text-secondary)]"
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
                className="mt-1 block w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] shadow-2xs focus:border-brand-500 focus:outline-hidden focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand-700 focus:outline-hidden focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {/* Quick Persona Switcher for Evaluation and Live Demo */}
          <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
              One-Click Demo Personas (Evaluation Mode)
            </span>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("ludhiana.officer@stubblewatch.gov.in");
                  setPassword("demo123");
                  handleSignIn("ludhiana.officer@stubblewatch.gov.in");
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-primary)] text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    Harpreet Singh
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    District Nodal Officer · Ludhiana, Punjab
                  </div>
                </div>
                <span className="text-[10px] font-medium text-brand-600 bg-brand-50 dark:bg-brand-950 px-2 py-0.5 rounded">
                  Ludhiana
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail("sangrur.officer@stubblewatch.gov.in");
                  setPassword("demo123");
                  handleSignIn("sangrur.officer@stubblewatch.gov.in");
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-primary)] text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    Gurpreet Kaur
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    District Nodal Officer · Sangrur, Punjab
                  </div>
                </div>
                <span className="text-[10px] font-medium text-brand-600 bg-brand-50 dark:bg-brand-950 px-2 py-0.5 rounded">
                  Sangrur
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail("regional.admin@stubblewatch.gov.in");
                  setPassword("demo123");
                  handleSignIn("regional.admin@stubblewatch.gov.in");
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-primary)] text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    Dr. Rajesh Sharma
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    Joint Director, Agriculture · Regional Oversight
                  </div>
                </div>
                <span className="text-[10px] font-medium text-purple-600 bg-purple-50 dark:bg-purple-950 px-2 py-0.5 rounded">
                  All Districts
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail("observer@stubblewatch.gov.in");
                  setPassword("demo123");
                  handleSignIn("observer@stubblewatch.gov.in");
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-primary)] text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    Sunil Verma
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">
                    State Observer · Read-Only (Unassigned District)
                  </div>
                </div>
                <span className="text-[10px] font-medium text-amber-600 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded">
                  Unassigned
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-[var(--text-secondary)]">
          StubbleWatch · Zero-Cost Sovereign Environmental Monitoring Architecture
        </p>
      </div>
    </div>
  );
}

