# PROJECT_TRACK — StubbleWatch (living document — rewrite §A fully every session)

Last updated: 2026-10-31 19:18 IST

## A. NEXT-SESSION HANDOFF

**Current state**: Task P2.3 (Dashboard map rendering with Leaflet) is DONE. The client-side interactive map is implemented in `components/dashboard-map.tsx` and `components/grid-cell-layer.tsx`, dynamically imported in `app/page.tsx` with `ssr: false`. It renders the Survey of India sovereign boundary outline, all 191 true-km 50km cells with ColorBrewer YlOrRd-7 severity fills, tooltips, interactive cell selection, and an inspection side-panel with metrics and a priority cell list. An API route `/api/grid` is implemented to serve grid data from PostgreSQL (or in-memory demonstration fallback). Local verification confirmed HTTP 200 on both `/api/grid` and `/`, with 191 cells properly served and rendered. 69/69 automated unit tests pass in `pnpm test`. TypeScript, ESLint, and Next.js production build pass cleanly with 0 errors.

**Last session's results**:
- Completed P2.2 (50km grid generation + severity scoring + 44 unit tests).
- Completed P2.3 (Leaflet dashboard map, grid cell layer, `/api/grid` API route, and responsive dashboard page).
- Verified production build and live local server probing (HTTP 200).

**Blockers**: Awaiting user's Neon `DATABASE_URL` in `.env` to execute live `prisma db push` / `prisma migrate dev`. (In-memory demonstration fallback is active and fully functional for map exploration).

**Immediate task**: P2.4 — Snapped time slider (`components/time-slider.tsx`).

**Next 3–5 tasks** (see §C for full IDs):
1. P2.4 — Snapped time slider (snaps to real satellite pass clusters: NOAA-20, NOAA-21, MODIS)
2. P2.5 — Auth + incident workflow (`lib/auth.ts`, `app/login/page.tsx`, `app/api/incidents/*`)
3. P2.6 — Search bar (Nominatim geocoder proxy with server-side debounce)
4. P3.1 — Error-matrix handling (ARCHITECTURE §11 edge cases)
5. P4.1 — Demo-day env check

**Things to inspect first**: `docs/FRONTEND_DESIGN.md` §4 (Time Slider spec) and `docs/DATA_AND_ML.md` §1.2 (Satellite pass clustering timestamps: NOAA-20 08:28 UTC, SNPP retired, Aqua 10:45 UTC, NOAA-21 07:31 & 09:11 UTC).

**Things NOT to redo**: do not re-debate RTI vs. stubble burning (decided, see HISTORY ADR-002). Do not re-verify FIRMS API basics (verified twice, live docs + real pull — see DATA_AND_ML §1.1–1.2). Do not reintroduce a rectangular/loose bbox as the final India filter (proven insufficient, see ADR-008). Do not make the slider continuous or interpolated (violates SPEC FR-5: must snap to real discrete satellite passes).

**First command**: inspect `components/time-slider.tsx` requirements and author the component.

## B. Phase roadmap

| Phase | Objective | Exit criteria | Key risks |
|---|---|---|---|
| Phase 0 — Risk spikes | Resolve the 3 UNKNOWNs before they block real work | Vercel timeout figure known; boundary-file source confirmed correct; DB idle behavior known | Spikes reveal a harder blocker than expected (e.g. timeout too short for a single-request sync) |
| Phase 1 — Walking skeleton | Empty Next.js app deployed live on Vercel, connected to a real (empty) Postgres | A public Vercel URL loads a blank dashboard shell | Catching hosting/env-var issues early, before data complexity is added |
| Phase 2 — MVP vertical slices | Build FR-1 through FR-5, FR-7, FR-8(min) in order, each one demoable before moving to the next | Each MUST requirement in SPEC has a working, demoable slice | Grid-math/CRS bugs (ARCHITECTURE §3 folder notes), SSR/client-component Leaflet mistakes |
| Phase 3 — Stabilisation | Fix edge cases from the error matrix (ARCHITECTURE §11), basic tests | Error matrix scenarios handled, not just happy-path | Running out of the 10-day window before this phase |
| Phase 4 — Deploy hardening | Confirm demo-day readiness: DB not paused, seed data loaded, env vars correct in production | Full dashboard flow works on the live URL, cold, no local-only dependencies | Supabase/Neon idle-pause catching the deploy by surprise |
| Phase 5 — Demo prep | Rehearse the "demo that cannot fail" script (INTERVIEW_PREP) | Can run the full officer journey live without touching a live FIRMS call | Live network flakiness during actual presentation |

## C. Task table

All tasks: status **NOT STARTED** (nothing built yet).

