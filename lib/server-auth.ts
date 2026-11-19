// Server-only Session Helper (reads Next.js cookies/headers cleanly for RSC & Server Actions)
// Architecture reference: Next.js 16 Authentication with Cache Components guide
// Keeps client-safe auth helpers in lib/auth.ts separate from next/headers.

import "server-only";
import { cookies, headers } from "next/headers";
import { DEMO_USERS, DEFAULT_USER, type UserSession } from "./auth";

export const SESSION_COOKIE_NAME = "sw_session";
export const SIGNED_OUT_COOKIE_NAME = "sw_signed_out";

export function resolveUserFromToken(token?: string | null): UserSession | null {
  if (!token) return null;
  if (DEMO_USERS[token]) return DEMO_USERS[token];
  const foundById = Object.values(DEMO_USERS).find((u) => u.id === token);
  return foundById ?? null;
}

/**
 * Resolves the authenticated session for Server Components & Server Actions.
 * Returns null if explicitly signed out or when requireExplicitAuth=true without cookie.
 */
export async function getServerSession(options?: {
  requireExplicitAuth?: boolean;
}): Promise<UserSession | null> {
  const headerStore = await headers();
  const userHeader = headerStore.get("x-user-id");
  const resolvedHeaderUser = resolveUserFromToken(userHeader);
  if (resolvedHeaderUser) return resolvedHeaderUser;

  const cookieStore = await cookies();
  const signedOut = cookieStore.get(SIGNED_OUT_COOKIE_NAME)?.value === "1";
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  const resolvedCookieUser = resolveUserFromToken(sessionToken);
  if (resolvedCookieUser) return resolvedCookieUser;

  if (signedOut || options?.requireExplicitAuth) {
    return null;
  }

  return DEFAULT_USER;
}
