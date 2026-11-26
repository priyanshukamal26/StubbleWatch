"use client";

// SYLLABUS: Component Design -> Reusable functional UI abstraction (React Unit II)
// Implements FRONTEND_DESIGN §4: Semantic color tokens + text label (never color-only for accessibility).

interface IncidentStatusBadgeProps {
  status: string;
  compact?: boolean;
}

export default function IncidentStatusBadge({
  status,
  compact = false,
}: IncidentStatusBadgeProps) {
  const styles =
    status === "Resolved"
      ? "bg-emerald-100 text-emerald-900 border-emerald-300"
      : status === "Under Review"
      ? "bg-amber-100 text-amber-900 border-amber-300"
      : "bg-slate-200 text-slate-800 border-slate-300";

  const dotColor =
    status === "Resolved"
      ? "bg-emerald-600"
      : status === "Under Review"
      ? "bg-amber-600"
      : "bg-slate-600";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xs border font-mono font-semibold uppercase tracking-wide ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-[11px]"
      } ${styles}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