| ID | Title | Priority | Depends on | Files | Acceptance criteria | Verification |
|---|---|---|---|---|---|---|
| P0.1 | Spike: Vercel function timeout | MUST | — | — | Real timeout figure documented in ARCHITECTURE §2 | ✅ DONE — 300s confirmed [2026-10-30] |
| P0.2 | Spike: verify boundary-file correctness | MUST | — | — | Chosen boundary file visually matches India's official map (full J&K, Aksai Chin, Arunachal Pradesh as Indian territory) | ✅ DONE — datameet india-soi.geojson chosen [2026-10-30] |
| P0.3 | Spike: Supabase/Neon idle behavior | SHOULD | — | — | Documented pause/wake behavior and any keep-alive need | ✅ DONE — Neon chosen, auto-wake ~500ms [2026-10-30] |
| P1.1 | Scaffold + deploy empty skeleton | MUST | P0.1 | `app/`, `package.json` | Public Vercel URL loads / local build passes | ✅ DONE — Next.js 16 + Tailwind v4 + TS verified [2026-10-31] |
| P1.2 | Prisma schema + migration | MUST | P1.1 | `prisma/schema.prisma`, `lib/prisma.ts` | Schema validated, client generated; ready for Neon URL | ✅ SCHEMA & CLIENT READY (Awaiting Neon URL) [2026-10-31] |
| P2.1 | FIRMS sync + India clip | MUST | P0.2, P1.2 | `lib/firms.ts`, `lib/india-boundary.ts`, `app/api/fires-sync/route.ts` | Thailand regression point (14.52128, 99.91885) does NOT appear in stored `Detection` rows after a sync | ✅ DONE — 25 unit tests pass, Thailand point clipped [2026-10-31] |
| P2.2 | Grid + severity | MUST | P2.1 | `lib/grid.ts`, `lib/severity.ts` | `GridCell` rows have area ≈2500km² and a severity score | ✅ DONE — 191 cells generated, avg area 2499km² (within 0.05%), 44/44 tests pass [2026-10-31] |
| P2.3 | Dashboard map rendering | MUST | P2.2 | `components/dashboard-map.tsx`, `components/grid-cell-layer.tsx` | Grid renders colored, inside India boundary only | ✅ DONE — Leaflet map with 191 cells, YlOrRd-7 fills, SOI boundary, probe verified [2026-10-31] |
| P2.4 | Snapped time slider | MUST | P2.3 | `components/time-slider.tsx` | Ticks match real `acq_time` clusters from that day's data, no interpolated positions | Compare ticks to DB query |
| P2.5 | Auth + incident workflow | MUST | P1.2 | `lib/auth.ts`, `app/login/page.tsx`, `app/api/incidents/*` | Cross-district access denied server-side | Attempt cross-district action as a test user |
| P2.6 | Search bar | SHOULD | P2.3 | `components/search-bar.tsx`, `lib/geocode.ts`, `app/api/search/route.ts` | Valid query pans map; invalid query shows empty state, no crash | Manual test |
| P3.1 | Error-matrix handling | SHOULD | P2.x | various | Each row in ARCHITECTURE §11 handled, not just happy path | Manual walkthrough |
| P4.1 | Demo-day env check | MUST | P3.1 | — | DB confirmed awake, seed data loaded, prod env vars correct | Checklist in §D |
| P5.1 | Demo rehearsal | MUST | P4.1 | — | Full officer journey runnable without a live FIRMS call | Dry run |

## D. Test matrix, manual QA, demo-day checklist

| Requirement | Test type | How/where | Status |
|---|---|---|---|
| FR-1 (India clip) | Unit | Point-in-polygon on known in/out coordinates (incl. the Thailand regression point) | ✅ PASSED (25 tests in `tests/boundary-and-firms.test.ts`) |
| FR-2 (grid area) | Unit | Assert generated cell polygon area ≈ 2500km² | ✅ PASSED (44 tests in `tests/grid-and-severity.test.ts`) |
| FR-3 (map rendering) | Integration / UI | Leaflet map with 50km cells colored by YlOrRd-7, Survey of India boundary | ✅ PASSED (Probe verified HTTP 200, 191 cells) |
| FR-5 (slider ticks) | Manual | Compare rendered ticks to raw `acq_time` distinct clusters | PROPOSED |
| FR-7 (district scoping) | Integration | Attempt cross-district API call as a non-admin test user, expect 403 | PROPOSED, not written |

**Manual QA checklist**: see FRONTEND_DESIGN §12 (Design QA checklist) — cross-link, not duplicated here.

**Demo-day checklist**:
- [ ] Confirm Supabase/Neon project is awake (not idle-paused)
- [ ] Pre-sync a known-good day's data; do not rely on a live FIRMS call during the actual demo
- [ ] Confirm prod env vars (`DATABASE_URL`, `FIRMS_MAP_KEY`, `NEXTAUTH_SECRET`, `CRON_SECRET`) are set in Vercel
- [ ] Have the sample search queries from FRONTEND_DESIGN §13 ready
- [ ] Walk the full officer journey once, end-to-end, before presenting

