# SPEC — StubbleWatch (Satellite-Based Stubble Burning Detection Dashboard)

> Project codename **StubbleWatch** is PROPOSED (authored this session, not dictated) — trivial to rename, just a string used in docs and `package.json`.

Last updated: 2026-10-30 09:39 IST

## 1. Requirement verification matrix

No formal competition rules document exists — this is CONFIRMED to be an academic NextJS graduation assignment, solo build, ~10-day window from 2026-10-30, evaluator = course instructor, no published judging rubric. The only "official requirement" text available is the problem statement itself.

| Official requirement (verbatim from PS) | Where covered | Status |
|---|---|---|
| "Build an administrative dashboard" | FR-7, SEC-1, ARCHITECTURE §Auth | PROPOSED design, not built |
| "displays satellite observations ... on an interactive map" | FR-1–FR-3 | PROPOSED design, not built |
| "suspected crop burning locations" | FR-1, FR-2, DATA_AND_ML §Severity logic | PROPOSED design, not built |
| "Detected incidents can be stored" | FR-1, FR-2, ARCHITECTURE §DB | PROPOSED design, not built |
| "assigned" | FR-7 | PROPOSED design, not built |
| "reviewed" | FR-7, FR-8 | PROPOSED design, not built |
| "tracked by district authorities" | FR-7, SEC-1 | PROPOSED design, not built |

Judging-criteria mapping: N/A — no rubric exists. Reasoning in INTERVIEW_PREP §Fit uses general academic axes (technical depth, originality, completeness, presentation) as a stand-in, labeled ASSUMED.

## 2. Problem, personas, landscape, differentiation

