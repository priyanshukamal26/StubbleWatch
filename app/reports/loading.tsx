export default function ReportsLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-20 bg-white border border-slate-200 rounded-xs" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-white border border-slate-200 rounded-xs" />
        ))}
      </div>
      <div className="h-64 bg-white border border-slate-200 rounded-xs" />
    </div>
  );
}
