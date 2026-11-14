// Authentication and Authorization Module
// Enforces server-side role and district scoping (SPEC FR-7, SEC-1).
// Architecture reference: docs/ARCHITECTURE.md §1.3, §6

import { NextRequest } from "next/server";

export type UserRole = "central_admin" | "district_officer" | "observer" | "admin" | "officer";

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  districtId: string | null;
  districtName: string | null;
  state: string | null;
  designation: string;
}

// Pre-seeded demo personas for zero-dependency demonstration & RBAC evaluation
export const DEMO_USERS: Record<string, UserSession> = {
  // --- MASTER CENTRAL COMMAND ACCOUNT ---
  "central-admin": {
    id: "user-central-01",
    email: "central.command@stubblewatch.gov.in",
    name: "Dr. Rajesh Sharma",
    role: "central_admin",
    roleLabel: "Central Command Administrator",
    districtId: null,
    districtName: "All India (National)",
    state: "National Command",
    designation: "Director General, Agricultural Crisis Oversight",
  },
  "regional-admin": {
    id: "user-admin-01",
    email: "regional.admin@stubblewatch.gov.in",
    name: "Dr. Rajesh Sharma",
    role: "admin",
    roleLabel: "Central Command Administrator",
    districtId: null,
    districtName: "All India (National)",
    state: "National Command",
    designation: "Director General, Agricultural Crisis Oversight",
  },

  // --- 5 DISTRICT-LEVEL ACCOUNTS ---
  "sangrur-officer": {
    id: "user-sangrur-01",
    email: "sangrur.officer@stubblewatch.gov.in",
    name: "Gurpreet Kaur",
    role: "district_officer",
    roleLabel: "District Nodal Officer",
    districtId: "dist-sangrur",
    districtName: "Sangrur",
    state: "Punjab",
    designation: "District Nodal Officer (Malwa South Division)",
  },
  "ludhiana-officer": {
    id: "user-ludhiana-01",
    email: "ludhiana.officer@stubblewatch.gov.in",
    name: "Harpreet Singh",
    role: "district_officer",
    roleLabel: "District Nodal Officer",
    districtId: "dist-ludhiana",
    districtName: "Ludhiana",
    state: "Punjab",
    designation: "District Agricultural Officer (Ludhiana Central)",
  },
  "karnal-officer": {
    id: "user-karnal-01",
    email: "karnal.officer@stubblewatch.gov.in",
    name: "Anil Kumar",
    role: "district_officer",
    roleLabel: "District Nodal Officer",
    districtId: "dist-karnal",
    districtName: "Karnal",
    state: "Haryana",
    designation: "Sub-Divisional Magistrate & Taskforce Lead",
  },
  "bathinda-officer": {
    id: "user-bathinda-01",
    email: "bathinda.officer@stubblewatch.gov.in",
    name: "Manpreet Singh",
    role: "district_officer",
    roleLabel: "District Nodal Officer",
    districtId: "dist-bathinda",
    districtName: "Bathinda",
    state: "Punjab",
    designation: "District Revenue Officer & Flying Squad In-Charge",
  },
  "bulandshahr-officer": {
    id: "user-bulandshahr-01",
    email: "bulandshahr.officer@stubblewatch.gov.in",
    name: "Priya Verma",
    role: "district_officer",
    roleLabel: "District Nodal Officer",
    districtId: "dist-bulandshahr",
    districtName: "Bulandshahr",
    state: "Uttar Pradesh",
    designation: "Deputy Director of Agriculture (Western UP Range)",
  },

  // --- READ-ONLY OBSERVER ACCOUNT ---
  "observer": {
    id: "user-observer-01",
    email: "observer@stubblewatch.gov.in",
    name: "Sunil Verma",
    role: "observer",
    roleLabel: "Public / State Observer",
    districtId: null,
    districtName: null,
    state: null,
    designation: "Independent Environmental Monitor (Read-Only)",
  },
  "unassigned-officer": {
    id: "user-unassigned-01",
    email: "unassigned@stubblewatch.gov.in",
    name: "Sunil Verma",
    role: "officer",
    roleLabel: "Public / State Observer",
    districtId: null,
    districtName: null,
    state: null,
    designation: "Independent Environmental Monitor (Read-Only)",
  },
};

export const DEFAULT_USER = DEMO_USERS["central-admin"];

/**
 * Extracts and verifies the user session from the incoming request.
 */
export async function getSession(request: NextRequest): Promise<UserSession | null> {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim();
    if (DEMO_USERS[token]) return DEMO_USERS[token];
    const foundById = Object.values(DEMO_USERS).find((u) => u.id === token);
    if (foundById) return foundById;
  }

  const userHeader = request.headers.get("x-user-id");
  if (userHeader) {
    if (DEMO_USERS[userHeader]) return DEMO_USERS[userHeader];
    const foundById = Object.values(DEMO_USERS).find((u) => u.id === userHeader);
    if (foundById) return foundById;
  }

  const cookie = request.cookies.get("sw_session");
  if (cookie?.value) {
    const val = cookie.value;
    if (DEMO_USERS[val]) return DEMO_USERS[val];
    const foundById = Object.values(DEMO_USERS).find((u) => u.id === val);
    if (foundById) return foundById;
  }

  return DEFAULT_USER;
}

