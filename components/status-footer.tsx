"use client";

// Bottom Global Status Bar (Screenshot 1 & 2)
// Technical station telemetry, security clearance stamp, and archive attribution.

export default function StatusFooter() {
  return (
    <footer className="w-full bg-white border-t border-black font-mono text-[10px] text-slate-700 select-none py-2 px-3 sm:px-4">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-y-1">
        <div>
          STUBBLEWATCH SATELLITE RADAR // DEPT. OF ENVIRONMENT &amp; CLIMATE INFORMATICS
        </div>
        <div>
          STATION: 30°14&apos;N 75°50&apos;E
        </div>
        <div className="flex items-center gap-2">
          <span>SEC_CLEARANCE: LVL_04</span>
          <span>&copy; 2024 MONITORING ARCHIVE</span>
        </div>
      </div>
    </footer>
  );
}

