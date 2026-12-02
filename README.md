# StubbleWatch

> **Unified Satellite Stubble Burning Surveillance, Territorial RBAC & Incident Response Platform for India**

Live Deployment: **[https://stubblewatch.vercel.app/](https://stubblewatch.vercel.app/)**

StubbleWatch converts near-real-time NASA satellite fire detections (`VIIRS NOAA-20`, `VIIRS NOAA-21`, and `MODIS Aqua/Terra`) into a spatial severity grid clipped to Survey of India boundaries, paired with a server-enforced, district-scoped incident workflow. Every hotspot is tracked from satellite detection through field dispatch, verification, resolution, and central audit reopening.

---

## 1. Introduction to the Project

Every post-harvest season (October to November), thousands of thermal anomalies are detected across North and Central India. While satellite coordinates are publicly available through NASA FIRMS, most public portals stop at read-only heatmaps or aggregate counts. **StubbleWatch** connects raw satellite telemetry directly to field governance by providing:

- A **unified multi-constellation geospatial dashboard** (`VIIRS + MODIS Unified`) clipped strictly to official Survey of India (SOI) boundaries.
- A **3-tier Role-Based Access Control (RBAC)** workflow separating Central/Regional Command, District Nodal Officers, and Read-Only Observers.
- An **immutable audit trail** (`IncidentStatusLog`) tracking every dispatch, response note, evidence attachment, and lifecycle transition across PostgreSQL (Neon) and offline resilient fallback snapshots.

---

## 2. Problem Statement

Agricultural residue burning triggers severe seasonal air-quality degradation across the Indo-Gangetic Plain and adjoining states. Existing public monitoring tools face four engineering and operational shortcomings:

1. **Fragmented Sensor Visibility**: Viewing one satellite pass at a time hides simultaneous detections from overlapping constellations (`NOAA-20`, `NOAA-21`, `MODIS`).
2. **Geographic Leakage**: Naive rectangular lat/lng bounding boxes around North India leak cross-border detections (e.g., Pakistan, Nepal, Thailand) into domestic reports.
3. **No Actionable Accountability**: Static fire-count dashboards lack case assignment, field verification notes, evidence logging, and status lifecycle tracking.
4. **Unenforced Territorial Boundaries**: Without server-side jurisdiction checks, district officers could view or mutate incidents outside their legal authority, or skip mandatory review stages.

---

## 3. Problem Identification and Motivation

During initial feasibility testing against live NASA FIRMS API pulls (`1,562` pre-peak detections in a single day over North India):

- A loose bounding box let a coordinate in Thailand (`14.52128, 99.91885`) slip through, confirming that polygon clipping against the official India boundary is mandatory.
- Naive `0.5° × 0.5°` degree grids distort area at `~30°N` due to meridian convergence; true-kilometer geodesic cells (`~2,500 km²`) are required for consistent administrative density comparison.
- Comparing MODIS (numeric confidence `0-100`) and VIIRS (`l`/`n`/`h` flags) revealed incompatible confidence schemas that must be normalized before computing sector severity.
- With Suomi-NPP (`VIIRS_SNPP_NRT`) retiring in November 2026, ingest pipelines must explicitly bind active constellations (`VIIRS_NOAA20_NRT,VIIRS_NOAA21_NRT,MODIS_NRT`) and maintain a deterministic backup snapshot (`data/fallback-firms-snapshot.json`) so field demonstrations never fail during upstream network resets.

---

## 4. Objective of the Proposed Solution

1. **Sovereign Spatial Accuracy**: Clip 100% of ingested FIRMS coordinates via point-in-polygon testing against the dissolved Survey of India boundary (`public/data/india-boundary.geojson`) before persistence.
2. **Unified Multi-Constellation Telemetry**: Combine `NOAA-20`, `NOAA-21`, `AQUA`, and `TERRA` into a single active-sector grid while preserving per-pixel sensor and UTC acquisition metadata in cell drawers.
3. **Zero-Drift Reconciliation**: Guarantee mathematically identical telemetry and incident totals (`reconciled: true`) across District Officer views and Central Command national rollups via pure fold aggregation (`lib/reports-math.ts`).
4. **Strict Server-Side RBAC & State Machine**: Verify authoritative `GridCell -> District` ownership on every write (`HTTP 403` on cross-district spoofing), enforce `Pending -> Under Review -> Resolved` (`HTTP 400` on skipped review), and reserve `Resolved -> Under Review` audit reopening exclusively for Central/Regional Admins (`HTTP 403` for District Officers).
5. **Zero-Cost Production Resilience**: Operate completely on verified free-tier infrastructure (Next.js on Vercel Hobby, Neon serverless Postgres, NASA FIRMS, OpenStreetMap Nominatim, Esri Light Gray basemap) with an offline `7,425`-detection fallback dataset.

---

## 5. Major Features of the Application

- **Interactive India Choropleth Grid (`/dashboard`)**: `563` true-km grid cells (`419` active sectors, `7,425` detections in the unified baseline) shaded using the colorblind-safe **ColorBrewer YlOrRd-7** sequential scale (`lib/severity.ts`) calibrated via log-dampened counts, normalized confidence, and peak Fire Radiative Power (MW).
- **On-Demand & Scheduled NASA FIRMS Sync (`/api/fires-sync`)**: Supports authenticated officer/admin manual sync (`Sync FIRMS` button) and daily Vercel Cron (`0 6 * * *` via `vercel.json`) with single-flight locking, `firms2` failover, and single-statement SQL `jsonb_to_recordset` bulk upserts (`lib/grid-persistence.ts`).
- **3-Tier Visible RBAC Enforcement**:
  - **Central Command & Regional Admins**: All-India visibility, district filter dropdown, cross-district dispatch/updates, and exclusive `Resolved -> Under Review` audit reopening.
  - **District Nodal Officers (5 demo districts)**: All-India map context with teal-highlighted authorized sectors (`#0F766E`), district-scoped Priority Sectors, district-locked KPIs and `/reports`, and strict `HTTP 403` server blocking on foreign districts.
  - **Public Observer & Unassigned Officer**: National read-only telemetry and audit inspection with disabled sync/mutation controls (`HTTP 403` on writes).
- **Multi-Stage Incident Drawer & Verification Workbench (`/report`)**: Supports multiple incidents per sector, Server Action dispatch with optional evidence file validation (`<= 2 MB`), custom response notes, and embedded chronological status timelines.
- **Reconciled Reports & Audit Feed (`/reports`)**: Features an ISR-cached `@summary` national baseline banner, district-to-central reconciliation table, inline status transitions with response notes, expandable per-row audit logs, an intercepted modal route (`/reports/incident/[id]`), dynamic district routes (`/reports/[districtId]`), and a chronological **Audit & Response History Feed**.
- **Search & Multi-Locale Support**: Rate-guarded Nominatim place-name and raw coordinate (`lat, lng`) geocoding (`/api/search`) with instant demo caching, plus live `EN` / `हिं` / `ਪੰ` localization (`lib/i18n.ts`).

---

## 6. Demonstration of the Working Project

### 6.1 System Architecture & Data Pipeline

```mermaid
flowchart LR
    FIRMS["NASA FIRMS API (VIIRS N20/N21 + MODIS)"] -->|"CSV Fetch + Failover"| Clip["SOI Point-in-Polygon Clip (lib/india-boundary.ts)"]
    Snapshot["Fallback Snapshot (7,425 detections JSON)"] -.->|"Offline / Seed"| GridBin
    Clip -->|"Inside India Only"| GridBin["True-km Grid Binning & Severity (lib/grid.ts, lib/severity.ts)"]
    GridBin -->|"Bulk jsonb_to_recordset Upsert"| Neon["Neon PostgreSQL (Prisma + Serverless WS)"]
    Neon <-->|"DAL + Cache Tags (lib/monitoring-data.ts)"| NextApp["Next.js 16 App Router + API Routes"]
    Nominatim["OSM Nominatim Proxy (/api/search)"] <--> NextApp
    NextApp <-->|"SSR + React Query + Redux"| Browser["Officer / Admin Browser (Leaflet + UI)"]
```

### 6.2 Site Navigation & Next.js App Router Sitemap

```mermaid
flowchart TD
    Root["/ (Landing Page)"] --> Login["/login (Server Action + 9 Demo Personas)"]
    Root --> Dash["/dashboard (Unified Map + KPIs + Dossier + Drawer)"]
    Dash -->|"Nav Tab"| Work["/report (Split-Pane Verification Workbench)"]
    Dash -->|"Protected by proxy.ts"| Reports["/reports (Reconciled Ledger + Audit Feed)"]

    subgraph ReportsSlot ["app/reports Parallel & Intercepting Architecture"]
        Reports --> Summary["@summary (use cache ISR National Baseline)"]
        Reports --> Dist["/reports/[districtId] (Dynamic Route + SEC-1 403)"]
        Reports -->|"Soft Nav"| Modal["@modal/(.)incident/[id] (Intercepted Audit Modal)"]
        Reports -->|"Hard Nav / Refresh"| FullInc["/reports/incident/[id] (Standalone Audit Dossier)"]
    end
```

### 6.3 Incident Lifecycle & RBAC State Machine

```mermaid
stateDiagram-v2
    [*] --> Pending : "Dispatch Incident (POST /api/incidents or createIncidentAction)"
    Pending --> UnderReview : "Officer (In-District) or Admin [PATCH 200]"
    Pending --> Resolved : "BLOCKED: Must review first [HTTP 400 WORKFLOW_REVIEW_REQUIRED]"
    UnderReview --> Resolved : "Officer (In-District) or Admin [PATCH 200]"
    UnderReview --> Pending : "Return to Queue (Officer / Admin) [PATCH 200]"
    Resolved --> UnderReview : "Central / Regional Admin Audit Reopen ONLY [200] (Officer -> 403)"
    Resolved --> Pending : "BLOCKED: Reopen to Under Review first [HTTP 400]"
```

### 6.4 Database Schema (ER Diagram)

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

### 6.5 Evaluation Accounts & RBAC Verification Matrix

All **9** personas are seeded in Neon PostgreSQL (`prisma/seed.ts`) and available for 1-click switching on `/login` and in `TopHeader`:

| Persona Key | User | Role Tier | Scope & Privileges | Seeded Cases |
|---|---|---|---|---|
| `central-admin` | Dr. Rajesh Sharma | `central_admin` | All-India read/write, FIRMS sync, exclusive Audit Reopen (`Resolved -> Under Review`) | Escalated/reopened `inc-sangrur-01`, `inc-karnal-02`, `inc-bulandshahr-01`, `inc-pathankot-01` (16 visible) |
| `regional-admin` | Dr. Meera Nair | `admin` | Multi-state All-India oversight, escalations & Audit Reopen | Escalated `inc-ludhiana-02`, `inc-karnal-03`, `inc-raipur-01`, `inc-gwalior-01` (16 visible) |
| `sangrur-officer` | Gurpreet Kaur | `district_officer` | Strictly `dist-sangrur` (`grid-463`); foreign districts & reopen blocked (`403`) | `inc-sangrur-01`, `inc-sangrur-02`, `inc-sangrur-03` |
| `ludhiana-officer` | Harpreet Singh | `district_officer` | Strictly `dist-ludhiana` (`grid-464`, Ladhowal); foreign districts blocked (`403`) | `inc-ludhiana-01`, `inc-ludhiana-02`, `inc-ludhiana-03` |
| `karnal-officer` | Anil Kumar | `district_officer` | Strictly `dist-karnal` (`grid-548` & `grid-505` multi-sector) | `inc-karnal-01`, `inc-karnal-02` (Admin-reopened), `inc-karnal-03` |
| `bathinda-officer` | Manpreet Singh | `district_officer` | Strictly `dist-bathinda` (`grid-420`) | `inc-bathinda-01`, `inc-bathinda-02` |
| `bulandshahr-officer` | Priya Verma | `district_officer` | Strictly `dist-bulandshahr` (`grid-589`) | `inc-bulandshahr-01`, `inc-bulandshahr-02` |
| `observer` | Sunil Verma | `observer` | National read-only telemetry & logs; all mutations/sync blocked (`403`) | All 16 cases / 34 logs (read-only) |
| `unassigned-officer` | Vikram Patel | `officer` (`null` district) | Probationary unassigned read-only mode; all mutations/sync blocked (`403`) | All 16 cases / 34 logs (read-only) |

### 6.6 Local Setup & Verification Commands

```bash
# 1. Install dependencies (runs prisma generate via postinstall)
npm install

# 2. Configure environment variables
cp .env.example .env
# Populate DATABASE_URL, DIRECT_DATABASE_URL, FIRMS_MAP_KEY, NEXTAUTH_SECRET, CRON_SECRET

# 3. Push schema & seed Neon Postgres (121 districts, 9 personas, 563 cells, 7,425 detections, 16 incidents, 34 logs)
npx prisma db push
npm run seed

# 4. Run development server
npm run dev

# 5. Run full verification suites
npx tsc --noEmit
npm run lint
npm test                 # 191 assertions across 7 test suites
npm run demo-check       # 17 preflight asset, env, RBAC & snapshot checks
npm run build            # 24/24 Next.js production routes
npm run demo-rehearsal   # 6-step end-to-end live server rehearsal
```

---

## 7. Explanation of Important React.js and Next.js Concepts Used

| Concept | Implementation in StubbleWatch | Purpose |
|---|---|---|
| **App Router, Nested Layouts & Metadata API** | `app/layout.tsx`, `app/dashboard/layout.tsx`, `app/reports/layout.tsx`, `generateMetadata` | Route-scoped titles/SEO, OpenGraph (`opengraph-image.tsx`), `robots.ts`, `sitemap.ts`, and shared shells. |
| **Parallel Routes (`@summary`, `@modal`)** | `app/reports/layout.tsx`, `@summary/page.tsx`, `@modal/(.)incident/[id]/page.tsx` | Renders an independent ISR national summary banner alongside the interactive ledger and modal overlay slot. |
| **Intercepting Routes (`(.)incident/[id]`)** | `app/reports/@modal/(.)incident/[id]/page.tsx` + `app/reports/incident/[id]/page.tsx` | Soft navigation opens an audit modal preserving `/reports` underneath; hard refresh/deep-link renders the standalone page. |
| **Dynamic Routes & SSG Params** | `app/reports/[districtId]/page.tsx` (`generateStaticParams`) | Pre-declares canonical evaluation districts while enforcing runtime `SEC-1` cross-district `403` isolation. |
| **Cache Components (`"use cache"`), ISR & Tags** | `lib/monitoring-data.ts` (`cacheLife`, `cacheTag("reports")`), `updateTag("reports")` | Caches national report rollups and expires them immediately on incident dispatch, status transition, or FIRMS sync. |
| **Next.js 16 `proxy.ts`** | `proxy.ts` | Replaces legacy `middleware.ts` to guard `/reports` and `/report`, strip tampered `sw_session` cookies, and propagate RBAC headers. |
| **Server Actions (`useActionState`, `useOptimistic`)** | `app/actions/incidents.ts`, `components/incident-drawer.tsx`, `app/login/page.tsx` | Progressive form handling for login, Zod-validated incident creation with file metadata, and optimistic status feedback. |
| **Dynamic Code Splitting (`ssr: false`)** | `app/dashboard/page.tsx`, `components/reporting-view.tsx` | Lazy-loads Leaflet (`DashboardMap`) client-side only, preventing SSR `window is not defined` crashes. |
| **4-Tier State Separation (`ADR-015`)** | `hooks/` (React Query), `lib/incidents-slice.ts` (Redux Toolkit), `lib/ui-store.ts` (Zustand), `lib/user-context.tsx` (Context API + `useSyncExternalStore`) | Clean boundaries: React Query owns server caching/invalidations; Redux synchronizes incident mutations/counts; Zustand holds ephemeral UI/locale state; Context provides hydration-safe RBAC identity. |
| **End-to-End Schema Validation** | `lib/schemas.ts` (`zod@^4.6.7`) | Shared client/server validation for login, incident notes, status enums, sync params, and 2 MB evidence limits. |
| **React 19 Compiler & Hooks** | `next.config.ts` (`reactCompiler: true`), `useMemo`, `useCallback`, `useSyncExternalStore` | Compiler-assisted memoization and hydration-safe browser store synchronization. |

---

## 8. Technologies Used

| Layer | Technology | Version / Provider |
|---|---|---|
| **Framework & Runtime** | Next.js (App Router, Turbopack), React, TypeScript | `next@16.4.3`, `react@19.3.0`, `typescript@^5`, Node.js `v20+` |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons | `tailwindcss@^4`, `@tailwindcss/turbopack@^4`, `lucide-react@^1.65.0` |
| **State & Validation** | TanStack React Query, Redux Toolkit, Zustand, Zod | `@tanstack/react-query@^5.108.4`, `@reduxjs/toolkit@^2.15.0`, `zustand@^5.1.0`, `zod@^4.6.7` |
| **Database & ORM** | Neon Serverless PostgreSQL, Prisma ORM, Serverless WS | `prisma@6.19.3`, `@prisma/adapter-neon@6.19.3`, `@neondatabase/serverless@^1.2.2`, `ws@^8.23.1` |
| **Geospatial & Mapping** | Leaflet, React-Leaflet, Turf.js, DataMeet SOI GeoJSON | `leaflet@^1.9.4`, `react-leaflet@^5.0.0`, `@turf/*@^7.4.0` |
| **External Data (Zero Cost)** | NASA FIRMS Area API, OpenStreetMap Nominatim, Esri Light Gray Tiles | Free tiers only (no paid keys or credit cards) |
| **Tooling & Hosting** | npm (`package-lock.json`), ESLint 9, `tsx`, Vercel Hobby | Automated daily cron (`0 6 * * *`) + Fluid Compute |

---

## 9. Key Outcomes of the Project

1. **Zero Non-India Fire Leakage**: Verified via `tests/boundary-and-firms.test.ts` (`25/25`), accurately excluding border neighbors and the Thailand regression coordinate (`14.52128, 99.91885`).
2. **Full Multi-Satellite Operational Dataset**: Unified `7,425` real synced detections (`3,149` NOAA-20, `3,814` NOAA-21, `327` AQUA, `135` TERRA) across `419` active sectors (`563` total India cells) backed identically by Neon Postgres and `data/fallback-firms-snapshot.json`.
3. **End-to-End RBAC & Workflow Integrity**: Enforced `resolveAuthoritativeCellJurisdiction()` and `validateWorkflowTransition()` across APIs, Server Actions, and UI controls, seeded with **16 multi-stage incidents** and **34 chronological `IncidentStatusLog` records** across **121 Indian districts** and **9 distinct user personas**.
4. **100% Mathematical Reconciliation**: Pure fold aggregation guarantees District Officer reports and Central Command national totals match identically (`reconciled: true`), verified across `reports-and-schemas.test.ts`.
5. **Comprehensive Automated Verification**:
   - `npm test`: **191 passed, 0 failed** across 7 suites (`boundary-and-firms`, `grid-and-severity`, `unified-constellation-and-fallback`, `incident-workflow`, `geocode`, `error-matrix`, `reports-and-schemas`).
   - `npm run demo-check`: **17/17** preflight checks passed.
   - `npm run demo-rehearsal`: **6/6** live production server end-to-end steps passed.
   - `npx tsc --noEmit` & `npm run build`: **0** TypeScript errors; **24/24** routes built cleanly at **$0/month** infrastructure cost.