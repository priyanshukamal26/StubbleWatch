export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-primary)]">
      {/* Top Navigation Bar — FRONTEND_DESIGN §2 */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-brand-600 text-white font-semibold text-sm">
            SW
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              StubbleWatch
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              North India Fire Monitoring · Walking Skeleton
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1 text-xs">
            <span className="h-2 w-2 rounded-full bg-semantic-success" />
            <span className="font-medium text-[var(--text-secondary)]">
              Pipeline: Ready
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="rounded bg-brand-100 dark:bg-brand-950 px-2 py-0.5 font-medium text-brand-700 dark:text-brand-300">
              Demo Mode
            </span>
          </div>
        </div>
      </header>

      {/* Main Workspace — Walking Skeleton Layout */}
      <main className="flex flex-1 flex-col p-4 sm:p-6 lg:p-8">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
          {/* Status Banner */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-medium text-[var(--text-primary)]">
                  System Architecture & Walking Skeleton
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Phase 1 Walking Skeleton: App Router, Tailwind Design Tokens, and Vercel Serverless pipeline ready.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="tabular-nums text-xs font-mono text-[var(--text-secondary)]">
                  v0.1.0-alpha
                </span>
              </div>
            </div>
          </div>

          {/* Grid Layout for Map Placeholder and Inspection Queue */}
          <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Map Area Placeholder (Leaflet in P2.3) */}
            <section
              aria-label="Satellite Fire Observation Map"
              className="flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-2 min-h-[360px] justify-between"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Satellite Observation Grid (50km)
                  </h3>
                  <span className="text-xs text-brand-600 font-medium">
                    Boundary: India SOI Polygon Clip
                  </span>
                </div>
                <div className="mt-8 flex flex-col items-center justify-center text-center p-8">
                  <div className="h-12 w-12 rounded-full bg-brand-50 dark:bg-brand-950 flex items-center justify-center text-brand-600 mb-3">
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Leaflet Map Viewport Container
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
                    Scheduled for Phase 2 (P2.3). Displays true-km 50km cells over Punjab, Haryana, UP, and Rajasthan clipped strictly to official Indian sovereign territory.
                  </p>
                </div>
              </div>

              {/* Discrete Pass Slider Placeholder (P2.4) */}
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--text-primary)]">
                    Discrete Satellite-Pass Timeline
                  </span>
                  <span className="tabular-nums">
                    Passes: NOAA-20 · NOAA-21 · MODIS Aqua/Terra
                  </span>
                </div>
              </div>
            </section>

            {/* Sidebar / Incident Queue Placeholder */}
            <aside
              aria-label="District Incident Queue"
              className="flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 justify-between"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Incident Workflow
                  </h3>
                  <span className="text-xs text-[var(--text-secondary)]">
                    District Scope: Enforced
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-3">
                  <div className="rounded border border-[var(--border-subtle)] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[var(--text-primary)]">
                        Ludhiana West Grid #42
                      </span>
                      <span className="rounded bg-severity-5 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        High FRP
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      Sample cell detection. Ready for Prisma database integration in Task P1.2.
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-secondary)]">
                Secured District Nodal Officer Context
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
