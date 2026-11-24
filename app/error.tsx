"use client";

// SYLLABUS: Routing -> Error UI Boundary Convention (Next.js Unit I)
import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("StubbleWatch route error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFA] p-6 font-sans">
      <div className="max-w-md w-full bg-white border border-slate-300 p-6 rounded-sm shadow-xs space-y-4">
        <div className="text-xs font-mono uppercase tracking-wider text-red-700 font-bold">
          Application Recovery Boundary
        </div>
        <h1 className="text-lg font-bold text-slate-900">
          Something unexpected interrupted this view.
        </h1>
        <p className="text-xs text-slate-600 leading-relaxed">
          {error.message || "A temporary data or network error occurred."}
        </p>
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-sm hover:bg-black cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-sm hover:bg-slate-50"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
