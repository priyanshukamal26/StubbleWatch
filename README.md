# StubbleWatch

**Satellite-Based Stubble Burning Detection & District Incident Tracking Dashboard**

[![Next.js](https://img.shields.io/badge/Next.js-16.4-141413?style=flat-square)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-141413?style=flat-square)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-141413?style=flat-square)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-D97757?style=flat-square)](https://www.prisma.io/)
[![Live Demo](https://img.shields.io/badge/Live-Vercel-1F7A74?style=flat-square)](https://stubblewatch.vercel.app/)

---

## Overview

**StubbleWatch** is an administrative geospatial surveillance and incident-response dashboard for monitoring agricultural crop-residue burning across India. It ingests near-real-time NASA FIRMS thermal detections (`VIIRS NOAA-20`, `VIIRS NOAA-21`, and `MODIS Aqua/Terra`), clips them strictly to official Survey of India boundaries, aggregates them into a 563-sector severity grid, and connects every flagged hotspot to an assignable, district-scoped enforcement workflow.

Live Deployment: **[https://stubblewatch.vercel.app/](https://stubblewatch.vercel.app/)**

---

## Visual Overview

### Interactive Satellite Hotspot Dashboard (`/dashboard`)
![Interactive Satellite Hotspot Dashboard](public/screenshots/dashboard_map.jpg)
*563-sector India choropleth shaded by ColorBrewer YlOrRd-7 severity, paired with reconciled KPIs, location search, and the Sector Incident Dossier.*

### Sector Incident History Drawer
![Sector Incident History Drawer](public/screenshots/incident_drawer.jpg)
*Per-sector detection telemetry (`Source:` satellite attribution and MW intensity), multi-case selector, status controls, and chronological audit history.*

### District & Central Reports (`/reports`)
![District and Central Reports](public/screenshots/reports_ledger.png)
*Incident Master Data table with 100% District-to-Central reconciliation, inline status transitions, and role-scoped response history.*

### System Architecture
![StubbleWatch System Architecture](public/screenshots/architecture_diagram.jpg)
*End-to-end pipeline from NASA FIRMS ingestion and Survey of India polygon clipping to Neon PostgreSQL persistence and Next.js App Router APIs.*

---

## Key Features

- **Unified Multi-Constellation Map (`/dashboard`)**: Combines `VIIRS NOAA-20`, `VIIRS NOAA-21`, and `MODIS` (`AQUA` / `TERRA`) passes across `563` true-kilometer sectors shaded on the colorblind-safe **ColorBrewer YlOrRd-7** scale (`lib/severity.ts`).
- **Survey of India Boundary Clipping**: Filters every ingested coordinate via Turf.js point-in-polygon checks against `public/data/india-boundary.geojson`, eliminating cross-border false positives (verified against the Thailand regression coordinate `14.52128, 99.91885`).
- **3-Tier Role-Based Access Control (RBAC)**:
  - **Central Command & Regional Admins**: Full national visibility, cross-district dispatch/updates, district filtering, and exclusive `Resolved -> Under Review` audit reopening.
  - **District Nodal Officers**: All-India visual map context with `#0F766E` authorized sector outlines, district-locked KPIs/reports, and `HTTP 403` server-side enforcement on foreign districts.
  - **Public Observer & Unassigned Officer**: National read-only telemetry and audit inspection (`HTTP 403` on mutations and sync).
- **Standardized Multi-Incident Sector Workflow**: Generates deterministic `inc-<district>-<NN>` IDs (e.g., `inc-karnal-04`), routes cases automatically to the sector's district nodal officer (`getLocalDistrictAuthority`), validates `Pending -> Under Review -> Resolved` transitions, and tracks optional evidence attachments (`<= 2 MB`).
- **Reconciled Reports & Chronological History (`/reports` & `/reports/incident/[id]`)**: Pure fold aggregation (`lib/reports-math.ts`) guarantees District Officer views and Central Command totals match identically (`reconciled: true`), alongside permanent per-incident dossier permalinks.
- **Place & Coordinate Search (`/api/search`)**: Rate-guarded OpenStreetMap Nominatim proxy supporting place names and raw `lat, lng` coordinates with in-memory caching.
- **Zero-Cost Offline Resilience**: Runs completely on free-tier services with a committed `7,425`-detection snapshot (`data/fallback-firms-snapshot.json`) so live demonstrations remain uninterrupted during upstream API resets.

---

## Problem & Engineering Design

Agricultural burning monitoring tools commonly suffer from four structural flaws that StubbleWatch addresses directly:

1. **Cross-Border Coordinate Leakage**: Loose lat/lng bounding boxes let neighboring-country fires (such as `14.52128, 99.91885` in Thailand) enter domestic datasets. StubbleWatch enforces true point-in-polygon clipping (`lib/india-boundary.ts`) before any detection is stored.
2. **Constellation & Schema Mismatch**: With Suomi-NPP (`VIIRS_SNPP_NRT`) retiring in November 2026 and MODIS (`0–100`) vs. VIIRS (`l`/`n`/`h`) using incompatible confidence formats, StubbleWatch binds active constellations (`VIIRS_NOAA20_NRT,VIIRS_NOAA21_NRT,MODIS_NRT`), normalizes confidence to `low` / `nominal` / `high` (`33` / `66` / `100`), and merges all passes into one unified grid.
3. **Geodesic Area Distortion**: Naive degree grids shrink along longitudes at `~30°N`. StubbleWatch generates equal-area true-km cells via `@turf/square-grid` (`~2,500 km²` North India calibration, `80 km` national sectors) for consistent severity comparison.
4. **Unverified Jurisdiction & Skipped Reviews**: Server-side `resolveAuthoritativeCellJurisdiction()` prevents client-side `districtId` spoofing (`HTTP 403`), and `validateWorkflowTransition()` blocks jumping straight from `Pending` to `Resolved` (`HTTP 400`).

---

## Technical Architecture & Workflows

### 1. Data & Request Pipeline

```mermaid
flowchart LR
    FIRMS["NASA FIRMS API\n(VIIRS N20/N21 + MODIS)"] -->|"CSV Fetch + Failover"| Clip["SOI Point-in-Polygon Clip\n(lib/india-boundary.ts)"]
    Snapshot["Fallback Snapshot\n(7,425 detections JSON)"] -.->|"Offline / Seed"| GridBin
    Clip -->|"Inside India Only"| GridBin["True-km Grid Binning & Severity\n(lib/grid.ts, lib/severity.ts)"]
    GridBin -->|"Bulk jsonb_to_recordset Upsert"| Neon["Neon PostgreSQL\n(Prisma + Serverless WS)"]
    Neon <-->|"DAL + Cache Tags\n(lib/monitoring-data.ts)"| NextApp["Next.js 16 App Router\n(proxy.ts + API Routes)"]
    Nominatim["OSM Nominatim Proxy\n(/api/search)"] <--> NextApp
    NextApp <-->|"SSR + React Query + Context"| Browser["Officer / Admin Browser\n(Leaflet + Dashboard UI)"]
```

### 2. Incident Lifecycle & RBAC State Machine

```mermaid
stateDiagram-v2
    [*] --> Pending : "Dispatch Incident (POST /api/incidents)"
    Pending --> UnderReview : "Officer (In-District) or Admin [PATCH 200]"
    Pending --> Resolved : "BLOCKED: Review required first [HTTP 400]"
    UnderReview --> Resolved : "Officer (In-District) or Admin [PATCH 200]"
    UnderReview --> Pending : "Return to Queue (Officer / Admin) [PATCH 200]"
    Resolved --> UnderReview : "Central / Regional Admin Reopen ONLY [200]\n(District Officer -> HTTP 403)"
    Resolved --> Pending : "BLOCKED: Reopen to Under Review first [HTTP 400]"
```

### 3. Database Schema (Prisma + Neon PostgreSQL)

```mermaid
erDiagram
    DISTRICT ||--o{ USER : "assigns"
    DISTRICT ||--o{ GRIDCELL : "contains"
    DISTRICT ||--o{ INCIDENT : "scopes"
    GRIDCELL ||--o{ DETECTION : "aggregates"
    GRIDCELL ||--o{ INCIDENT : "originates"
    USER ||--o{ INCIDENT : "assigned_to"
    INCIDENT ||--o{ INCIDENTSTATUSLOG : "audits"

    DISTRICT {
        string id PK
        string name
        string state
        float centroidLat
        float centroidLng
    }
    USER {
        string id PK
        string email UK
        string name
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
        int severityBucket
        string districtId FK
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
        string assigneeId FK
        string districtId FK
        string status
        string note
        string evidenceName
        int evidenceSize
    }
    INCIDENTSTATUSLOG {
        string id PK
        string incidentId FK
        string fromStatus
        string toStatus
        string changedBy
        string note
        datetime changedAt
    }
```

---

## Tech Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| **Framework & Runtime** | Next.js (App Router, Turbopack), React, TypeScript | `next@16.4.3`, `react@19.3.0`, `typescript@^5`, Node.js `v20+` |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons | `tailwindcss@^4`, `@tailwindcss/turbopack@^4`, `lucide-react@^1.65.0` |
| **State & Validation** | TanStack React Query, React Context API, Zod | `@tanstack/react-query@^5.108.4`, `zod@^4.6.7` |
| **Database & ORM** | Neon Serverless PostgreSQL, Prisma ORM | `prisma@6.19.3`, `@prisma/adapter-neon@6.19.3`, `@neondatabase/serverless@^1.2.2` |
| **Geospatial & Mapping** | Leaflet, React-Leaflet, Turf.js, DataMeet SOI GeoJSON | `leaflet@^1.9.4`, `react-leaflet@^5.0.0`, `@turf/*@^7.4.0` |
| **External Services** | NASA FIRMS API, OSM Nominatim, Esri Light Gray Basemap | 100% free-tier APIs (zero paid keys required) |
| **Tooling & Hosting** | npm (`package-lock.json`), ESLint 9, `tsx`, Vercel Hobby | Automated daily cron (`0 6 * * *`) via `vercel.json` |

---

## Project Structure

```text
stubblewatch/
├── app/
│   ├── actions/auth.ts                 # Cookie session Server Actions (signIn / signOut)
│   ├── api/
│   │   ├── detections/route.ts         # Per-sector satellite pixel telemetry
│   │   ├── fires-sync/route.ts         # Authenticated manual & Cron FIRMS ingestion
│   │   ├── grid/route.ts               # Unified 563-sector India grid endpoint
│   │   ├── incidents/
│   │   │   ├── route.ts                # District-scoped incident list & creation
│   │   │   └── [id]/route.ts           # Single incident lookup & lifecycle transitions
│   │   ├── reports/route.ts            # Reconciled District <-> Central Admin rollups
│   │   └── search/route.ts             # Rate-limited Nominatim & coordinate geocoder
│   ├── dashboard/page.tsx              # Main map, KPIs, dossier & drawer workspace
│   ├── login/page.tsx                  # RBAC sign-in portal with 9 preset accounts
│   ├── reports/
│   │   ├── page.tsx                    # District & Central Reports workbench
│   │   └── incident/[id]/page.tsx      # Standalone Case Dossier permalink
│   ├── globals.css                     # Warm editorial theme tokens & typography
│   └── page.tsx                        # Landing page
├── components/                         # Shared UI, Leaflet map, drawer, timeline & KPIs
├── data/fallback-firms-snapshot.json   # Committed 7,425-detection offline baseline
├── docs/                               # Architecture, spec, history & interview docs
├── hooks/                              # React Query hooks (grid, incidents, reports, sync)
├── lib/                                # Auth, FIRMS, SOI boundary, grid, severity, DAL
├── prisma/
│   ├── schema.prisma                   # 6-model PostgreSQL schema
│   └── seed.ts                         # Deterministic baseline & 16-incident seeder
├── public/
│   ├── data/india-boundary.geojson     # Survey of India aligned national boundary
│   └── screenshots/                    # README visual overview assets
├── scripts/                            # Preflight checks, rehearsal & snapshot exporter
├── tests/                              # 7 automated test suites (193 assertions)
├── proxy.ts                            # Next.js 16 route guard & session cookie validation
└── vercel.json                         # Daily 06:00 UTC FIRMS sync cron schedule
```

---

## Installation & Setup

### Prerequisites

- **Node.js** `v20+` and **npm**
- **PostgreSQL** database (e.g., [Neon](https://neon.tech/) free tier)
- **NASA FIRMS `MAP_KEY`** (free from [NASA FIRMS API](https://firms.modaps.eosdis.nasa.gov/api/map_key/)) — optional for offline fallback testing

### 1. Clone & Install

```bash
git clone https://github.com/priyanshukamal26/StubbleWatch.git
cd StubbleWatch
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Update `.env` with your credentials (see [Environment Variables](#environment-variables) below).

### 3. Push Schema & Seed Database

```bash
npx prisma db push
npm run seed
```

### 4. Start Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## API Reference

| Endpoint | Methods | Auth | Purpose |
|---|---|---|---|
| `/api/grid` | `GET` | Public | Returns `563` India grid cells with unified `VIIRS + MODIS` detections and severity scores |
| `/api/detections?cell=<id>` | `GET` | Public | Returns individual pixel detections (`lat`, `lng`, `frp`, `satellite`, `acqDatetime`) for a grid cell |
| `/api/fires-sync` | `GET`, `POST` | Officer/Admin session or `Bearer CRON_SECRET` | Fetches NASA FIRMS CSVs, clips to India, bins into grid, and upserts to PostgreSQL |
| `/api/incidents` | `GET`, `POST` | Authenticated session | Lists scoped incidents; creates new `inc-<district>-<NN>` cases with server-side jurisdiction verification |
| `/api/incidents/[id]` | `GET`, `PATCH` | Authenticated session | Retrieves case + `statusLogs`; executes state-machine transitions (`Pending -> Under Review -> Resolved`) |
| `/api/reports` | `GET` | Authenticated / Scoped | Returns 100% reconciled District and Central Command KPIs, ledger rows, and audit feed |
| `/api/search?q=<query>` | `GET` | Public | Resolves place names (Nominatim proxy) or raw `lat, lng` coordinates within India |

---

## Environment Variables

| Variable | Description | Required |
|---|---|---|
| `DATABASE_URL` | Neon PostgreSQL pooled connection string | Yes (for DB persistence) |
| `DIRECT_DATABASE_URL` | Neon PostgreSQL direct URL for Prisma schema push | Yes (for migrations/push) |
| `FIRMS_MAP_KEY` | NASA FIRMS Area API key for live satellite sync | Optional (fallback snapshot works without it) |
| `NEXTAUTH_SECRET` | Session/auth secret (`>= 32` characters) | Yes |
| `NEXTAUTH_URL` | Base application URL (`http://localhost:3000` locally) | Yes |
| `CRON_SECRET` | Bearer token protecting scheduled `/api/fires-sync` cron calls | Yes (in production) |

---

## Evaluation Accounts (RBAC Verification)

All **9** personas are pre-seeded via `prisma/seed.ts` and available as quick-fill presets on `/login` (default demo password: `12345678`):

| Persona Key | User | Role | Scope & Privileges |
|---|---|---|---|
| `central-admin` | Dr. Rajesh Sharma | `central_admin` | All-India read/write, FIRMS sync, exclusive Audit Reopen (`Resolved -> Under Review`) |
| `regional-admin` | Dr. Meera Nair | `admin` | Multi-state All-India oversight, escalations & Audit Reopen |
| `sangrur-officer` | Gurpreet Kaur | `district_officer` | Strictly `dist-sangrur` (`grid-463`); foreign districts & reopen return `403` |
| `ludhiana-officer` | Harpreet Singh | `district_officer` | Strictly `dist-ludhiana` (`grid-464`); foreign districts & reopen return `403` |
| `karnal-officer` | Anil Kumar | `district_officer` | Strictly `dist-karnal` (`grid-548`, `grid-505`); foreign districts & reopen return `403` |
| `bathinda-officer` | Manpreet Singh | `district_officer` | Strictly `dist-bathinda` (`grid-420`); foreign districts & reopen return `403` |
| `bulandshahr-officer` | Priya Verma | `district_officer` | Strictly `dist-bulandshahr` (`grid-589`); foreign districts & reopen return `403` |
| `observer` | Sunil Verma | `observer` | National read-only telemetry & logs; all mutations & sync return `403` |
| `unassigned-officer` | Vikram Patel | `officer` (`null` district) | Probationary read-only mode; all mutations & sync return `403` |

---

## Testing & Scripts

```bash
# Typecheck & lint
npx tsc --noEmit
npm run lint

# Run all 7 unit & workflow test suites (193 assertions)
npm test

# Preflight environment, asset, RBAC & fallback snapshot checks
npm run demo-check

# Production build & 6-step end-to-end live rehearsal
npm run build
npm run demo-rehearsal
```

| Script | Description |
|---|---|
| `npm run dev` | Starts Next.js 16 Turbopack dev server on `http://localhost:3000` |
| `npm run build` | Builds optimized production bundle (`13/13` App Router & API routes) |
| `npm run start` | Starts production Next.js server |
| `npm run seed` | Seeds `121` districts, `9` users, `563` cells, `7,425` detections, `16` incidents & `34` audit logs |
| `npm run snapshot:fallback` | Exports live synced detections into `data/fallback-firms-snapshot.json` |
| `npm run test` | Runs all 7 test suites under `tests/` |
| `npm run demo-check` | Runs 17 automated preflight checks |
| `npm run demo-rehearsal` | Runs a 6-step live HTTP walkthrough against a built server |

---

## Deployment

StubbleWatch is configured for **Vercel Hobby** (`vercel.json`) with **Neon Serverless PostgreSQL**:

1. Connect the repository to Vercel and add all keys from `.env.example` under **Project Settings → Environment Variables**.
2. Set `NEXTAUTH_URL` to your production Vercel URL (`https://stubblewatch.vercel.app`).
3. Vercel automatically deploys on push and schedules daily `06:00 UTC` satellite ingestion via `vercel.json` (`GET /api/fires-sync` authenticated with `CRON_SECRET`).

---

## Contributors

- **Priyanshu Kamal** — Co-Developer ([GitHub](https://github.com/priyanshukamal26) · [LinkedIn](https://www.linkedin.com/in/priyanshukamal26))
- **Kulvinder** — Co-Developer ([GitHub](https://github.com/Kulvinder377) · [LinkedIn](https://www.linkedin.com/in/kulvinder34/))
