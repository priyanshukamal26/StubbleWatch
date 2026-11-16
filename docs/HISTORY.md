# HISTORY — StubbleWatch (append-only proof record)

## Entry rules

New entries are appended, never edited or deleted. Superseded decisions are marked DEPRECATED in place, with a pointer to the ADR that replaced them. Timestamps are `YYYY-MM-DD HH:MM IST` from the system clock.

## Genesis: the ideation story

Started as a choice between two problem statements: "AI-Powered RTI Auto-Responder for Government Departments" and "Satellite-Based Stubble Burning Detection Dashboard," for a solo NextJS graduation assignment, zero budget.

**RTI Auto-Responder — investigated and killed.** The brief implied semantic search over "previous RTI records." Research found no usable public dataset of this shape: data.gov.in / justicehub.in only publish aggregate statistics (counts, not application text); the only semantically-relevant public corpus found was a Hugging Face dataset (`jatinmehra/RTI-CASE-DATASET`, ~1,220 rows) of *CIC appeal decisions* — second-appeal case law, not first-instance application/reply pairs, skewed toward disputed cases since only contested RTIs reach the Commission; rtionline.gov.in has no public API or dataset export. See ADR-002.

**Stubble Burning Dashboard — investigated and pursued.** NASA FIRMS verified as a free, sufficient, India-relevant data source [VERIFIED 2026-10-29]. A common misconception was corrected mid-conversation: IMD (India Meteorological Department) was initially assumed to be a possible fire-detection source; research established IMD has no fire-detection mandate at all, and that India's actual official fire-alert pipeline (Forest Survey of India, via ISRO/NRSC) is itself downstream of the same NASA MODIS/VIIRS satellites FIRMS publishes — "at least six times in 24 hours" over India [SOURCE-STATED, FSI's own published figures, found during this conversation's research]. This repositioned IMD from "primary data source" to "optional weather-enrichment layer" (ADR-003, ADR-004).

Design decisions accumulated iteratively: 50km grid over North India, yellow-to-red severity color, click-for-detail, a 24-hour "rewind" request that was refined into a discrete satellite-pass-snapped slider once the real satellite-revisit cadence was understood (ADR-005), and a search bar (place name + lat/long).

Tech stack was then fixed by the user: React + Next.js + Prisma, with an explicit, repeated requirement for minimal file count, clearly-identifiable naming, and simple commented code over architectural sophistication.

A formal, rigorous "Phase 1 feasibility" protocol was then introduced by the user (a five-persona panel prompt with evidence-labeling rules, a Dataset Verification Protocol, and a structured Feasibility Dossier format). This was run against the (now single, RTI dropped) stubble-burning problem: live re-verification of FIRMS turned up a dated, materially important finding — Suomi-NPP VIIRS retires from FIRMS on 2026-11-02 (ADR-006) — and the user then ran their own real FIRMS API pull, which empirically confirmed the pass-clustering design (ADR-005), surfaced a confidence-field format mismatch between MODIS and VIIRS sources, and — critically — proved that the user's own rough geographic bounding-box filter let a non-India point (Thailand) through, directly motivating this session's final design change (ADR-008).

The dossier concluded Go, 85% confidence, scorecard 88/100, no backup candidate (RTI was not revisited as a backup given its weak data-readiness score). The user then said LOCK and requested this documentation set, with one final change (India-polygon clipping) folded in at the same time.

## ADR log

**ADR-001 — Tech stack: React + Next.js (App Router) + Prisma.**
Status: ACCEPTED. Context: user-specified, not derived. Decision: locked for the whole project. Alternatives: none considered (explicit user decision). Consequences: Prisma's limited native pgvector support (noted during research) is a non-issue since no vector search is needed in the final scope.

**ADR-002 — Drop the RTI Auto-Responder project entirely.**
Status: ACCEPTED. Context: see Genesis. Decision: not pursued, not kept as a backup. Reason: no usable public dataset of real "previous RTI application" records exists at the scale/shape the brief implied; the closest available corpus (CIC appeal decisions) is a different document type, from a different stage of the process, skewed toward contested cases. Consequences: all later conversation and this entire documentation set concern only the stubble-burning project.

**ADR-003 — Use NASA FIRMS as the sole fire-detection data source (not a separate "Indian" source).**
Status: ACCEPTED. Context: see Genesis. Reason: India's own official pipeline (FSI/NRSC) is itself downstream of the same satellites; no more-authoritative alternative exists; IMD has no fire-detection mandate. Consequences: honest framing in INTERVIEW_PREP — we are not out-detecting anyone, we're building the workflow layer on the same backbone data everyone uses.

