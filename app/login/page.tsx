"use client";

// StubbleWatch Officer & Authority Sign-In Page
// SYLLABUS: Form Handling, Server Actions (useActionState), Zod Validation,
// Context API session update, and Protected Route redirect (?from=...).

import { Suspense, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { DEMO_USERS } from "@/lib/auth";
import { useUser } from "@/lib/user-context";
import { signInAction, type ActionState } from "@/app/actions/auth";
import { LoginSchema, extractFieldErrors } from "@/lib/schemas";
import GlobalLoadingView from "@/components/global-loading";

const INITIAL_STATE: ActionState = { status: "idle" };

function resolveSafeRedirect(rawFrom: string): string {
  const trimmed = rawFrom.trim();
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.startsWith("/login") &&
    !trimmed.startsWith("/api/")
  ) {
    return trimmed;
  }
  return "/dashboard";
}

function LoginFormContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const redirectFrom = searchParams.get("from") || "";
  const { setUserKey } = useUser();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedAccountKey, setSelectedAccountKey] = useState<string | null>(null);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const [formState, dispatchLogin, isPending] = useActionState(
    signInAction,
    INITIAL_STATE
  );

  // Sync cookie/Context, reset stale caches, and navigate cleanly on Server Action success
  useEffect(() => {
    if (formState.status === "success" && formState.redirectTo) {
      if (formState.userKey) {
        setUserKey(formState.userKey);
      } else {
        const matched = Object.entries(DEMO_USERS).find(
          ([, u]) => u.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (matched) {
          setUserKey(matched[0]);
        }
      }
      queryClient.invalidateQueries();
      router.push(resolveSafeRedirect(formState.redirectTo));
      router.refresh();
    }
  }, [formState, email, setUserKey, queryClient, router]);

  const handleSelectPresetAccount = (key: string) => {
    const persona = DEMO_USERS[key];
    if (!persona) return;
    setSelectedAccountKey(key);
    setEmail(persona.email);
    setPassword("");
    setClientErrors({});
    passwordInputRef.current?.focus();
  };

  const handleSubmitValidation = (e: React.FormEvent<HTMLFormElement>) => {
    const check = LoginSchema.safeParse({ email, password });
    if (!check.success) {
      e.preventDefault();
      setClientErrors(extractFieldErrors(check.error));
    } else {
      setClientErrors({});
    }
  };

  const emailError = clientErrors.email || formState.fieldErrors?.email;
  const passwordError = clientErrors.password || formState.fieldErrors?.password;

  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="text-center">
        <Link
          href="/"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#141413] text-[#FAF9F5] font-bold text-lg shadow-xs hover:bg-[#2A2A27] transition-colors"
        >
          SW
        </Link>
        <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-[#141413]">
          StubbleWatch Administrative Portal
        </h1>
        <p className="mt-1 text-xs text-[#5E5D59]">
          National Satellite Stubble Burning Monitoring &amp; District Enforcement Dashboard
        </p>
      </div>

      {redirectFrom && (
        <div
          role="status"
          className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
        >
          Authentication required to access <code>{redirectFrom}</code>. Sign in below to continue.
        </div>
      )}

      <div className="rounded-md border border-[#DEDCD1] bg-white p-6 sm:p-8 shadow-2xs space-y-5">
        <form
          action={dispatchLogin}
          onSubmit={handleSubmitValidation}
          noValidate
          className="space-y-4"
        >
          <input type="hidden" name="from" value={redirectFrom} />

          {formState.status === "error" && formState.message && (
            <div
              role="alert"
              className="rounded-md bg-red-50 border border-red-200 p-3 text-xs text-red-800"
            >
              {formState.message}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-[#5E5D59]">
              Government Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSelectedAccountKey(null);
                if (clientErrors.email) setClientErrors((prev) => ({ ...prev, email: "" }));
              }}
              aria-invalid={Boolean(emailError)}
              placeholder="officer@stubblewatch.gov.in"
              className="mt-1 block w-full rounded-md border border-[#DEDCD1] bg-[#FAF9F5] px-3 py-2 text-xs text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-hidden font-mono transition-colors"
            />
            {emailError && (
              <p role="alert" className="mt-1 text-[11px] text-red-600">
                {emailError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-[#5E5D59]">
              Password
            </label>
            <input
              ref={passwordInputRef}
              id="password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (clientErrors.password) setClientErrors((prev) => ({ ...prev, password: "" }));
              }}
              aria-invalid={Boolean(passwordError)}
              placeholder="Enter password"
              className="mt-1 block w-full rounded-md border border-[#DEDCD1] bg-[#FAF9F5] px-3 py-2 text-xs text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-hidden font-mono transition-colors"
            />
            {passwordError && (
              <p role="alert" className="mt-1 text-[11px] text-red-600">
                {passwordError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-md bg-[#141413] px-4 py-2.5 text-xs font-semibold text-[#FAF9F5] shadow-2xs hover:bg-[#2A2A27] focus:outline-hidden disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isPending ? "Signing in..." : "Sign in to Dashboard"}
          </button>
        </form>

        {/* Quick RBAC Persona Switcher */}
        <div className="border-t border-[#E2DFD5] pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#141413]">
              Evaluation Accounts &bull; Role-Based Access Control
            </span>
            <span className="text-[10px] text-[#87867F] font-mono">Select to Autofill Email</span>
          </div>

          {/* Central & Regional Admins */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-[#B85A3A] uppercase tracking-[0.08em]">
              Central &amp; Regional Command (All-India Oversight &amp; Audit Reopen)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectPresetAccount("central-admin")}
                className={`flex flex-col justify-between p-3 rounded-md border text-left transition-colors cursor-pointer ${
                  selectedAccountKey === "central-admin"
                    ? "border-[#141413] ring-1 ring-[#141413] bg-[#FDF2EE]"
                    : "border-[#EAC3B5] bg-[#FDF2EE]/60 hover:bg-[#FDF2EE]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-xs font-bold text-[#141413]">Dr. Rajesh Sharma</span>
                  <span className="text-[9px] font-mono font-bold text-[#B85A3A] bg-white border border-[#EAC3B5] px-1.5 py-0.5 rounded-xs">
                    CENTRAL
                  </span>
                </div>
                <div className="text-[10px] text-[#5E5D59] mt-1">
                  Director General • All India Access &amp; Audit Reopen
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPresetAccount("regional-admin")}
                className={`flex flex-col justify-between p-3 rounded-md border text-left transition-colors cursor-pointer ${
                  selectedAccountKey === "regional-admin"
                    ? "border-[#141413] ring-1 ring-[#141413] bg-[#F0EEE6]"
                    : "border-[#DEDCD1] bg-[#FAF9F5] hover:bg-[#F0EEE6]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-xs font-bold text-[#141413]">Dr. Meera Nair</span>
                  <span className="text-[9px] font-mono font-bold text-[#5E5D59] bg-white border border-[#DEDCD1] px-1.5 py-0.5 rounded-xs">
                    REGIONAL
                  </span>
                </div>
                <div className="text-[10px] text-[#5E5D59] mt-1">
                  Joint Director • Multi-State Oversight &amp; Escalations
                </div>
              </button>
            </div>
          </div>

          {/* 5 District Officers */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-[0.08em]">
              District Authorities (District-Scoped Enforcement)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { key: "sangrur-officer", badge: "Sangrur (PB)" },
                { key: "ludhiana-officer", badge: "Ludhiana (PB)" },
                { key: "karnal-officer", badge: "Karnal (HR)" },
                { key: "bathinda-officer", badge: "Bathinda (PB)" },
                { key: "bulandshahr-officer", badge: "Bulandshahr (UP)" },
              ].map((item, idx) => {
                const u = DEMO_USERS[item.key];
                const isSelected = selectedAccountKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectPresetAccount(item.key)}
                    className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[#141413] ring-1 ring-[#141413] bg-emerald-50/70"
                        : "border-[#DEDCD1] hover:border-[#141413]/40 bg-[#FAF9F5] hover:bg-white"
                    } ${idx === 4 ? "sm:col-span-2" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#141413]">{u.name}</span>
                      <span className="text-[9px] font-mono font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-xs">
                        {item.badge}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#5E5D59] mt-0.5">{u.roleLabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Read-Only Evaluation Accounts */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[10px] font-bold text-[#5E5D59] uppercase tracking-[0.08em]">
              Read-Only Accounts (Audit Inspection Only • Writes Return HTTP 403)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectPresetAccount("observer")}
                className={`flex flex-col justify-between p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  selectedAccountKey === "observer"
                    ? "border-[#141413] ring-1 ring-[#141413] bg-[#F0EEE6]"
                    : "border-[#DEDCD1] bg-[#FAF9F5] hover:bg-[#F0EEE6]"
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <span className="text-xs font-bold text-[#141413]">Sunil Verma</span>
                  <span className="text-[9px] font-mono font-bold text-[#5E5D59] bg-white border border-[#DEDCD1] px-1.5 py-0.5 rounded-xs">
                    OBSERVER
                  </span>
                </div>
                <div className="text-[10px] text-[#5E5D59] mt-1">
                  Public environmental monitor • National read-only view
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPresetAccount("unassigned-officer")}
                className={`flex flex-col justify-between p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  selectedAccountKey === "unassigned-officer"
                    ? "border-[#141413] ring-1 ring-[#141413] bg-amber-50"
                    : "border-amber-200 bg-amber-50/50 hover:bg-amber-50"
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <span className="text-xs font-bold text-amber-950">Vikram Patel</span>
                  <span className="text-[9px] font-mono font-bold text-amber-800 bg-white border border-amber-300 px-1.5 py-0.5 rounded-xs">
                    UNASSIGNED
                  </span>
                </div>
                <div className="text-[10px] text-amber-900/80 mt-1">
                  Probationary officer • Pending district assignment (Read-Only)
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#87867F]">
        StubbleWatch &bull; Official National Crop Residue Fire Surveillance System
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F5] text-[#141413] px-4 py-12 sm:px-6 lg:px-8 font-sans">
      <Suspense fallback={<GlobalLoadingView label="Loading Sign-In Portal..." />}>
        <LoginFormContent />
      </Suspense>
    </div>
  );
}
