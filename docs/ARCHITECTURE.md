# ARCHITECTURE — StubbleWatch

Last updated: 2026-10-30 09:39 IST. Status: PROPOSED throughout — nothing has been built yet (Phase 1 ideation/feasibility is complete; Phase 0 build spikes have not started). Every endpoint, table and folder below is a design, not a verified implementation.

## 1. Diagrams

### 1.1 Components

```mermaid
flowchart LR
    subgraph Client
        Browser[Browser - Next.js App Router pages]
    end
    subgraph Vercel [Vercel Hobby - free]
        NextApp[Next.js app: pages + API routes]
    end
    subgraph DB [Supabase or Neon - free Postgres]
        PG[(Postgres via Prisma)]
    end
    subgraph External [External free services]
        FIRMS[NASA FIRMS Area API]
        Nominatim[Nominatim geocoder]
        OpenMeteo[Open-Meteo - optional wind layer]
    end
    Browser <--> NextApp
    NextApp <--> PG
    NextApp --> FIRMS
    NextApp --> Nominatim
    NextApp -.optional.-> OpenMeteo
```

### 1.2 Request flow (dashboard load)

```mermaid
sequenceDiagram
    participant U as Officer (browser)
    participant N as Next.js API route
    participant P as Postgres (Prisma)
    U->>N: GET /api/grid?pass=latest
    N->>P: SELECT GridCell WHERE pass_timestamp = ?
    P-->>N: cell rows (severity, geometry, count)
    N-->>U: JSON grid payload
    U->>N: Click cell -> GET /api/detections?cell=X
    N->>P: SELECT Detection WHERE gridCellId = X
    P-->>N: detection rows
    N-->>U: JSON detail payload
```

### 1.3 Auth flow

```mermaid
sequenceDiagram
    participant U as Officer
    participant A as Auth.js (NextAuth)
    participant P as Postgres
    U->>A: sign in (credentials or magic link)
    A->>P: verify user, load role + districtId
    A-->>U: session cookie (role, districtId claims)
    U->>N: request to /api/incidents (with session)
    N->>N: middleware checks role/districtId against requested resource
```

### 1.4 Deploy flow

```mermaid
flowchart LR
    Local[Local repo / AI agent commits] --> GH[GitHub repo]
    GH --> Vercel[Vercel - auto-deploy on push]
    Vercel --> Prod[Production URL - vercel.app]
    Cron[Vercel Cron - PROPOSED] -.triggers.-> SyncRoute[/api/fires-sync]
```

## 2. Stack table