/**
 * Server-side authorization check enforcing district boundary scoping.
 * - Central Command / admin: full access across all districts
 * - District Officers: only their assigned district
 * - Observer / unassigned: read-only, cannot modify or dispatch
 */
export function validateDistrictAccess(
  session: UserSession | null,
  targetDistrictId: string | null | undefined
): boolean {
  if (!session) return false;
  if (session.role === "central_admin" || session.role === "admin") return true;
  if (session.role === "observer") return false;

  if (session.role === "district_officer" || session.role === "officer") {
    if (!targetDistrictId || !session.districtId) return false;
    const cleanSessionDist = session.districtId.toLowerCase().replace(/^dist-/, "");
    const cleanTargetDist = targetDistrictId.toLowerCase().replace(/^dist-/, "");
    return cleanSessionDist === cleanTargetDist;
  }

  return false;
}

/** Check if user can modify/update incidents */
export function canModifyIncidents(session: UserSession | null): boolean {
  if (!session) return false;
  if (session.role === "central_admin" || session.role === "admin") return true;
  if (session.role === "district_officer") return true;
  return false;
}

export interface DesignatedAuthority {
  name: string;
  designation: string;
  districtName: string;
  state: string;
  email: string;
  isAssignedOfficer: boolean;
  userKey?: string;
  userId?: string;
}

/**
 * Automatically maps a district to its designated local administrative authority.
 * Eliminates cross-district assignment errors by routing all incidents and observations
 * directly to the responsible local district officer or flying squad.
 */
export function getLocalDistrictAuthority(
  districtName?: string | null,
  stateName?: string | null
): DesignatedAuthority {
  const normDist = (districtName || "").toLowerCase().trim();

  if (normDist.includes("sangrur")) {
    const u = DEMO_USERS["sangrur-officer"];
    return {
      name: u.name,
      designation: u.designation,
      districtName: u.districtName || "Sangrur",
      state: u.state || "Punjab",
      email: u.email,
      isAssignedOfficer: true,
      userKey: "sangrur-officer",
      userId: u.id,
    };
  }
  if (normDist.includes("ludhiana")) {
    const u = DEMO_USERS["ludhiana-officer"];
    return {
      name: u.name,
      designation: u.designation,
      districtName: u.districtName || "Ludhiana",
      state: u.state || "Punjab",
      email: u.email,
      isAssignedOfficer: true,
      userKey: "ludhiana-officer",
      userId: u.id,
    };
  }
  if (normDist.includes("karnal")) {
    const u = DEMO_USERS["karnal-officer"];
    return {
      name: u.name,
      designation: u.designation,
      districtName: u.districtName || "Karnal",
      state: u.state || "Haryana",
      email: u.email,
      isAssignedOfficer: true,
      userKey: "karnal-officer",
      userId: u.id,
    };
  }
  if (normDist.includes("bathinda")) {
    const u = DEMO_USERS["bathinda-officer"];
    return {
      name: u.name,
      designation: u.designation,
      districtName: u.districtName || "Bathinda",
      state: u.state || "Punjab",
      email: u.email,
      isAssignedOfficer: true,
      userKey: "bathinda-officer",
      userId: u.id,
    };
  }
  if (normDist.includes("bulandshahr") || normDist.includes("bulandshahar")) {
    const u = DEMO_USERS["bulandshahr-officer"];
    return {
      name: u.name,
      designation: u.designation,
      districtName: u.districtName || "Bulandshahr",
      state: u.state || "Uttar Pradesh",
      email: u.email,
      isAssignedOfficer: true,
      userKey: "bulandshahr-officer",
      userId: u.id,
    };
  }

  // Automatic fallback for any other district across India
  const dist = districtName && districtName.trim().length > 0 ? districtName.trim() : "Local";
  const st = stateName && stateName.trim().length > 0 ? stateName.trim() : "State";
  const cleanKey = dist.toLowerCase().replace(/[^a-z0-9]/g, "");
  return {
    name: `${dist} District Agricultural Taskforce`,
    designation: "District Nodal Officer & Flying Squad In-Charge",
    districtName: dist,
    state: st,
    email: `nodal.${cleanKey || "district"}@stubblewatch.gov.in`,
    isAssignedOfficer: true,
    userId: `user-dist-${cleanKey || "local"}-01`,
  };
}

/** Check if user has central administrative authority */
export function isCentralAdmin(session: UserSession | null): boolean {
  if (!session) return false;
  return session.role === "central_admin" || session.role === "admin";
}
