"use server";

// SYLLABUS: Forms & Server Actions + Validation + Database Integration (Next.js Unit III & IV)
// Handles credential sign-in/sign-out, Zod-validated incident creation (with optional evidence upload),
// audit-logged status mutations, and on-demand NASA FIRMS sync with immediate cache tag expiration.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import {
  DEMO_USERS,
  canModifyIncidents,
  isCentralAdmin,
  validateDistrictAccess,
} from "@/lib/auth";
import {
  EvidenceFileSchema,
  IncidentCreateSchema,
  IncidentStatusUpdateSchema,
  LoginSchema,
  extractFieldErrors,
} from "@/lib/schemas";
import {
  SESSION_COOKIE_NAME,
  SIGNED_OUT_COOKIE_NAME,
  getServerSession,
} from "@/lib/server-auth";
import {
  createScopedIncidentRecord,
  resolveAuthoritativeCellJurisdiction,
  runFirmsSyncPipeline,
  updateScopedIncidentStatusRecord,
} from "@/lib/monitoring-data";
import { normalizeDistrictId } from "@/lib/demo-baseline";

export interface ActionState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  redirectTo?: string;
  userKey?: string;
  incidentId?: string;
  source?: string;
}

/** Server Action: Authenticates email/password with Zod validation and sets session cookie */
export async function signInAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please correct the highlighted form errors.",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const matched = Object.entries(DEMO_USERS).find(
    ([, u]) => u.email.toLowerCase() === normalizedEmail
  );

  if (!matched) {
    return {
      status: "error",
      message: "Invalid credentials. Select one of the authorized district or central accounts below.",
    };
  }

  const [userKey, user] = matched;
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, userKey, {
    path: "/",
    maxAge: 86400,
    sameSite: "lax",
  });
  cookieStore.delete(SIGNED_OUT_COOKIE_NAME);

  const requestedFrom = String(formData.get("from") || "").trim();
  const safeRedirect =
    requestedFrom.startsWith("/") &&
    !requestedFrom.startsWith("//") &&
    !requestedFrom.startsWith("/login") &&
    !requestedFrom.startsWith("/api/")
      ? requestedFrom
      : "/dashboard";

  return {
    status: "success",
    message: `Signed in as ${user.name} (${user.roleLabel}).`,
    redirectTo: safeRedirect,
    userKey,
  };
}

/** Server Action: Clears active session cookie and enforces redirect to /login */
export async function signOutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.set(SIGNED_OUT_COOKIE_NAME, "1", {
    path: "/",
    maxAge: 86400,
    sameSite: "lax",
  });
  redirect("/login");
}

/**
 * Server Action: Creates an incident from a grid cell via HTML `<form action={...}>`.
 * Validates note + optional evidence file upload using Zod, enforces RBAC district boundaries,
 * persists to PostgreSQL/fallback, and expires the 'reports' cache tag immediately.
 */