| Choice | Why | Alternatives rejected | Free limit | Risk | Plan B | Migration path |
|---|---|---|---|---|---|---|
| Next.js (App Router) + React | CONFIRMED by user | — | Vercel Hobby hosting free | — | — | — |
| Prisma ORM | CONFIRMED by user | Raw SQL / Drizzle | Free (OSS) | No full native pgvector in stable 6.x — not relevant here (no vector search needed, RTI dropped) | — | — |
| Postgres host: **Neon** | Auto-wakes in ~500ms on connection (vs. Supabase manual-only resume — demo killer). 1GB storage free, no credit card. [VERIFIED 2026-10-30, https://neon.tech/docs/introduction/auto-suspend, https://neon.tech/pricing] | Supabase free (manual resume after 7-day idle = demo risk); MongoDB Atlas (data is relational) | Neon free: 1GB storage, 100 CU-hours/month, auto-suspend after 5min idle, auto-wake ~300-500ms | Auto-suspend is by design; cold-start ~500ms acceptable | N/A — decided | ADR-012 |
| Fire data: NASA FIRMS Area API | [VERIFIED 2026-10-29, https://firms.modaps.eosdis.nasa.gov/api/area/ and /api/map_key/] Free MAP_KEY, 5,000 transactions/10min | Building own detection model | Free | SNPP source retires 2026-11-02 [VERIFIED, https://www.earthdata.nasa.gov/news/blog/transitioning-from-suomi-npp-viirs-omps-what-firms-users-need-know] | Already designed around: SOURCE = `VIIRS_NOAA20_NRT,VIIRS_NOAA21_NRT,MODIS_NRT` from day one | — |
| India boundary polygon | datameet/maps `india-soi.geojson` — dissolved from Census of India 2011 / Survey of India official district data. Includes full Indian sovereign claim (PoK, Aksai Chin, Arunachal Pradesh). Single-feature polygon, ideal for point-in-polygon. CC-BY-SA 2.5 / ODbL. [VERIFIED 2026-10-30, https://github.com/datameet/maps/blob/master/Country/india-soi.geojson] | Rectangular bbox (PROVEN insufficient — ADR-008); india-composite.geojson (stitched from international sources, not pure SOI); Natural Earth / LSIB (don't match India's official claim) | Free GitHub GeoJSON, ~11.8MB raw (simplified to <1MB for production) | Must be simplified for bundle size | Simplify with Mapshaper; visual QA against known official map | ADR-013 |
| District boundaries | Satisfies "tracked by district authorities" | — | Free GitHub GeoJSON (several candidates, MIT/CC BY 4.0) | Not survey-grade | State as known limitation |
| Map library: **Leaflet** | Lighter than MapLibre (~40KB vs ~200KB+ gzip), simpler API for a flat 2D choropleth, fits performance budget and "simple code" mandate | MapLibre GL (rejected — don't need vector-tile/3D features it offers) | Free, OSS | Must be client-only (`dynamic(..., {ssr:false})`) — SSR crash if imported directly | — | — |
| Tile provider | Free OSM tiles or Carto free tier | Mapbox (requires card on some tiers) | Free within fair-use | — | — | — |
| Geocoding: Nominatim | Free, no key | Mapbox Geocoding, Google Places (both need cards/keys) | Free, **1 req/sec hard limit** | Rate-limit violation if un-debounced | Debounce to search-on-submit | — |
| Weather/wind: Open-Meteo | Free, no key, **no IP restriction** (serverless-safe) | IMD direct from Vercel (blocked, see below) | Free | — | — | — |
| IMD (user's access) | Cron/offline/local-dev enrichment only, LATER scope | Live per-request call from Vercel | — | **`api.imd.gov.in` requires IP whitelisting** — incompatible with Vercel's non-static egress IPs [SOURCE-STATED from earlier research this conversation, not re-verified this session] | Open-Meteo for any live serverless weather need |
| Auth: Auth.js (NextAuth) | Free, OSS, standard Next.js pairing | Custom JWT roll-your-own | Free | — | — | — |
| Geospatial math: Turf.js | True-km grid generation, point-in-polygon | Hand-rolled haversine math | Free, OSS | — | — | — |
| Hosting: Vercel Hobby | CONFIRMED zero-cost mandate | Render (also free-tier, listed in user's familiar stack) | Free; serverless function timeout **300s** [VERIFIED 2026-10-30, https://vercel.com/docs/functions/configuring-functions]; Cron available but **1x/day max** on Hobby [VERIFIED 2026-10-30, https://vercel.com/pricing] | Cron 1x/day may be insufficient for sub-daily sync — use external free cron (cron-job.org, GitHub Actions) or manual trigger | External free cron service for sub-daily polling; manual "Sync Now" button for demo |
| Animation: Framer Motion + GSAP + shadcn/ui + react-countup + @formkit/auto-animate + sonner | All free/MIT/OSS. GSAP confirmed 100% free including all former paid-Club plugins since April 2025 [VERIFIED this conversation, Webflow-owned] | Paid animation tooling | Free | — | — | — |

## 3. Folder structure

Minimal, clearly-named, no speculative layering (no `services/`, `repositories/`, `controllers/` — explicit user requirement). Next.js App Router conventions (`page.tsx`, `layout.tsx`, `route.ts`) already enforce self-explanatory names; discipline is applied to `lib/` and `components/` only.

```
prisma/
  schema.prisma            — all models (see §5 ER diagram)

app/
  layout.tsx                — root layout, theme, fonts
  page.tsx                  — THE dashboard (map + slider + search + grid) — role-conditional, no separate /officer or /admin route trees (minimal-files preference)
  login/page.tsx             — sign-in page
  api/
    fires-sync/route.ts      — POST, cron-triggered: pull FIRMS, clip to India, clip to ROI, bin into grid, upsert
    grid/route.ts             — GET: grid cells for a given pass timestamp
    detections/route.ts        — GET: individual detections for a given grid cell
    incidents/route.ts          — GET (list) / POST (create)
    incidents/[id]/route.ts      — PATCH (status/assignment update)
    search/route.ts               — GET: proxies Nominatim, server-side debounce/cache

components/
  dashboard-map.tsx          — Leaflet wrapper, client component, 'use client'
  grid-cell-layer.tsx         — renders colored 50km cells on the map
  cell-detail-panel.tsx        — slide-in drawer on cell click
  time-slider.tsx               — snapped satellite-pass control
  search-bar.tsx                 — place/lat-long search input
  stat-counter.tsx                — animated header numbers (react-countup)
  incident-status-badge.tsx        — status pill component
  incident-assign-form.tsx          — assign/status form inside the drawer

lib/
  prisma.ts                  — Prisma client singleton
  firms.ts                    — NASA FIRMS API wrapper (fetch + parse CSV)
  india-boundary.ts             — point-in-polygon clip against the official India boundary (Turf.js)
  grid.ts                         — 50km grid generation (true-km, projected) + binning
  severity.ts                      — confidence normalization + severity score formula (see DATA_AND_ML)
  geocode.ts                        — Nominatim wrapper with debounce/cache
  weather.ts                         — Open-Meteo wrapper (LATER scope, wind overlay)
  auth.ts                              — Auth.js config

public/
  data/india-boundary.geojson    — the national boundary polygon used for clipping (source TBD, see PROJECT_TRACK spike)
  data/districts-north-india.geojson — sliced district boundaries for the ROI
```

**Naming/coding conventions**: one file = one concern, named for what it does (no `utils.ts`, `helpers.ts`, `index.ts` barrel files). Every non-trivial function gets a one-line comment explaining *why*, not restating *what* the code already says. No abstraction introduced "for future flexibility" unless a MUST requirement needs it today.

## 4. Backend modules and API contract

All PROPOSED (unbuilt).

| Method | Path | Auth | Request | Response | Errors | DB effect |
|---|---|---|---|---|---|---|
| POST | `/api/fires-sync` | Cron secret header (not user-facing) | — | `{ synced: number, cellsUpdated: number }` | 401 if missing cron secret, 502 if FIRMS unreachable | Upserts `Detection`, `GridCell` |
| GET | `/api/grid` | Session (any logged-in role) | `?pass=<ISO timestamp or "latest">` | `GridCell[]` with geometry + severity | 400 invalid pass | Read-only |
| GET | `/api/detections` | Session | `?cell=<gridCellId>` | `Detection[]` | 404 unknown cell | Read-only |
| GET | `/api/incidents` | Session (district-scoped) | `?districtId=` (admin only; officer implicit) | `Incident[]` | 403 cross-district attempt | Read-only |
| POST | `/api/incidents` | Session (officer/admin) | `{ gridCellId, detectionId?, assigneeId, note? }` | `Incident` | 400 validation, 403 cross-district | Insert `Incident` |
| PATCH | `/api/incidents/[id]` | Session (assignee/admin) | `{ status, note? }` | `Incident` | 403 not assignee/admin, 404 | Update `Incident`, optionally insert `IncidentStatusLog` (SHOULD) |
| GET | `/api/search` | Session | `?q=<place name>` or `?lat=&lng=` | `{ lat, lng, displayName }` | 429 if Nominatim rate-limited (surfaced, not retried silently) | None (proxy, server-side debounce/cache) |

**Error model**: JSON `{ error: string, code: string }` on all non-2xx. **Rate limiting**: none custom for MVP (Vercel + Nominatim's own limits are the ceiling). **Caching**: `/api/grid` and `/api/search` responses cached briefly (e.g. in-memory or edge cache) to stay well under FIRMS/Nominatim limits. **Logging**: console-based for MVP; no external logging service (zero-cost mandate). **Prompt-injection handling**: N/A — no LLM calls anywhere in this project (section intentionally dropped per the "if it doesn't apply, cut it" rule).

## 5. Database

### ER diagram (PROPOSED — authored this session, not dictated verbatim by user)

```mermaid
erDiagram
    DISTRICT ||--o{ USER : "has officers in"
    DISTRICT ||--o{ GRIDCELL : "overlaps"
    GRIDCELL ||--o{ DETECTION : "aggregates"
    GRIDCELL ||--o{ INCIDENT : "source of"
    USER ||--o{ INCIDENT : "assigned to"
    INCIDENT ||--o{ INCIDENTSTATUSLOG : "history (SHOULD)"

    DISTRICT {
        string id PK
        string name
        string state
        json boundary
    }
    USER {
        string id PK
        string email
        string role
        string districtId FK
    }
    GRIDCELL {
        string id PK
        json geometry
        datetime passTimestamp
        string satellite
        int detectionCount
        float maxFrp
        float severityScore
    }
    DETECTION {
        string id PK
        string gridCellId FK
        float latitude
        float longitude
        float frp
        string confidenceNormalized
        string satellite
        datetime acqDatetime
    }
    INCIDENT {
        string id PK
        string gridCellId FK
        string detectionId FK
        string assigneeId FK
        string status
        string note
        datetime createdAt
        datetime updatedAt
    }
    INCIDENTSTATUSLOG {
        string id PK
        string incidentId FK
        string fromStatus
        string toStatus
        datetime changedAt
    }
```

Indexes (PROPOSED): `GridCell(passTimestamp)`, `Detection(gridCellId)`, `Incident(districtId-derived-via-gridCell, status)`, `User(districtId)`.

**Retention**: raw `Detection` rows pruned after a configurable window (e.g. 30 days) to stay within free-tier storage; `GridCell` aggregates retained indefinitely (small row count).

**Migrations/seed**: Prisma Migrate for schema; a seed script populates one demo day of pre-synced grid+detection data for the "demo that cannot fail" (see PROJECT_TRACK, demo-day checklist) — avoids a live FIRMS call during an actual presentation.

## 6. Security

- **Auth**: Auth.js (NextAuth), credentials or magic-link — PROPOSED, not finalized which provider.
- **Env vars**:

| Name | Purpose | Where set |
|---|---|---|
| `DATABASE_URL` | Prisma connection string | Vercel project env |
| `FIRMS_MAP_KEY` | NASA FIRMS API key | Vercel project env (server-only, never in client bundle) |
| `NEXTAUTH_SECRET` | Auth.js session signing | Vercel project env |
| `CRON_SECRET` | Authorizes `/api/fires-sync` calls from Vercel Cron | Vercel project env |

- **CORS**: N/A for MVP — same-origin Next.js app only.
- **Abuse controls**: Nominatim calls debounced server-side; FIRMS key never reaches the client; district-scoping enforced in API route logic, not just hidden in the UI.
- **Prompt-injection handling**: N/A, no LLM in this project.

## 7. Environment setup

Node LTS (PROPOSED: Node 20.x or later), Next.js (PROPOSED: latest stable at build time — pin exact version once `create-next-app` is actually run), TypeScript. Package manager: **pnpm**, not npm (HISTORY ADR-011). Exact versions ASSUMED/PROPOSED, not yet pinned — first real task in PROJECT_TRACK.

## 8. Deployment (empty repo → live URL)

Package manager: **pnpm** (HISTORY ADR-011). Vercel auto-detects pnpm from `pnpm-lock.yaml`, no special project config needed.

PROPOSED step sequence (unbuilt, unverified):
1. Confirm pnpm is still wanted (ask the user if unsure), then `pnpm create next-app@latest stubblewatch --typescript --app`
2. `pnpm add prisma @prisma/client`, `pnpm dlx prisma init`, write schema, `pnpm exec prisma migrate dev`
3. Push to GitHub.
4. Import repo into Vercel, set env vars (§6 table).
5. Connect Supabase/Neon `DATABASE_URL`.
6. Deploy; verify `/api/fires-sync` runs once manually before relying on Cron.
7. Set up Vercel Cron (or confirm Hobby-tier Cron availability — PROPOSED, not yet verified this session) to hit `/api/fires-sync` periodically.

## 9. Free-tier budget table

| Service | Limit | Expected use | Headroom | Behavior on exhaustion | Plan B |
|---|---|---|---|---|---|
| FIRMS | 5,000 txn/10min | A handful of calls per sync run, a few times/day | Very large | 429/error response | Back off and retry next cycle |
| Nominatim | 1 req/sec | Occasional user searches | Large, given debounce | 429/blocked | Debounce harder, cache common queries |
| Supabase/Neon free Postgres | ~0.5GB [ASSUMPTION] | Aggregated grid cells + pruned raw detections | Expected large given pruning | Writes start failing | Prune more aggressively, or migrate provider |
| Vercel Hobby | Function timeout 300s; Cron 1x/day max | A handful of calls per sync run; sync takes ~35-40s worst case | Very large (300s budget, ~40s use) | 504 FUNCTION_INVOCATION_TIMEOUT | Set `maxDuration = 60`, split sync if needed |
| Supabase/Neon free Postgres | Neon: 1GB storage, 100 CU-hours/month | Aggregated grid cells + pruned raw detections | Expected large given pruning | Writes start failing / CU-hours exhausted | Prune more aggressively; minimize keep-alive pings |

## 10. Health checks, rollback, keep-alive

Vercel serverless functions don't "sleep" the way a Render free-tier service does. **Neon free-tier** auto-suspends compute after 5 minutes of idle, but **auto-wakes on the next connection in ~300-500ms** [VERIFIED 2026-10-30]. No manual intervention needed. For demo day: no pre-demo steps required — the first DB query wakes Neon automatically. Rollback: Vercel's built-in previous-deployment rollback (no custom infra needed).

## 11. Error / edge-case matrix

| Scenario | Detection | User experience | Recovery/fallback |
|---|---|---|---|
| FIRMS API down/slow | Non-2xx or timeout from `/api/fires-sync` | Dashboard shows last successfully synced data, with a "last updated" timestamp | Retry on next cron cycle |
| Nominatim rate-limited | 429 from proxy | Search shows "try again in a moment" | Debounce harder |
| Grid cell with zero detections | `detectionCount = 0` | Cell not rendered or rendered neutral/transparent, not red | — |
| User has no district assigned | `districtId = null` | Read-only view, no incident actions available, clear message | Admin assigns a district |
| Boundary file fails to load | Fetch/parse error on `india-boundary.geojson` | Map falls back to a conservative hardcoded bbox (temporary, logged as degraded) | Fix asset, redeploy |
| Slider pass with zero North-India detections | Empty `GridCell[]` for that pass | Grid shows all-neutral with a note "no detections this pass" | — |
| Officer tries cross-district incident action | Server-side role/district check fails | 403, generic "not authorized" message | — |
