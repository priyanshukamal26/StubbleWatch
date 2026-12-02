// SYLLABUS: Validation -> Zod schema-based validation (React Unit IV, Next.js Unit III & IV)
// Shared client & server Zod schemas ensure consistent input validation across
// React forms, Server Actions, and REST API Route Handlers.

import { z } from "zod";

export const VALID_INCIDENT_STATUSES = ["Pending", "Under Review", "Resolved"] as const;

export const LoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Government email is required.")
    .email("Please enter a valid email address."),
  password: z
    .string()
    .min(4, "Password must be at least 4 characters long."),
});

export const IncidentCreateSchema = z.object({
  gridCellId: z
    .string()
    .trim()
    .min(1, "Grid cell ID is required."),
  detectionId: z.string().trim().optional().nullable(),
  districtId: z.string().trim().optional().nullable(),
  districtName: z.string().trim().optional().nullable(),
  state: z.string().trim().optional().nullable(),
  assigneeId: z.string().trim().optional().nullable(),
  note: z
    .string()
    .trim()
    .min(5, "Inspection note must be at least 5 characters.")
    .max(500, "Inspection note must not exceed 500 characters."),
  evidenceName: z.string().trim().max(255).optional().nullable(),
  evidenceSize: z
    .number()
    .int()
    .nonnegative()
    .max(2 * 1024 * 1024, "Field evidence attachment must be 2 MB or smaller.")
    .optional()
    .nullable(),
});

export const IncidentStatusUpdateSchema = z.object({
  status: z.enum(VALID_INCIDENT_STATUSES, {
    message: "Status must be Pending, Under Review, or Resolved.",
  }),
  note: z
    .string()
    .trim()
    .min(3, "Update note must be at least 3 characters.")
    .max(500, "Update note must not exceed 500 characters."),
  assigneeName: z.string().trim().optional(),
});

export const FirmsSyncRequestSchema = z.object({
  days: z.coerce.number().int().min(1).max(5).default(3),
  bboxScope: z.enum(["india", "north"]).default("india"),
});

export const SearchQuerySchema = z.object({
  q: z.string().trim().min(1, "Enter a district name or lat,lng coordinates.").max(120),
});

export const EvidenceFileSchema = z.object({
  name: z.string().min(1),
  size: z
    .number()
    .max(2 * 1024 * 1024, "Field evidence attachment must be 2 MB or smaller."),
  type: z.string(),
});

/** Helper converting Zod safeParse issues into field -> message map without deprecated helpers */
export function extractFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] ? String(issue.path[0]) : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
