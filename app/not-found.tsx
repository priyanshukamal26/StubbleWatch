// SYLLABUS: Routing -> Custom Not-Found UI Convention (Next.js Unit I)
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F5] text-[#141413] p-6 font-sans">
      <div className="max-w-md w-full bg-white border border-[#DEDCD1] p-6 rounded-md shadow-2xs space-y-4">
        <span className="text-[11px] font-mono font-bold text-[#B85A3A] uppercase tracking-[0.12em]">
          404 &bull; Sector Not Found
        </span>
        <h1 className="text-xl font-bold text-[#141413]">
          The requested sector or report route does not exist.
        </h1>
        <p className="text-xs text-[#5E5D59]">
          Verify the district identifier or navigate back to the live satellite grid.
        </p>
        <div className="flex items-center gap-3 pt-2">
          <Link
            href="/dashboard"
            className="px-4 py-2 text-xs font-semibold bg-[#141413] text-[#FAF9F5] rounded-md hover:bg-[#2A2A27] transition-colors"
          >
            Open Live Dashboard
          </Link>
          <Link
            href="/reports"
            className="px-4 py-2 text-xs font-semibold border border-[#DEDCD1] text-[#141413] rounded-md hover:bg-[#F0EEE6] transition-colors"
          >
            View Reports
          </Link>
        </div>
      </div>
    </div>
  );
}
