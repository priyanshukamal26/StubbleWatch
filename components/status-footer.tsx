"use client";

// Clean administrative status footer

export default function StatusFooter() {
  return (
    <footer className="w-full bg-white border-t border-slate-300 font-sans text-[11px] text-slate-600 select-none py-2.5 px-4">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-y-1">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800">StubbleWatch</span>
          <span>&bull;</span>
          <span>National Satellite-Based Crop Burning Detection &amp; Administrative Dashboard</span>
        </div>
        <div className="flex items-center gap-4 text-slate-500 font-mono text-[10px]">
          <span>Survey of India Boundary Baseline</span>
          <span>&bull;</span>
          <span>NASA FIRMS VIIRS &bull; MODIS Telemetry</span>
        </div>
      </div>
    </footer>
  );
}