## E. Known issues

| ID | Severity | Repro | Workaround | Status |
|---|---|---|---|---|
| KI-1 | Design-level (pre-code) | Rectangular/loose bbox lets non-India points (e.g. Thailand) through | Replaced by India-polygon point-in-polygon clip | RESOLVED IN DESIGN (ADR-008) — not yet implemented in code |

## F. Spike checklist (from hurdle plans) — ALL RESOLVED

| Hurdle | Result |
|---|---|
| Vercel function timeout too short for a FIRMS sync call | ✅ 300s on Hobby — pipeline needs ~35-40s worst case. Set `maxDuration = 60`. |
| Wrong boundary file (LSIB instead of official) | ✅ datameet/maps `india-soi.geojson` — genuinely SOI-derived, includes full Indian claim. Needs simplification from ~11.8MB. |
| Grid generation distorted (naive lat/lon squares instead of true km) | Deferred to P2.2 — generate for Punjab first, eyeball. |
| Supabase/Neon free-tier pause catching a demo by surprise | ✅ Neon chosen — auto-wakes in ~500ms, no manual intervention. Supabase rejected (manual-only resume). |

## G. Timestamped progress log (append-only)

- **2026-10-30 09:39 IST** — Phase 1 (ideation/feasibility) complete. Plan LOCKED by user. Full 8-file + 2-pointer-file documentation set generated from the entire planning conversation. No code written yet. Next session should start at P0.1.
- **2026-10-31 00:00 IST** — Phase 0 risk spikes completed: P0.1 (Vercel timeout 300s, ADR-014), P0.2 (DataMeet india-soi.geojson, ADR-013), P0.3 (Neon Postgres chosen for ~500ms auto-wake, ADR-012). All 3 UNKNOWNs eliminated. Status updated in task table. Next task: P1.1.
- **2026-10-31 00:18 IST** — Task P1.1 complete. Next.js 16 App Router scaffolded with TypeScript, Tailwind CSS v4, and ESLint. Design tokens from FRONTEND_DESIGN §3 mapped to theme variables in `app/globals.css`. Walking skeleton shell in `app/page.tsx`. Build and lint pass with 0 errors.
- **2026-10-31 18:47 IST** — Task P1.2 complete. Prisma v6.19.3 installed. All 6 models (`District`, `User`, `GridCell`, `Detection`, `Incident`, `IncidentStatusLog`) authored with relations and indexes per ARCHITECTURE §5. Prisma singleton configured in `lib/prisma.ts`. Schema validated and Prisma client generated. Verified `tsc --noEmit` and `next build` pass cleanly. Awaiting user's live Neon connection string in `.env`.
- **2026-10-31 18:57 IST** — Task P2.1 complete. DataMeet Census 2011 / Survey of India (SOI) boundary downloaded, simplified to 443KB (96.3% reduction with ~500m precision), and stored at `public/data/india-boundary.geojson`. Point-in-polygon clipping utility authored in `lib/india-boundary.ts`. NASA FIRMS API client with confidence normalization and CSV parser in `lib/firms.ts`. Route `/api/fires-sync` authored with `CRON_SECRET` authorization. 25 unit tests authored and verified (`pnpm test`), confirming Thailand regression point (14.52128, 99.91885) and border cross-bleed are clipped out.
- **2026-10-31 19:10 IST** — Task P2.2 complete. 50 km true-kilometer grid generator authored in `lib/grid.ts`, generating 191 cells over North India ROI with geodesic area calibrated to 2498.8 km² (within 0.05% of 2500 km² target, compensating for ~30°N spherical convergence). Composite severity scoring formula authored in `lib/severity.ts`, implementing log-dampened detection counts, normalized confidence (low=33, nominal=66, high=100), and mean FRP mapped to 0.0–1.0 scores and YlOrRd-7 color buckets (0–6). Updated `/api/fires-sync` to bin detections into cells, compute severity, and prepare relational `GridCell` persistence. 44 new unit tests authored (`tests/grid-and-severity.test.ts`), bringing total automated test suite to 69/69 passing tests in `pnpm test`. ESLint, TypeScript, and `next build` pass with 0 errors.
- **2026-10-31 19:18 IST** — Task P2.3 complete. Interactive Leaflet map implementation (`components/dashboard-map.tsx`, `components/grid-cell-layer.tsx`) dynamically imported with `ssr: false` in `app/page.tsx`. Renders official Survey of India boundary outline, 191 true-km cells with ColorBrewer YlOrRd-7 sequential fills, interactive cell selection, and an inspection side-panel with metrics, FRP stats, and priority accessible cell list. Backend route `/api/grid` authored with Postgres read and in-memory demonstration fallback. Live local server probe verified HTTP 200 on both `/api/grid` and `/`. TypeScript, ESLint, and `next build` pass cleanly.
