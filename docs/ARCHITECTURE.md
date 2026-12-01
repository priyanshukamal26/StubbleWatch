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
    U->>N: GET /api/grid
    N->>P: SELECT GridCell ORDER BY detectionCount DESC
    P-->>N: unified cell rows (severity, geometry, count)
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
  schema.prisma            — all models (District, User, GridCell, Detection, Incident, IncidentStatusLog)
  init.sql                 — standalone DDL SQL script for Neon Console SQL Editor
  seed.ts                  — unified reconciled database seed

proxy.ts                   — Next.js 16 protected route guard & RBAC header propagation

hooks/
  use-grid-data.ts         — React Query hooks for grid cells & per-cell detections
  use-incidents.ts         — React Query + Redux incident synchronization hook
  use-reports.ts           — React Query hook for district & central reconciled reports
  use-firms-sync.ts        — React Query mutation for manual NASA FIRMS sync + invalidation

app/
  layout.tsx               — root layout, SEO metadata, unified Providers (React Query + Redux + Context)
  providers.tsx            — QueryClientProvider + Redux Provider + UserProvider
  page.tsx                 — landing page (overview, how it works, who uses it, contributor footer)
  dashboard/               — interactive map dashboard + drawer + manual FIRMS sync + loading/metadata
  reports/                 — protected central & district reconciled reports (Parallel @summary/@modal + Intercepting modal + [districtId] + incident/[id])
  report/                  — ground verification & telemetry reporting workbench
  login/                   — sign-in portal with Zod validation & Server Action auth
  actions/incidents.ts     — Next.js Server Actions (createIncidentAction, updateIncidentStatusAction, signInAction, signOutAction)
  api/
    fires-sync/route.ts    — POST/GET (cron or authenticated officer/admin manual sync)
    grid/route.ts          — GET: canonical grid cells with severity & district enrichment
    detections/route.ts    — GET: individual detections for a given grid cell (FR-4)
    reports/route.ts       — GET: unified District & Central Command reconciled reports
    incidents/route.ts     — GET (list) / POST (create) with Zod & district scoping
    incidents/[id]/route.ts — GET / PATCH (status transitions + audit log)
    search/route.ts        — GET: proxies Nominatim, server-side debounce/cache

components/
  dashboard-map.tsx        — Leaflet wrapper, client component (`ssr: false`)
  grid-cell-layer.tsx      — renders colored cells on the map
  incident-dossier.tsx     — side dossier & role-scoped priority queue
  incident-drawer.tsx      — sector telemetry + multi-case selector + dispatch + response & audit timeline
  incident-audit-timeline.tsx — shared chronological status audit log viewer with actor role badges
  incident-status-controls.tsx — shared workflow state-machine & RBAC response controls
  incident-status-badge.tsx — semantic status pill component
  incident-detail-card.tsx — audit timeline, live response controls & case card (modal & permalink page)
  reports-client.tsx       — interactive District vs Central Admin ledger & filters
  reporting-view.tsx       — ground verification workbench
  top-header.tsx           — navigation, manual FIRMS sync, i18n toggle, role switcher, sign out

lib/
  prisma.ts                — Prisma client singleton
  demo-baseline.ts         — canonical district specs, slug normalization & test baseline
  fallback-snapshot.ts     — lazy server/CLI loader for committed 7,425-detection fallback JSON
  grid-persistence.ts      — shared bulk Postgres upsert/SQL updater for sync & seeding
  reports-math.ts          — pure District <-> Central Admin reconciliation math
  monitoring-data.ts       — server Data Access Layer (Postgres + NASA FIRMS + `use cache` ISR)
  schemas.ts               — Zod validation schemas (login, incidents, sync, file upload)
  i18n.ts                  — multi-locale dictionary (`en`, `hi`, `pa`)
  user-context.tsx         — React Context API (`useUser`) with `useSyncExternalStore`
  ui-store.ts              — Zustand UI/layout/locale store
  incidents-slice.ts       — Redux Toolkit slice, async thunks & memoized selectors
  store.ts                 — Redux Toolkit store configuration
  firms.ts                 — NASA FIRMS API wrapper (fetch + parse CSV)
  india-boundary.ts        — point-in-polygon clip against official Survey of India boundary
  grid.ts                  — grid generation & detection binning
  severity.ts              — confidence normalization + YlOrRd-7 severity scoring
  geocode.ts               — Nominatim wrapper with caching
  auth.ts                  — RBAC persona definitions & district boundary scoping
  server-auth.ts           — server-only cookie/header session helper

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
| GET | `/api/grid` | Session (any logged-in role) | — | `{ source, constellation, totalCells, activeCellsCount, realFiresCount, cells }` | 500 server error | Read-only (unified VIIRS + MODIS grid) |
| GET | `/api/detections` | Session | `?cell=<gridCellId>` | `Detection[]` | 404 unknown cell | Read-only |
| GET | `/api/incidents` | Session (RBAC-scoped) | `?districtId=` (admin/observer only; officers locked to own district) | `{ source, role, incidents }` (incl. `statusLogs`) | 403 cross-district query | Read-only |
| POST | `/api/incidents` | Session (officer/admin) | `{ gridCellId, detectionId?, assigneeId, note }` | `Incident` | 400 validation, 403 spoofed/cross-district or read-only | Validates cell jurisdiction; inserts `Incident` + initial log |
| GET / PATCH | `/api/incidents/[id]` | Session (RBAC + workflow guards) | `{ status, note, assigneeName? }` | `Incident` + full `statusLogs` | 400 direct `Pending -> Resolved`, 403 cross-district/read-only/officer-reopen, 404 | Updates `Incident` & appends `IncidentStatusLog` |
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
        datetime syncedAt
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

Indexes: `GridCell(severityScore)`, `GridCell(districtId)`, `Detection(gridCellId)`, `Detection(acqDatetime)`, `Incident(districtId, status)`, `User(districtId)`.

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

Node LTS (Node 20.x or later), Next.js 16.4.3 (App Router), TypeScript. Package manager: **npm** (HISTORY ADR-017, superseding ADR-011). Uses `package-lock.json`.

## 8. Deployment (empty repo → live URL)

Package manager: **npm** (HISTORY ADR-017, superseding ADR-011). Vercel auto-detects npm from `package-lock.json`, no special project config needed.

Step sequence:
1. `npm install` (runs `postinstall: prisma generate`)
2. `npx prisma db push` (or apply `prisma/init.sql`) and `npm run seed`
3. Push to GitHub.
4. Import repo into Vercel, set env vars (§6 table).
5. Connect Neon `DATABASE_URL` & `DIRECT_DATABASE_URL`.
6. Deploy; verify `/api/fires-sync` runs once manually before relying on Cron.
7. Vercel Cron hits `/api/fires-sync` daily at `06:00 UTC` via `vercel.json` (plus in-app **Sync FIRMS** trigger).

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
| Observation window with zero active fires | `activeCellsCount = 0` | Grid shows all-neutral sectors with 0 active fires | — |
| Officer tries cross-district incident action | Server-side role/district check fails | 403, generic "not authorized" message | — |
