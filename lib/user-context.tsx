"use client";

// SYLLABUS: Hooks & Global State -> Context API + useContext (React Unit III & VI)
// Manages authenticated officer/admin persona, active session status, and role switching
// cleanly across the component tree without prop drilling.

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { DEMO_USERS, DEFAULT_USER, type UserSession } from "./auth";

interface UserContextValue {
  user: UserSession;
  userKey: string;
  isSignedOut: boolean;
  setUserKey: (key: string) => void;
  signOut: () => void;
}

const UserContext = createContext<UserContextValue | null>(null);

const listeners = new Set<() => void>();

function subscribeCookieStore(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function notifyCookieListeners() {
  for (const listener of listeners) listener();
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const raw of parts) {
    const trimmed = raw.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function getClientSessionSnapshot(): string {
  const signedOut = readCookie("sw_signed_out") === "1";
  const key = readCookie("sw_session");
  if (key && DEMO_USERS[key]) return key;
  if (signedOut) return "__signed_out__";
  return "central-admin";
}

function getServerSessionSnapshot(): string {
  return "central-admin";
}

export function UserProvider({ children }: { children: ReactNode }) {
  // React 19 useSyncExternalStore keeps SSR/hydration safe without setState-in-effect warnings
  const snapshotKey = useSyncExternalStore(
    subscribeCookieStore,
    getClientSessionSnapshot,
    getServerSessionSnapshot
  );

  const isSignedOut = snapshotKey === "__signed_out__";
  const userKey = isSignedOut ? "central-admin" : snapshotKey;
  const user = useMemo(
    () => DEMO_USERS[userKey] || DEFAULT_USER,
    [userKey]
  );

  // SYLLABUS: useCallback -> stable callback references passed through Context
  const setUserKey = useCallback((nextKey: string) => {
    if (!DEMO_USERS[nextKey]) return;
    document.cookie = `sw_session=${encodeURIComponent(nextKey)}; path=/; max-age=86400; SameSite=Lax`;
    document.cookie = `sw_signed_out=; path=/; max-age=0; SameSite=Lax`;
    notifyCookieListeners();
  }, []);

  const signOut = useCallback(() => {
    document.cookie = `sw_session=; path=/; max-age=0; SameSite=Lax`;
    document.cookie = `sw_signed_out=1; path=/; max-age=86400; SameSite=Lax`;
    notifyCookieListeners();
  }, []);

  const value = useMemo<UserContextValue>(
    () => ({
      user,
      userKey,
      isSignedOut,
      setUserKey,
      signOut,
    }),
    [user, userKey, isSignedOut, setUserKey, signOut]
  );

  return <UserContext value={value}>{children}</UserContext>;
}

/** Custom hook consuming UserContext with invariant boundary guard */
export function useUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error("useUser must be used within a <UserProvider>.");
  }
  return ctx;
}
