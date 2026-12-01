# MASTER — StubbleWatch

**Name**: StubbleWatch (PROPOSED codename, trivially renameable — see HISTORY).
**One-liner**: A district-officer dashboard that turns NASA satellite fire detections over North India into an assignable, trackable incident workflow.
**Version**: pre-0.1 (no code written).
**Phase**: Phase 1 (ideation/feasibility) complete and LOCKED. Phase 0 (build spikes) not yet started.
**Status**: Planning complete, zero code exists.
**Last updated**: 2026-10-30 09:39 IST.

## What / why / for whom / success definition

**What**: a Next.js admin dashboard showing a 50km severity grid of satellite-detected fires over North India, clipped to actual Indian territory, with a discrete satellite-pass time control, click-for-detail, search, and a district-officer incident assign/review/track workflow.
**Why**: the stubble-burning season (Oct–Nov) produces more satellite fire detections per day than any small team can manually triage (1,562 confirmed in our own test pull, pre-peak); the detection data is already public, but a workflow layer to action it is generally not.
**For whom**: district-level nodal officers and administrators, as a solo academic (NextJS graduation assignment) project — not a formal company-sponsored hackathon; no external judging rubric exists.
**Success definition**: a working, demoable, zero-cost deployment covering SPEC's MUST requirements, defensible in a cross-questioning evaluation per INTERVIEW_PREP, built within the 10-day solo window.

## Locked-decisions table

| Decision | Choice | ADR |
|---|---|---|
| Problem | Stubble Burning Dashboard (RTI dropped) | HISTORY ADR-002 |
| Stack | React + Next.js (App Router) + Prisma | HISTORY ADR-001 |
| Fire data source | NASA FIRMS only | HISTORY ADR-003 |
| IMD role | Optional offline weather enrichment only, not live/not primary | HISTORY ADR-004 |
| Observation view | Unified multi-satellite feed (`VIIRS + MODIS Unified`, superseding discrete slider) | HISTORY ADR-018 (supersedes ADR-005) |
| FIRMS source list | `VIIRS_NOAA20_NRT,VIIRS_NOAA21_NRT,MODIS_NRT` (no SNPP) | HISTORY ADR-006 |
| AI/ML approach | Rule-based aggregation, no trained model | HISTORY ADR-007 |
| Country filter | India-polygon point-in-polygon clip, not a bounding box | HISTORY ADR-008 |
| Map library | Leaflet | HISTORY ADR-009 (PROPOSED) |
| Client state | Plain React state + fetch, no Redux/SWR | HISTORY ADR-010 (PROPOSED) |
| Postgres host | Neon free tier (auto-wake ~500ms) | HISTORY ADR-012 |
| India boundary source | datameet/maps india-soi.geojson (SOI-derived) | HISTORY ADR-013 |

## MVP in/out

**In (MUST)**: India-clipped FIRMS sync, 50km/80km unified grid + severity color, click-for-detail panel, unified VIIRS + MODIS view + committed live fallback snapshot, district-scoped officer login, incident create/assign/status.
**Should**: place/lat-long search, basic micro-interactions, full incident status-change log.
**Out (Later)**: ML crop-fire classifier, live IMD wind overlay, multi-season comparison, notifications. Full list: SPEC §4, §6.

## Stack snapshot

Next.js + React + Prisma + Neon free Postgres + NASA FIRMS + Nominatim + Leaflet + Framer Motion/GSAP + Auth.js, all hosted free on Vercel. Full table with verified limits: ARCHITECTURE §2.

## Architecture diagram

```mermaid
flowchart LR
    Browser --> NextApp[Next.js on Vercel]
    NextApp --> PG[(Postgres via Prisma)]
    NextApp --> FIRMS[NASA FIRMS]
    NextApp --> Nominatim
```
(Full diagram set: ARCHITECTURE §1.)

## Final annotated repo folder tree

