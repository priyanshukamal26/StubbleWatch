// SYLLABUS: Routing -> Custom Not-Found UI Convention (Next.js Unit I)
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFA] p-6 font-sans">
      <div className="max-w-md w-full bg-white border border-slate-300 p-6 rounded-sm shadow-xs space-y-4">
        <span className="text-xs font-mono font-bold text-[#1F7A74] uppercase tracking-wider">
          404 &bull; Sector Not Found
        </span>
        <h1 className="text-xl font-bold text-slate-900">
          The requested sector or report route does not exist.
        </h1>
        <p className="text-xs text-slate-600">
          Verify the district identifier or navigate back to the live satellite grid.
        </p>
        <div className="flex items-center gap-3 pt-2">
          <Link
            href="/dashboard"
            className="px-4 py-2 text-xs font-semibold bg-[#1F7A74] text-white rounded-sm hover:bg-[#1A625D]"
          >
            Open Live Dashboard
          </Link>
          <Link
            href="/reports"
            className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-sm hover:bg-slate-50"
          >
            View Reports
          </Link>
        </div>
      </div>
    </div>
  );
}
