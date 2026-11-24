// SYLLABUS: Routing -> Loading UI for /dashboard (Next.js Unit I)
export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 max-w-[1600px] mx-auto space-y-3 animate-pulse font-sans">
      <div className="h-12 bg-white border border-slate-200 rounded-xs" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-white border border-slate-200 rounded-xs" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 h-[520px] bg-white border border-slate-200 rounded-xs" />
        <div className="lg:col-span-4 h-[520px] bg-white border border-slate-200 rounded-xs" />
      </div>
    </div>
  );
}
