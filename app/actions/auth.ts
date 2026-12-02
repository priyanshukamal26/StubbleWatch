"use server";

// Authentication Server Actions (cookie session management for /login)

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_ACCOUNT_PASSWORD, DEMO_USERS } from "@/lib/auth";
import { LoginSchema, extractFieldErrors } from "@/lib/schemas";
import { SESSION_COOKIE_NAME, SIGNED_OUT_COOKIE_NAME } from "@/lib/server-auth";

export interface ActionState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  redirectTo?: string;
  userKey?: string;
}

/** Authenticates email/password with Zod validation and sets session cookie */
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
      fieldErrors: {
        email: "No authorized account matches this email address.",
      },
    };
  }

  if (parsed.data.password !== DEMO_ACCOUNT_PASSWORD) {
    return {
      status: "error",
      message: "Incorrect password. Please enter the account password and try again.",
      fieldErrors: {
        password: "Incorrect password.",
      },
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

/** Clears active session cookie and redirects to /login */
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
