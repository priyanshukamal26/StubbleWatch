"use client";

export default function ReportsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-6 bg-red-50 border border-red-300 rounded-xs space-y-3 text-xs text-red-900">
      <h2 className="font-bold text-sm">Failed to Render Reports View</h2>
      <p>{error.message || "Unexpected report aggregation error."}</p>
      <button
        type="button"
        onClick={() => reset()}
        className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-xs cursor-pointer"
      >
        Retry
      </button>
    </div>
  );
}
