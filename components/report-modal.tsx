"use client";

// SYLLABUS: Intercepting + Parallel Routes Modal Shell (Next.js Unit VI)
// Allows deep linking & backwards/Escape dismissal via router.back().

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export default function ReportModal({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const router = useRouter();

  const closeModal = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/reports");
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (typeof window !== "undefined" && window.history.length > 1) {
          router.back();
        } else {
          router.push("/reports");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
    >
      <div
        aria-hidden="true"
        onClick={closeModal}
        className="absolute inset-0"
      />
      <div className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white border border-slate-300 rounded-sm shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between sticky top-0">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {title}
          </span>
          <button
            type="button"
            onClick={closeModal}
            className="px-2 py-1 text-xs font-semibold text-slate-600 hover:text-black border border-slate-300 bg-white rounded-xs cursor-pointer"
          >
            Close ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
