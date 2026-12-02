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
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F5] text-[#141413] p-6 font-sans">
      <div className="max-w-md w-full bg-white border border-[#DEDCD1] p-6 rounded-md shadow-2xs space-y-4">
        <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#B85A3A] font-bold">
          Application Recovery Boundary
        </div>
        <h1 className="text-lg font-bold text-[#141413]">
          Something unexpected interrupted this view.
        </h1>
        <p className="text-xs text-[#5E5D59] leading-relaxed">
          {error.message || "A temporary data or network error occurred."}
        </p>
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 text-xs font-semibold bg-[#141413] text-[#FAF9F5] rounded-md hover:bg-[#2A2A27] cursor-pointer transition-colors"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-4 py-2 text-xs font-semibold border border-[#DEDCD1] text-[#141413] rounded-md hover:bg-[#F0EEE6] transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