export async function createIncidentAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await getServerSession();
  if (!session) {
    return {
      status: "error",
      message: "Unauthorized: Sign in before dispatching an incident.",
    };
  }

  if (!canModifyIncidents(session)) {
    return {
      status: "error",
      message: "Forbidden: Public observer accounts have read-only monitoring permissions.",
    };
  }

  const rawDistrictId = String(formData.get("districtId") || "").trim();
  const rawDistrictName = String(formData.get("districtName") || "").trim();

  const parsed = IncidentCreateSchema.safeParse({
    gridCellId: formData.get("gridCellId"),
    districtId: rawDistrictId || undefined,
    districtName: rawDistrictName || undefined,
    state: formData.get("state") ? String(formData.get("state")) : undefined,
    assigneeId: formData.get("assigneeId") ? String(formData.get("assigneeId")) : undefined,
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Validation failed. Check the dispatch form fields.",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  // Enforce authoritative GridCell -> District mapping server-side so client payloads cannot spoof territory
  const cellMeta = await resolveAuthoritativeCellJurisdiction(parsed.data.gridCellId);
  const targetDistrict =
    cellMeta?.districtId ||
    (rawDistrictId ? normalizeDistrictId(rawDistrictId) : null) ||
    session.districtId ||
    "dist-sangrur";

  if (
    !isCentralAdmin(session) &&
    (!validateDistrictAccess(session, targetDistrict) ||
      (rawDistrictId && !validateDistrictAccess(session, rawDistrictId)))
  ) {
    return {
      status: "error",
      message: `Forbidden (SEC-1): ${session.name} (${session.districtName}) cannot dispatch inside foreign district ${cellMeta?.districtName || rawDistrictName || targetDistrict}.`,
    };
  }

  // SYLLABUS: Forms -> Optional File Upload validation & metadata extraction
  let evidenceName: string | null = null;
  let evidenceSize: number | null = null;
  const uploadedFile = formData.get("evidence");
  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    const fileValidation = EvidenceFileSchema.safeParse({
      name: uploadedFile.name,
      size: uploadedFile.size,
      type: uploadedFile.type || "application/octet-stream",
    });
    if (!fileValidation.success) {
      return {
        status: "error",
        message: "Evidence file upload failed validation.",
        fieldErrors: {
          evidence: fileValidation.error.issues[0]?.message || "Invalid evidence file.",
        },
      };
    }
    evidenceName = fileValidation.data.name;
    evidenceSize = fileValidation.data.size;
  }

  const created = await createScopedIncidentRecord(session, {
    gridCellId: parsed.data.gridCellId,
    districtId: targetDistrict,
    districtName: cellMeta?.districtName || parsed.data.districtName,
    state: cellMeta?.state || parsed.data.state,
    assigneeId: parsed.data.assigneeId,
    note: parsed.data.note,
    evidenceName,
    evidenceSize,
  });

  // Immediately expire Next.js 16 cached reports so District & Central Admin reports match
  updateTag("reports");
  revalidatePath("/reports");
  revalidatePath("/dashboard");

  return {
    status: "success",
    incidentId: created.incident.id,
    source: created.source,
    message: `Incident ${created.incident.id} created (${created.source === "database" ? "PostgreSQL" : "Sync Store"}).`,
  };
}

/**
 * Server Action: Transitions incident status (Pending -> Under Review -> Resolved).
 */
export async function updateIncidentStatusAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await getServerSession();
  if (!session) {
    return { status: "error", message: "Unauthorized: Active session required." };
  }

  if (!canModifyIncidents(session)) {
    return {
      status: "error",
      message: "Forbidden: Observer account cannot transition incident statuses.",
    };
  }

  const incidentId = String(formData.get("incidentId") || "").trim();
  if (!incidentId) {
    return { status: "error", message: "Missing incidentId." };
  }

  const parsed = IncidentStatusUpdateSchema.safeParse({
    status: formData.get("status"),
    note: formData.get("note") || `Transitioned status via Server Action`,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Status update validation failed.",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const result = await updateScopedIncidentStatusRecord(session, incidentId, parsed.data);
  if (!result.ok) {
    return { status: "error", message: result.error };
  }

  updateTag("reports");
  revalidatePath("/reports");
  revalidatePath("/dashboard");

  return {
    status: "success",
    incidentId: result.incident.id,
    source: result.source,
    message: `Incident transitioned to '${result.incident.status}'.`,
  };
}

/** Server Action: Triggers on-demand NASA FIRMS sync & expires report cache tag */
export async function triggerManualSyncAction(): Promise<{
  ok: boolean;
  message: string;
}> {
  const session = await getServerSession();
  if (!session || !canModifyIncidents(session)) {
    return {
      ok: false,
      message: "Sign in as a District Officer or Central Admin to sync NASA FIRMS.",
    };
  }

  try {
    const syncResult = await runFirmsSyncPipeline({ days: 3, bboxScope: "india" });
    updateTag("reports");
    revalidatePath("/reports");
    revalidatePath("/dashboard");
    return {
      ok: true,
      message: `Synced ${syncResult.insideIndiaCount} India detections (${syncResult.activeGridCellsCount} active cells, DB: ${syncResult.dbStatus}).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: (err as Error).message || "NASA FIRMS sync failed.",
    };
  }
}