```
prisma/schema.prisma        — all data models
app/                         — pages (login, dashboard) + API routes (fires-sync, grid, detections, incidents, search)
components/                  — one file per rendered thing (map, grid layer, dossier, drawer, search bar, badges)
lib/                           — one file per external concern (prisma, firms, india-boundary, grid, severity, geocode, persistence, fallback snapshot, auth)
public/data/                    — boundary GeoJSON assets
```
Full tree with per-file purpose: ARCHITECTURE §3.

## Document map

| File | Contains | Read when | Who updates it, when |
|---|---|---|---|
| MASTER.md | Entry point, locked decisions, repo tree | First, every session | Rarely — only on major pivots |
| SPEC.md | Requirements, MVP, traceability | Before building any feature | When scope changes |
| ARCHITECTURE.md | Stack, diagrams, API contract, DB schema, security | Before writing backend/infra code | When architecture changes |
| DATA_AND_ML.md | Dataset verification, pipeline, severity logic | Before touching FIRMS/data code | When data findings change |
| FRONTEND_DESIGN.md | Tokens, components, pages, a11y, performance | Before writing UI code | When design changes |
| PROJECT_TRACK.md | Current state, task table, handoff | **Every session, first** | **Every session, last** (rewrite §A) |
| HISTORY.md | Genesis, ADRs, change/session log | When "why was this decided" comes up | Every session (append-only) |
| INTERVIEW_PREP.md | Pitches, cross-questions, demo script | Before any presentation/evaluation | As decisions solidify |

## Source-of-truth rules

Running code and tests beat PROJECT_TRACK, which beats narrative docs (SPEC/ARCHITECTURE/etc.) when they conflict — but currently **no code exists**, so all docs in this set are the sole source of truth until Phase 0 begins. HISTORY owns "why"; SPEC owns "what's required"; ARCHITECTURE owns "how it's built"; PROJECT_TRACK owns "what's actually done right now."

## Agent operating rules

**Session-start protocol**: read this file, then `PROJECT_TRACK.md` §A (handoff), then whichever of SPEC/ARCHITECTURE/DATA_AND_ML/FRONTEND_DESIGN is relevant to the task at hand.
**Session-end protocol**: rewrite `PROJECT_TRACK.md` §A fully; append to `HISTORY.md` §G (progress log) and any new ADRs/change-log entries; update task statuses in `PROJECT_TRACK.md` §C.
**Definition of done** (per feature): matches its SPEC acceptance criterion, has no known regression against the error matrix (ARCHITECTURE §11), and is reflected in PROJECT_TRACK.
**Ask-before-doing list**: introducing any new paid-tier or card-required service; introducing a new state-management/data-fetching library beyond what ADR-010/ADR-015 specify; changing the locked tech stack (ADR-001); changing which boundary-data source is used for the India clip.
**Zero-cost rules**: NFR-1 (SPEC) — no exceptions without explicit user sign-off.
**Do-not-break invariants**: FR-1/FR-3 (India-only, polygon-clipped, not bbox — ADR-008); FR-5 (unified multi-constellation grid with zero partial pass hiding — ADR-018); SEC-1 (district-scoping enforced server-side, not just UI-hidden).

## Current-state dashboard

**Done**: Full React 19 + Next.js 16 application, Neon Postgres setup + seed, and npm migration.
**In progress**: nothing.
**Blocked**: nothing.
**Next**: See `PROJECT_TRACK.md` §A.

## Commands cheat-sheet

Package manager: **npm** (HISTORY ADR-017, superseding ADR-011). Uses `package-lock.json`.
- Install: `npm install`
- Run: `npm run dev`
- Prisma migrate / push: `npx prisma db push`
- Seed database: `npm run seed`
- Build: `npm run build`
- Deploy: push to the connected GitHub repo, Vercel auto-deploys

## Glossary

See `INTERVIEW_PREP.md` §Glossary for the full list (FIRMS, NRT, VIIRS/MODIS, FRP, bbox, point-in-polygon, choropleth).