**ADR-004 — Reposition IMD from assumed primary data source to optional offline/cron weather-enrichment only.**
Status: ACCEPTED. Reason: `api.imd.gov.in` requires IP whitelisting, incompatible with Vercel serverless's non-static egress IPs [SOURCE-STATED, from research earlier in the conversation, not re-verified this session]. Consequences: Open-Meteo adopted as the serverless-safe substitute for any live weather need; IMD usage, if any, is LATER-scope and offline/cron-only.

**ADR-005 — Discrete, satellite-pass-snapped time control instead of a continuous 24-hour slider.**
Status: ACCEPTED. Reason: polar-orbiting satellites provide ~4–6 real snapshots/day over India, not continuous coverage; a smooth scrubber would imply data that doesn't exist. Empirically confirmed [VERIFIED 2026-10-29] by the user's own real FIRMS pull: passes cluster tightly (0–2 minute spread) within the North India target bbox, and NOAA-21 showed a genuine secondary partial pass, validating the "primary vs. secondary tick" design in FRONTEND_DESIGN §4.

**ADR-006 — Exclude `VIIRS_SNPP_NRT` from the SOURCE parameter from day one of the build.**
Status: ACCEPTED. Reason: NASA confirmed Suomi-NPP NRT delivery to FIRMS ends 2026-11-02 [VERIFIED 2026-10-29, https://www.earthdata.nasa.gov/news/blog/transitioning-from-suomi-npp-viirs-omps-what-firms-users-need-know, published 2026-10-27] — inside the user's 10-day build window. Decision: SOURCE = `VIIRS_NOAA20_NRT,VIIRS_NOAA21_NRT,MODIS_NRT`.

**ADR-007 — Rule-based grid + severity aggregation for MVP; no trained ML.**
Status: ACCEPTED. Reason: zero GPU/Colab dependency, no training data requirement, fully explainable under cross-questioning, fits a 10-day solo timeline. A crop-fire-vs-other classifier is explicitly LATER-scope, blocked on an external land-cover join not yet identified.

**ADR-008 — Replace rectangular/loose bounding-box country filtering with true point-in-polygon clipping against an official India-recognised national boundary. (This session.)**
Status: ACCEPTED. Context: the user's own real pulled data proved the rough `india_fires_approx` bbox filter (6.5–35.7°N, 68.1–97.4°E) let a non-India point through (14.52128, 99.91885 — Thailand), and that same loose bbox also risks including Pakistan/Nepal/China/Myanmar/Bangladesh territory along North India's actual borders. Decision: clip every stored detection through `pointInPolygon(indiaBoundary, lat, lon)` using the *official India-recognised* boundary (full J&K, Aksai Chin, Arunachal Pradesh as Indian territory), explicitly not the LSIB/neutral-disputed boundary variant found among the candidate sources. Consequences: **which exact candidate file is genuinely SOI-aligned remains UNKNOWN and unverified** — tracked as PROJECT_TRACK spike P0.2. This ADR is a confirmed requirement; its implementation detail (file source) is not yet resolved.

**ADR-009 — Leaflet, not MapLibre, as the map library. (Authored this session, PROPOSED.)**
Status: PROPOSED, not explicitly dictated by the user — flagged for confirmation at build time. Reason: lighter bundle (~40KB vs. MapLibre's 200KB+), simpler API for a flat 2D choropleth use case that doesn't need MapLibre's vector-tile/3D features, better fit for the stated mobile performance budget and the "simple, commented code" mandate.

**ADR-010 — No Redux/Zustand/SWR/React Query; plain React state + native fetch.**
Status: PROPOSED, authored this session from the user's repeated, explicit preference for minimal dependencies and understandable code over tooling sophistication. Trade-off acknowledged: less automatic caching/revalidation than SWR/React Query would give; judged acceptable at this project's real data scale.

**ADR-011 — Package manager: pnpm, not npm. (Follow-up session.)**
Status: ACCEPTED, with a standing safeguard. Context: user asked either for a straight switch to pnpm or for an instruction to ask which they wanted — resolved by doing both: pnpm is now the default everywhere commands appear (MASTER §Commands cheat-sheet, ARCHITECTURE §7/§8, PROJECT_TRACK §A first command), and a check was added in three places (MASTER's ask-before-doing list, PROJECT_TRACK's first command, and implicitly the pointer files) requiring a future build session to confirm pnpm is still wanted — e.g. if no lockfile is committed yet — before running the first install, rather than assuming forever. Consequences: every `npm`/`npx` command swapped to its `pnpm`/`pnpm dlx`/`pnpm exec` equivalent across the three affected files.

**ADR-012 — Postgres host: Neon Free Tier instead of Supabase.**
Status: ACCEPTED. Context: Phase 0 spike P0.3 evaluated Supabase vs Neon free tier idle/pause behavior. Findings: Supabase auto-pauses after 7 days idle and requires manual resume via dashboard taking 10-30s (incoming requests fail hard; catastrophic for demo day). Neon auto-suspends compute after 5 min idle but auto-wakes on incoming connection in ~300-500ms with zero manual intervention. Storage is 1GB (vs 500MB). Neither requires a credit card. Decision: Neon selected as Postgres provider.

**ADR-013 — India boundary polygon: DataMeet `india-soi.geojson`.**
Status: ACCEPTED. Context: Phase 0 spike P0.2 evaluated boundary GeoJSON sources for official SOI compliance (full J&K, Aksai Chin, Arunachal Pradesh). Findings: `datameet/maps` `india-soi.geojson` is dissolved directly from official Census of India 2011 / Survey of India district shapefiles. It forms a single dissolved polygon encompassing India's official sovereign claims, licensed under CC-BY-SA 2.5 / ODbL. Raw size is ~11.8MB, to be simplified for production use via Mapshaper. Decision: Use `india-soi.geojson` for the point-in-polygon clip.

**ADR-014 — Vercel Hobby serverless timeout & cron sync strategy.**
Status: ACCEPTED. Context: Phase 0 spike P0.1 checked current Vercel Hobby limits under Fluid Compute. Findings: Serverless function timeout is 300s (configured via `maxDuration`, default 300s). Our sync pipeline takes ~35-40s worst case, well within budget. However, Vercel Cron on Hobby is restricted to 1 invocation per day maximum. Decision: Set `export const maxDuration = 60` on sync routes; rely on manual trigger / external free cron (or 1x/day Vercel cron) for automated ingestion.

## Change log

| Timestamp | What changed | Previous → New | Reason | Impact |
|---|---|---|---|---|
| 2026-10-30 09:39 IST | Country filtering approach | Rectangular/loose bbox → India-polygon point-in-polygon clip | User's own real data proved the bbox leaked a non-India point | SPEC FR-1/FR-3 updated; ARCHITECTURE stack table updated; new PROJECT_TRACK spike P0.2 |
| (within this session) | Project scope | Two candidate problem statements → one locked project (stubble burning only) | RTI found data-infeasible as scoped | Entire documentation set concerns stubble burning only |
| 2026-10-30 09:52 IST | Package manager | npm (implicit default) → pnpm | User preference, with a standing confirm-before-first-install safeguard (ADR-011) | Commands updated in MASTER §Commands cheat-sheet, ARCHITECTURE §7/§8, PROJECT_TRACK §A; pointer files updated |
| 2026-10-31 00:00 IST | Phase 0 Spikes resolution | UNKNOWNs → Resolved | Spike research: Vercel 300s timeout (ADR-014), Neon auto-wake (ADR-012), DataMeet SOI boundary (ADR-013) | Stack locked to Neon; boundary source locked; timeout risk retired |

## Session log

**Session 4 — 2026-11-01**
Goal: Redesign Landing and Reporting pages as per tactical surveillance screenshots and remove Carto "API KEY REQUIRED" watermark from the map.
Outcome:
- Map Basemap: Replaced Carto with Esri World Light Gray Base (server.arcgisonline.com), eliminating the API key watermark completely with a 100% free, zero-key canvas.
- Landing View (`/`): Full visual parity with Screenshot 1: `TopHeader` (`SYS.01`, coordinate breadcrumb, tactical tabs, Gurpreet Kaur officer badge, status badge), `KpiMetricsRow` (4 KPI cards), `Plate 01` map with `SURVEILLANCE HUD` overlay, custom zoom/recenter controls, ColorBrewer FRP scale, graphic scale bar, `OrbitalTimeline` (4 overpass cards), and `IncidentDossier` (metadata matrix, alert dispatch, and sector priority queue with PDF export).
- Reporting View (`/report` & `GROUND VERIFICATION` tab): Full visual parity with Screenshot 2: Left 50% Radar Telemetry Viewport with Sangrur sector grid and `TARGET: GRID-92 [ACTIVE_CLUSTER]` reticle; Right 50% `[INCIDENT WORKFLOW // GRID-92]` with `SEC_01` Sensor Data Matrix, `SEC_02` Jurisdiction Roster (Gurpreet Kaur ID-4091), `SEC_03` Incident Record (editable field log), and `SEC_04` Workflow State Controls (`[ PENDING ]`, `■ UNDER REVIEW`, `[ RESOLVE ]`).
- Verification: 148/148 tests passing (`pnpm test`), 15/15 demo checks passing (`pnpm run demo-check`), TypeScript & ESLint pass with 0 errors, Next.js build clean for both `/` and `/report`, and live dev server responding with 200 OK on both routes.

**Session 5 — 2026-11-10**
Goal: Resolve Bhagalpur geocoding discrepancy, implement regional gazetteer mapping for all 191 sectors, and attach city/district names to the grid.
Outcome:
- Root Cause Identified for Bhagalpur Query: Prior geocoding had a hardcoded `viewbox` filter that restricted Nominatim to North India, causing it to return a small village named "Bhagalpur, Gabhana, Aligarh, Uttar Pradesh" (28.11°N, 77.88°E) near `GRID-143`, rather than the major city of Bhagalpur in Bihar (25.28°N, 87.13°E).
- National Geocoding Fix: Removed the restrictive `viewbox` parameter so searches across India resolve to their genuine highest-importance coordinates (`Bhagalpur, Bihar, India`).
- Out-of-Coverage Advisory Banner: Added an explicit check (`isWithinNorthIndiaGrid`). When a user searches a location outside the North India stubble harvest basin (such as Bhagalpur, Bihar), the map centers on the location with a pin, and a clear tactical warning banner informs the user that the location is outside the active North India monitoring basin, preventing false snapping to an arbitrary UP cell like `GRID-143`.
- Regional Gazetteer & District Association: Created `lib/gazetteer.ts` with comprehensive landmarks across Punjab, Haryana, Delhi-NCR, Western UP, Northern Rajasthan, and border zones. All 191 grid sectors now return rich `district`, `city`, `state`, and `locationLabel` metadata.
- UI Enhancements: Map hover tooltips, Incident Dossier titles, Priority Queue table, TopHeader, and Plate Header now clearly display district and city names for all sectors (e.g. `GRID-91: Sangrur, PB`, `GRID-143: Khurja / Bulandshahr, UP`, `GRID-63: Nihal Singh Wala / Ludhiana, PB`).
- Verification: 148/148 tests pass (`pnpm test`), 15/15 demo checks pass (`pnpm run demo-check`), TypeScript clean (`tsc --noEmit`).

**Session 5 — 2026-11-10**
Goal: Fix Leaflet runtime unmount/remount container errors on login and remove cross-district assignment options in favor of uniform automatic local authority routing.
Outcome:
- **Leaflet DOM Lifecycle Fixes**: Fixed `Cannot read properties of undefined (reading 'appendChild')`, `Map container is being reused by another instance`, and `Cannot read properties of null (reading '_targets')`. Added client-mounted state guard (`isMounted`), unique instance key generation (`key={mapInstanceId}`), and converted login persona selection from client router push to clean document navigation (`window.location.href = "/"`).
- **Uniform Automatic Local District Authority Routing (SPEC FR-7)**: Removed manual `<select>` assignment dropdown completely. Implemented `getLocalDistrictAuthority(district, state)` in `lib/auth.ts` to automatically route telemetry, observations, and directives to the designated district nodal officer (Sangrur &rarr; Gurpreet Kaur, Ludhiana &rarr; Harpreet Singh, Karnal &rarr; Anil Kumar, Bathinda &rarr; Manpreet Singh, Bulandshahr &rarr; Priya Verma; and all other districts &rarr; local district taskforce).
- **Central Command Universal Oversight**: Ensured Central Command (`central-admin`, Dr. Rajesh Sharma) can review, direct, and transition incident lifecycle status for any district across India without triggering cross-district or out-of-jurisdiction errors.
- **Verification**: 159/159 unit and integration tests passing (`pnpm test`); 15/15 preflight checks passing (`pnpm run demo-check`); TypeScript compiling cleanly (`tsc --noEmit`).

**Session 4 — 2026-11-10**
Goal: Dashboard administrative cleanup, full multi-tier Role-Based Access Control (RBAC), and All-India sovereign grid expansion.
Outcome:
- **Administrative UI Cleanup**: Eliminated all decorative military/surveillance filler (SURVEILLANCE HUD overlay, Lambert Conformal Conic projection labels, GSD specs, Bayesian confidence, SNR readouts, FIG 1.1 scale legends, graphic distance scale bars, SEC_CLEARANCE stamps, and non-functional layer toggles). Refocused on clean administrative KPIs (Active Fire Sectors, Observed Detections, Peak Thermal Intensity, Affected Districts).
- **Full Role-Based Access Control (RBAC)**: Implemented Central Command (`central_admin`) with all-India oversight, 5 District Authorities (`district_officer` across Sangrur, Ludhiana, Karnal, Bathinda, Bulandshahr) with server-side district-scoped write restrictions, and Public Observer (`observer`) read-only access.
- **All-India Grid & National Gazetteer**: Expanded monitoring to national coordinates `[68, 6, 98, 37.5]`, clipped to official Survey of India boundary (`public/data/india-boundary.geojson`). National gazetteer enriched across all 28 states and 8 union territories.
- **Verification**: 148/148 unit & integration tests pass (`pnpm test`); 15/15 demo-day checks pass (`pnpm run demo-check`); TypeScript compiles cleanly (`tsc --noEmit`).

**Session 3 — 2026-10-31**
Goal: Resolve IDE/TypeScript/lint/schema errors in `dashboard-map.tsx`, `incident-drawer.tsx`, and `package.json`.
Outcome:
- `package.json`: Moved `@types/leaflet` from `dependencies` to `devDependencies`, added `@types/geojson`, ran `pnpm install` cleanly.
- `lib/fallback-boundary.ts`: Added explicit `FeatureCollection<Polygon>` typing from `geojson` to fix TS2345 string literal type mismatch.
- `components/dashboard-map.tsx`: Added `GeoJsonObject` type import from `geojson`, removed `any` and eslint-disable, passed `boundaryStyle` directly, added stable `key` to `<GeoJSON>`, tightened `MapFlyTo` coordinate dependencies, and replaced `backdrop-blur-xs` with `backdrop-blur-sm`.
- `components/incident-drawer.tsx`: Added `aria-hidden="true"` to ambient backdrop, added Escape key event listener for modal a11y, extracted `STATUS_PILL_CLASSES` to eliminate nested ternary expressions, fixed conflicting `block flex` classes, replaced `shadow-2xs` with `shadow-xs`, and simplified `disabled={true}` to `disabled`.
- Verification: 148/148 unit & integration tests pass (`pnpm test`); 15/15 demo preflight checks pass (`pnpm run demo-check`); TypeScript compiles cleanly (`tsc --noEmit`); ESLint passes with 0 warnings (`eslint`); Next.js Turbopack production build compiles with 0 errors (`next build`).

**Session 2 — 2026-10-31**
Goal: Execute Phase 0 risk spikes (P0.1, P0.2, P0.3), resolve all UNKNOWNs, update documentation, and scaffold the Next.js walking skeleton (Phase 1).
Outcome: P0.1, P0.2, P0.3 completed and documented. ADR-012, ADR-013, ADR-014 recorded. All 3 UNKNOWNs eliminated.

**Session 1 — 2026-10-30**
Goal: convert the entire planning conversation into a persistent, agent-readable documentation set and lock the plan.
Outcome: plan LOCKED; `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/DATA_AND_ML.md`, `docs/FRONTEND_DESIGN.md`, `docs/PROJECT_TRACK.md`, `docs/HISTORY.md`, `docs/INTERVIEW_PREP.md`, `docs/MASTER.md`, `CLAUDE.md`, `AGENTS.md` generated.
Commit SHAs: N/A — no repository exists yet.
Evidence: files written to `/mnt/user-data/outputs/` (this session's sandbox); no deployed URL yet.
Problems encountered: none blocking; three items pushed to UNKNOWN/spike status rather than guessed (Vercel timeout figure, boundary-file correctness, DB idle-pause behavior).

## Failed experiments / do-not-repeat list

- **Do not use a rectangular or loose lat/long bounding box as the final India filter.** Proven insufficient by real data (a Thailand coordinate survived the user's own `india_fires_approx` filter). Use point-in-polygon against the actual national boundary (ADR-008).
- **Do not assume IMD can be called live from the deployed Vercel app.** Blocked by IP whitelisting incompatible with serverless (ADR-004).
- **Do not pursue the RTI Auto-Responder as literally scoped** ("search previous RTI records" implying a real government RTI corpus). No usable public dataset exists at that scale/shape (ADR-002).
- **Do not design a continuous 24-hour slider.** The underlying satellite data is discrete (~4–6 passes/day), not continuous; a smooth scrubber misrepresents the data (ADR-005).
