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
      ? "bg-emerald-50 text-emerald-900 border-emerald-200"
      : status === "Under Review"
      ? "bg-[#FDF2EE] text-[#B85A3A] border-[#EAC3B5]"
      : "bg-[#F0EEE6] text-[#141413] border-[#DEDCD1]";

  const dotColor =
    status === "Resolved"
      ? "bg-emerald-600"
      : status === "Under Review"
      ? "bg-[#D97757]"
      : "bg-[#5E5D59]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-semibold uppercase tracking-wide ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-[11px]"
      } ${styles}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
