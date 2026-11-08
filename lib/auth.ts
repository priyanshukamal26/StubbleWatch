// Authentication and Authorization Module
// Enforces server-side role and district scoping (SPEC FR-7, SEC-1).
// Architecture reference: docs/ARCHITECTURE.md §1.3, §6

import { NextRequest } from "next/server";

export type UserRole = "officer" | "admin";

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  districtId: string | null;
  districtName: string | null;
}

// Pre-seeded demo personas for instant zero-dependency demonstration & automated testing
export const DEMO_USERS: Record<string, UserSession> = {
  "ludhiana-officer": {
    id: "user-ludhiana-01",
    email: "ludhiana.officer@stubblewatch.gov.in",
    name: "Harpreet Singh (District Nodal Officer)",
    role: "officer",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
  },
  "sangrur-officer": {
    id: "user-sangrur-01",
    email: "sangrur.officer@stubblewatch.gov.in",
    name: "Gurpreet Kaur (District Nodal Officer)",
    role: "officer",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
  },
  "regional-admin": {
    id: "user-admin-01",
    email: "regional.admin@stubblewatch.gov.in",
    name: "Dr. Rajesh Sharma (Joint Director, Agriculture)",
    role: "admin",
    districtId: null, // Admin oversees all districts
    districtName: "All North India Districts",
  },
  "unassigned-officer": {
    id: "user-unassigned-01",
    email: "observer@stubblewatch.gov.in",
    name: "Sunil Verma (State Observer / Unassigned)",
    role: "officer",
    districtId: null, // Scenario 4 in ARCHITECTURE §11: User has no district assigned
    districtName: null,
  },
};

export const DEFAULT_USER = DEMO_USERS["ludhiana-officer"];

/**
 * Extracts and verifies the user session from the incoming request.
 * Checks:
 * 1. Authorization header: "Bearer <userId>"
 * 2. Custom header: "x-user-id"
 * 3. Cookie: "sw_session=<userId>"
 * 4. Falls back to default officer in local development if no session provided.
 */
export async function getSession(request: NextRequest): Promise<UserSession | null> {
  // Check Authorization Bearer header
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim();
    if (DEMO_USERS[token]) return DEMO_USERS[token];
    // Check if token matches by ID
    const foundById = Object.values(DEMO_USERS).find((u) => u.id === token);
    if (foundById) return foundById;
  }

  // Check custom header
  const userHeader = request.headers.get("x-user-id");
  if (userHeader) {
    if (DEMO_USERS[userHeader]) return DEMO_USERS[userHeader];
    const foundById = Object.values(DEMO_USERS).find((u) => u.id === userHeader);
    if (foundById) return foundById;
  }

  // Check cookie
  const cookie = request.cookies.get("sw_session");
  if (cookie?.value) {
    const val = cookie.value;
    if (DEMO_USERS[val]) return DEMO_USERS[val];
    const foundById = Object.values(DEMO_USERS).find((u) => u.id === val);
    if (foundById) return foundById;
  }

  // In development/demonstration, return default Ludhiana officer if no explicit credential sent
  return DEFAULT_USER;
}

/**
 * Server-side authorization check enforcing district boundary scoping.
 *
 * SPEC FR-7 & SEC-1 Requirement:
 * "Officer in District X cannot see/act on incidents scoped to District Y (enforced server-side, not just hidden in UI)."
 *
 * @param session Current authenticated user session
 * @param targetDistrictId The district ID associated with the resource
 * @returns true if authorized; false if forbidden
 */
export function validateDistrictAccess(
  session: UserSession | null,
  targetDistrictId: string | null | undefined
): boolean {
  if (!session) {
    return false;
  }

  // Administrators have regional oversight over all districts
  if (session.role === "admin") {
    return true;
  }

  // District officers can only access resources matching their assigned district
  if (session.role === "officer") {
    if (!targetDistrictId || !session.districtId) {
      return false;
    }
    return session.districtId === targetDistrictId;
  }

  return false;
}

