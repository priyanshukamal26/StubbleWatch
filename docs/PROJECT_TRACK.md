# PROJECT_TRACK — StubbleWatch (living document — rewrite §A fully every session)

Last updated: 2026-10-31 19:51 IST

## A. NEXT-SESSION HANDOFF

**Current state**: Task P3.1 (Error-matrix handling) is DONE. All 7 degradation and error-handling scenarios from ARCHITECTURE §11 are implemented, tested, and verified:
1. FIRMS API down/slow: API returns 502 with fallback retention message; dashboard gracefully maintains previously synced observation data.
2. Nominatim rate-limited: Proxy handles 429 status and provides actionable "wait a moment before trying again" user message.
3. Zero-detection cell: Styled with subtle neutral border (`#CBD5D5`) and transparent fill; sidebar inspection panel displays "Clear · Zero Fires" with safe inspection log actions.
4. User has no district assigned (`districtId = null`): Pre-seeded "unassigned-officer" (Sunil Verma) demo persona; active read-only observer view; incident creation forms and status mutation buttons are disabled with administrative assignment guidance; backend strictly returns 403 Forbidden.
5. Boundary file fails to load: Fallback bounding box (`lib/fallback-boundary.ts`) automatically engages conservative North India ROI bbox `[72.5, 26.5]` to `[81.5, 33.5]`; map displays amber degraded indicator badge.
6. Empty satellite pass: Active cell filtering detects zero detections and renders a clean, neutral notification ("No satellite fire detections observed during this overpass. Clear conditions.").
7. Cross-district action: Server-side validation (`validateDistrictAccess`) blocks cross-district requests with HTTP 403 Forbidden; incident drawer explicitly shows territorial restriction warnings.
Total automated test suite now stands at **148/148 passing tests** in `pnpm test` (25 boundary/FIRMS + 44 grid/severity + 22 time-slider + 17 incident/scoping + 25 geocode/coordinate parsing + 15 error-matrix). TypeScript, ESLint, and Next.js production build pass cleanly with 0 errors.

**Last session's results**:
- Completed P2.6 (Search bar, Nominatim geocoder proxy, coordinate parser, cached locations, MapFlyTo camera pan, 25 unit tests).
- Completed P3.1 (Error matrix handling: unassigned district persona, degraded boundary fallback, zero-cell state, empty-pass banner, 15 unit tests).
- Verified production build and live local server probing (HTTP 403 on unassigned officer and cross-district action, HTTP 200 on login and dashboard).

**Blockers**: Awaiting user's Neon `DATABASE_URL` in `.env` to execute live `prisma db push` / `prisma migrate dev`. (In-memory demonstration fallback is active and fully functional for map exploration, search, and incident workflow).

**Immediate task**: P4.1 — Demo-day env check (confirming environment variables, seed data scripts, and awake status per PROJECT_TRACK §D).

**Next 3–5 tasks** (see §C for full IDs):
1. P4.1 — Demo-day env check
2. P5.1 — Demo rehearsal

**Things to inspect first**: `docs/PROJECT_TRACK.md` §D (Demo-day checklist) and `docs/INTERVIEW_PREP.md` (Live-demo script).

**Things NOT to redo**: do not re-debate RTI vs. stubble burning (decided, see HISTORY ADR-002). Do not make the search bar trigger on every keystroke (violates Nominatim usage policy / ARCHITECTURE §2). Do not remove server-side district security checks.

**First command**: inspect `docs/PROJECT_TRACK.md` §D demo-day checklist items.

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
| P2.4 | Snapped time slider | MUST | P2.3 | `components/time-slider.tsx` | Ticks match real `acq_time` clusters from that day's data, no interpolated positions | ✅ DONE — Snapped pass slider, keyboard navigation, satellite palette, 22 unit tests [2026-10-31] |
| P2.5 | Auth + incident workflow | MUST | P1.2 | `lib/auth.ts`, `app/login/page.tsx`, `app/api/incidents/*` | Cross-district access denied server-side | ✅ DONE — District-scoped access (403), status transitions, login portal, 17 unit tests [2026-10-31] |
| P2.6 | Search bar | SHOULD | P2.3 | `components/search-bar.tsx`, `lib/geocode.ts`, `app/api/search/route.ts` | Valid query pans map; invalid query shows empty state, no crash | ✅ DONE — Geocoder proxy, search-on-submit, coordinate parser, cached locations, MapFlyTo, 25 unit tests, live probe verified [2026-10-31] |
| P3.1 | Error-matrix handling | SHOULD | P2.x | various | Each row in ARCHITECTURE §11 handled, not just happy path | ✅ DONE — All 7 scenarios handled: unassigned persona, degraded bbox fallback, 0-detection styling, empty-pass banner, 403 enforcement, 15 unit tests [2026-10-31] |
| P4.1 | Demo-day env check | MUST | P3.1 | — | DB confirmed awake, seed data loaded, prod env vars correct | Checklist in §D |
| P5.1 | Demo rehearsal | MUST | P4.1 | — | Full officer journey runnable without a live FIRMS call | Dry run |

## D. Test matrix, manual QA, demo-day checklist

