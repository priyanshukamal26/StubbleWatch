"use client";

export default function ReportsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-6 bg-[#FDF2EE] border border-[#EAC3B5] rounded-md space-y-3 text-xs text-[#141413]">
      <h2 className="font-bold text-sm text-[#B85A3A]">Failed to Render Reports View</h2>
      <p className="text-[#5E5D59]">{error.message || "Unexpected report aggregation error."}</p>
      <button
        type="button"
        onClick={() => reset()}
        className="px-3.5 py-1.5 bg-[#141413] text-[#FAF9F5] hover:bg-[#2A2A27] font-semibold rounded-md cursor-pointer transition-colors"
      >
        Retry
      </button>
    </div>
  );
}
