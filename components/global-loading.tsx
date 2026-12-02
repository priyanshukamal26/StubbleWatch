// Unified Global Loading Page View
// Shared by app/loading.tsx (server Suspense fallback) and GlobalNavigationLoader (0ms transition overlay).

export default function GlobalLoadingView({
  overlay = false,
  label = "Loading StubbleWatch...",
}: {
  overlay?: boolean;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={
        overlay
          ? "fixed inset-0 z-[9999] flex min-h-screen w-full flex-col items-center justify-center bg-[#F8FAFA] text-slate-900 font-sans"
          : "flex min-h-screen w-full flex-col items-center justify-center bg-[#F8FAFA] text-slate-900 font-sans"
      }
    >
      <div className="flex flex-col items-center gap-4 px-8 py-7 bg-white border border-slate-300 rounded-xs shadow-sm max-w-xs w-full mx-4 text-center">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-[#1F7A74] text-white rounded-xs flex items-center justify-center font-bold text-[10px]">
            SW
          </div>
          <span className="font-bold tracking-tight text-base text-slate-900">
            STUBBLEWATCH
          </span>
          <span className="bg-slate-900 text-white px-1.5 py-0.5 text-[9px] font-semibold tracking-wide rounded-xs">
            GOV.IN
          </span>
        </div>

        <div
          className="h-8 w-8 border-2 border-[#1F7A74] border-t-transparent animate-spin rounded-full"
          aria-hidden="true"
        />

        <div className="space-y-1">
          <p className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            {label}
          </p>
          <p className="text-[11px] text-slate-500">
            Satellite Fire Surveillance &amp; District Workflow
          </p>
        </div>
      </div>
    </div>
  );
}
