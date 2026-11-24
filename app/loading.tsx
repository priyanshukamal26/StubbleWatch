// SYLLABUS: Routing -> Global Loading UI Convention (Next.js Unit I)
export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFA] font-sans">
      <div className="flex flex-col items-center gap-3 p-6 bg-white border border-slate-200 rounded-sm shadow-xs">
        <div className="h-7 w-7 border-2 border-[#1F7A74] border-t-transparent animate-spin rounded-full" />
        <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
          Loading StubbleWatch Workspace...
        </span>
      </div>
    </div>
  );
}
