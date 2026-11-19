// SYLLABUS: Routing & Advanced Next.js Features -> Protected Routes & Proxy (Next.js Unit IV & VI)
// Note: Next.js 16 replaces `middleware.ts` with `proxy.ts` (`export function proxy`).
// Handles optimistic route protection redirects and propagates RBAC trace headers.

import { NextResponse, type NextRequest } from "next/server";
import { DEMO_USERS } from "@/lib/auth";

const PROTECTED_PATHS = ["/reports", "/report"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const sessionKey = request.cookies.get("sw_session")?.value;
  const signedOut = request.cookies.get("sw_signed_out")?.value === "1";
  const headerUser = request.headers.get("x-user-id");

  const hasMalformedSessionCookie = Boolean(sessionKey && !DEMO_USERS[sessionKey]);
  const hasValidSession = Boolean(
    (sessionKey && DEMO_USERS[sessionKey]) || headerUser
  );

  // Reject tampered/invalid session cookies immediately across all protected routes
  if (hasMalformedSessionCookie && !headerUser) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", `${pathname}${search}`);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete("sw_session");
    return res;
  }

  // 1. Protect report/verification routes strictly unless authenticated
  const isProtectedReportRoute = PROTECTED_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtectedReportRoute && !hasValidSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // 2. If user explicitly signed out, also gate /dashboard behind /login
  if (
    (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) &&
    signedOut &&
    !hasValidSession
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Propagate lightweight session & locale metadata headers downstream
  const requestHeaders = new Headers(request.headers);
  const resolvedRole = sessionKey && DEMO_USERS[sessionKey]
    ? DEMO_USERS[sessionKey].role
    : hasValidSession
    ? "header_authenticated"
    : "demo_default";
  requestHeaders.set("x-sw-role", resolvedRole);
  requestHeaders.set("x-sw-proxy", "nextjs-16-proxy");

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("x-sw-auth-mode", resolvedRole);
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/report/:path*", "/reports/:path*"],
};