**Problem**: North India (Punjab, Haryana, Delhi-NCR, western/central UP, northern Rajasthan) sees hundreds to low-thousands of satellite thermal-anomaly detections per day during the Oct–Nov stubble-burning season (CONFIRMED by our own live pull: 1,562 detections in the North-India target bbox on 2026-10-29, which is *before* the season's typical peak). District-level officials need to turn this raw feed into an actionable, assignable, trackable queue.

**Persona**: District Nodal Officer (primary) — views only their own district(s), creates/receives incident assignments, updates status. Admin (secondary) — sees all districts, manages users/district assignments.

**Landscape / existing solutions**: State pollution control boards and the Commission for Air Quality Management (CAQM) already consume FIRMS-derived fire counts via the Forest Survey of India / NRSC relay pipeline [SOURCE-STATED, verified structurally in HISTORY ADR-003]. What's publicly visible is typically a **count dashboard** — informational, not a stateful workflow tool.

**Our differentiation**: not better detection (we use the same NASA satellites everyone else does) — the differentiation is the **assign → review → resolve workflow layer** on top of that data, which public count-dashboards generally don't expose. This is a modest, honest differentiation, not a claim of superior detection (see INTERVIEW_PREP cross-question #8).

## 3. Requirements

### Functional

| ID | Requirement | Priority | Acceptance criterion |
|---|---|---|---|
| FR-1 | System ingests NASA FIRMS active-fire detections for a broad India-region bbox query, then filters every returned point through a point-in-polygon test against the official India national boundary (not a rectangular/loose bbox) before storing. SOURCE parameter = `VIIRS_NOAA20_NRT,VIIRS_NOAA21_NRT,MODIS_NRT` (SNPP excluded — ends 2026-11-02, see DATA_AND_ML). | MUST | Given a sync run, every stored `Detection` row satisfies `pointInPolygon(indiaBoundary, lat, lon) = true`. Regression test: the known non-India point found in verification (14.52128, 99.91885 — Thailand) must NOT appear in `Detection` after the clip. |
| FR-2 | System aggregates stored detections into 50km×50km grid cells (true-km, projected — not naive lat/lon squares), clipped to the North India region of interest, each cell carrying a severity score (see DATA_AND_ML §Severity formula). | MUST | A `GridCell` row exists per populated cell per sync run; cell polygon area ≈ 2500 km² ± 5%. |
| FR-3 | Map renders ONLY Indian territory — no neighboring country's landmass, labels, or interactive grid cells. Basemap tiles may show neighboring geography for context but grid cells/data layers must not render or be clickable outside the India polygon. | MUST | Visual QA: render map at national-boundary zoom, confirm zero grid cells cross into Pakistan/Nepal/China/Myanmar/Bangladesh/Afghanistan. |
| FR-4 | Clicking a grid cell opens a detail panel listing individual detections (lat/lon, FRP, confidence [normalized across MODIS/VIIRS formats], satellite, acquisition time). | MUST | Panel shows N rows matching `GridCell.detectionCount`. |
| FR-5 | A time control limited to actual satellite-pass timestamps for the selected day (discrete, snapped — not a continuous scrubber), labeled by satellite, with tick size reflecting detection count (primary vs. secondary/partial passes, per the real NOAA-21 dual-pass finding). | MUST | Control renders one tick per distinct `acq_time` cluster found in that day's data; no interpolated/synthetic positions. |
| FR-6 | Search accepts a place name (resolved via Nominatim, debounced to submit-not-keystroke) or raw lat/long; pans/zooms map and highlights the containing cell. | SHOULD | Valid place name resolves to a map pan within 2s under normal network conditions; invalid query shows a clear empty state, no crash. |
| FR-7 | Authenticated, district-scoped officer can create an `Incident` from a cell/detection, assign it to a user, and move it through status (Pending → Under Review → Resolved). | MUST | Officer in District X cannot see/act on incidents scoped to District Y (enforced server-side, not just hidden in UI). |
| FR-8 | Incident status changes are timestamped (`updatedAt` minimum; full change-log table is SHOULD, not MUST). | MUST (minimum) / SHOULD (full log) | — |

### Non-functional / UX / Security / Deployment

| ID | Requirement | Priority |
|---|---|---|
| NFR-1 | Zero paid services anywhere in the stack; every dependency has a verified free tier, no card-required trial. | MUST |
| NFR-2 | Map stays responsive at verified real-world volumes (≤~190 grid cells post-clip, ≤~1,600 raw detections/day in-region) using SVG+CSS — no canvas/WebGL required (verified by direct cell-count math in HISTORY). | MUST |
| UX-1 | All map-adjacent micro-interactions respect `prefers-reduced-motion`. | SHOULD |
| SEC-1 | Officer routes are role- and district-scoped server-side (middleware/API check, not client-only). | MUST |
| SEC-2 | FIRMS `MAP_KEY` stored as an env var, never committed, never exposed to the client bundle. | MUST |
| DEP-1 | Deploys end-to-end on Vercel Hobby free tier, no card. | MUST |

## 4. MVP definition

**MUST (MVP)**: FR-1, FR-2, FR-3, FR-4, FR-5, FR-7, FR-8(min), NFR-1, NFR-2, SEC-1, SEC-2, DEP-1.
**SHOULD**: FR-6 (search), basic micro-interactions (hover/slide-in/skeleton loading), full incident status-change log.
**LATER**: ML crop-fire-vs-other classifier, IMD wind-overlay enrichment, multi-season historical comparison, email/push notification on new high-severity incident.

## 5. User journeys

```mermaid
flowchart TD
    A[Officer logs in] --> B[Dashboard loads: grid cells for officer's district]
    B --> C{Pick pass timestamp on slider}
    C --> D[Grid recolors for that pass]
    D --> E[Click a red/orange cell]
    E --> F[Detail panel: individual detections]
    F --> G{Create incident?}
    G -->|Yes| H[Assign to field officer]
    H --> I[Assignee updates status: Pending to Under Review to Resolved]
    G -->|No| B
```

```mermaid
flowchart TD
    S[Scheduled sync trigger] --> T[Call FIRMS Area API, broad India bbox]
    T --> U[Point-in-polygon clip: India boundary only]
    U --> V[Clip to North India ROI]
    V --> W[Normalize confidence field MODIS vs VIIRS]
    W --> X[Bin into 50km grid, compute severity]
    X --> Y[Upsert GridCell + Detection rows]
```

## 6. Out-of-scope (with reasons)

| Item | Reason |
|---|---|
| RTI Auto-Responder project | No usable public "previous RTI records" dataset exists at the needed scale/shape — see HISTORY ADR-002. Fully dropped, not a backup candidate. |
| ML classification of crop-fire vs. other thermal anomaly | FIRMS NRT product has no ground-truth `Type` label (only the Standard-quality product does); would need an external land-cover join; doesn't fit 10-day solo timeline. |
| Live IMD API calls from the deployed app | `api.imd.gov.in` requires IP whitelisting, incompatible with Vercel serverless's non-static egress IPs. |
| Continuous (non-snapped) time slider | Satellites provide discrete passes (~4–6/day), not continuous data; a smooth scrubber would imply data that doesn't exist. |
| Full national (all-India, all-year) coverage | Pilot scope is North India, Oct–Nov season, consistent with the actual stubble-burning problem and the 10-day timeline. |

## 7. Traceability matrix

| Requirement | Feature | Page | API | Table | Test |
|---|---|---|---|---|---|
| FR-1, FR-3 | FIRMS sync + India clip | — (background job) | `POST /api/fires-sync` | `Detection` | Unit: polygon-clip excludes known non-India point |
| FR-2 | Grid aggregation | `/` | `GET /api/grid` | `GridCell` | Unit: cell area ≈ 2500km²; integration: severity matches formula |
| FR-3, FR-4, FR-5 | Map + slider + panel | `/` | `GET /api/grid`, `GET /api/detections?cell=` | `GridCell`, `Detection` | Visual QA; manual pass-count check |
| FR-6 | Search | `/` | `GET /api/search` | — (proxies Nominatim) | Manual: valid/invalid query |
| FR-7, FR-8 | Incident workflow | `/` (drawer) | `POST /api/incidents`, `PATCH /api/incidents/[id]` | `Incident`, `User`, `District` | Integration: cross-district access denial |

## 8. Assumptions and open-questions register

| # | Item | Label | Resolution path |
|---|---|---|---|
| 1 | Exact North-India district/state list for the ROI clip | ASSUMED: Punjab, Haryana, Delhi-NCR, western/central UP, northern Rajasthan | Finalize once boundary file (PROJECT_TRACK spike) is inspected |
| 2 | Vercel Hobby function timeout, current exact figure | UNKNOWN | PROJECT_TRACK Phase-0 spike |
| 3 | Which boundary GeoJSON source is genuinely SOI-aligned ("official India-recognised") vs. LSIB/neutral | UNKNOWN | PROJECT_TRACK Phase-0 spike |
| 4 | Supabase/Neon free-tier idle/pause behavior and keep-alive need before demo day | UNKNOWN (not re-verified this session) | PROJECT_TRACK Phase-0 spike |
| 5 | Exact severity-score formula thresholds (where yellow ends, where red starts) | PROPOSED default given in DATA_AND_ML, adjustable | Tune after seeing real color output on real data |
| 6 | Whether full incident status-change audit log is MVP or SHOULD | ASSUMED: SHOULD (minimum `updatedAt` is MUST) | Confirm if time allows in Phase 2 |