| Requirement | Test type | How/where | Status |
|---|---|---|---|
| FR-1 (India clip) | Unit | Point-in-polygon on known in/out coordinates (incl. the Thailand regression point) | ✅ PASSED (25 tests in `tests/boundary-and-firms.test.ts`) |
| FR-2 (grid area) | Unit | Assert generated cell polygon area ≈ 2500km² | ✅ PASSED (44 tests in `tests/grid-and-severity.test.ts`) |
| FR-3 (map rendering) | Integration / UI | Leaflet map with 50km cells colored by YlOrRd-7, Survey of India boundary | ✅ PASSED (Probe verified HTTP 200, 191 cells) |
| FR-5 (slider ticks) | Unit / Manual | Compare rendered ticks to raw `acq_time` distinct clusters; assert discrete snapping | ✅ PASSED (22 tests in `tests/time-slider.test.ts` + probe) |
| FR-6 (search / geocode) | Unit / Integration | Coordinate parsing + place lookup with caching, search-on-submit | ✅ PASSED (25 tests in `tests/geocode.test.ts` + live probe HTTP 200/404) |
| FR-7 (district scoping) | Integration / API | Attempt cross-district API call as a non-admin test user, expect 403 | ✅ PASSED (17 tests in `tests/incident-workflow.test.ts` + live probe 403) |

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
- **2026-10-31 19:24 IST** — Task P2.4 complete. Snapped satellite-pass time slider authored in `components/time-slider.tsx` and integrated into `app/page.tsx`. Snaps strictly to real verified orbital overpass clusters (NOAA-21 07:31 UTC, NOAA-20 08:28 UTC, NOAA-21 overlap 09:11 UTC, MODIS Aqua 10:45 UTC, plus daily composite), enforcing zero-interpolation (SPEC FR-5). Ticks scaled by detection volume, styled with categorical satellite palette (`#1F7A74`, `#B08968`, `#5B6B8C`), and accessible via keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`) and ARIA slider roles. 22 unit tests authored in `tests/time-slider.test.ts`, bringing automated test suite to 91/91 passing tests in `pnpm test`. Verified production build and live probe (HTTP 200).
- **2026-10-31 19:30 IST** — Task P2.5 complete. Auth and district-scoped incident workflow implemented across `lib/auth.ts`, `app/api/incidents/route.ts`, and `app/api/incidents/[id]/route.ts`. Server-side validation strictly enforces district ownership (`validateDistrictAccess`), returning HTTP 403 Forbidden when an officer attempts to read, create, or update incidents outside their jurisdiction (SPEC FR-7, SEC-1). Status transition lifecycle (`Pending` → `Under Review` → `Resolved`, SPEC FR-8) implemented with `IncidentStatusLog` audit records. Auth portal page created at `app/login/page.tsx` with one-click evaluation personas, and interactive incident drawer added in `components/incident-drawer.tsx`. 17 integration unit tests authored in `tests/incident-workflow.test.ts`, bringing total test suite to 108/108 passing tests in `pnpm test`. Production build and live server probe verified (HTTP 200 on login and valid incidents, HTTP 403 on cross-district request).
- **2026-10-31 19:42 IST** — Task P2.6 complete. Place and coordinate search bar implemented across `lib/geocode.ts`, `app/api/search/route.ts`, `components/search-bar.tsx`, and `components/dashboard-map.tsx`. Supports both raw decimal coordinates ("30.9, 75.85") and named place queries. Strictly respects upstream OpenStreetMap/Nominatim 1 req/sec policy via search-on-submit (Enter/button click), local in-memory caching for demo locations (Ludhiana, Sangrur, Bathinda, Amritsar, Delhi, etc.), viewbox restriction to North India ROI, and server-side rate guarding. Integrated with Leaflet map via `MapFlyTo` programmatic camera fly-to and `CircleMarker` target pin. 25 unit tests authored in `tests/geocode.test.ts`, bringing automated test suite to 133/133 passing tests in `pnpm test`. Next.js production build and live server probe verified (HTTP 200 on coordinates and cached places, HTTP 404 on unknown queries). Next task: P3.1.
- **2026-10-31 19:51 IST** — Task P3.1 complete. Error-matrix handling (ARCHITECTURE §11) implemented and verified across all 7 scenarios: (1) FIRMS API outage/timeout returns 502 with fallback data retention; (2) Nominatim rate-limiting formats 429 retry guidance; (3) Zero-detection cells render neutral/transparent styling with "Clear · Zero Fires" detail state; (4) Unassigned officer persona (`districtId = null`, Sunil Verma) displays read-only observer view with disabled dispatch actions and administrative guidance; (5) Boundary load failure falls back to conservative North India ROI bounding box (`lib/fallback-boundary.ts`) with degraded mode indicator; (6) Empty satellite pass renders neutral notification banner; (7) Cross-district incident dispatching strictly enforces HTTP 403 Forbidden with user-friendly territorial boundary alerts. Authored 15 unit tests in `tests/error-matrix.test.ts`, bringing automated test suite to 148/148 passing tests in `pnpm test`. Verified production build and live local server probes (HTTP 403 on unassigned & cross-district actions, HTTP 200 on login & dashboard). Next task: P4.1.
