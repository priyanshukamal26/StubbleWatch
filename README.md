# StubbleWatch

> Satellite-Based Stubble Burning Detection & Incident Workflow Dashboard for North India

StubbleWatch turns NASA satellite active-fire observations (VIIRS NOAA-20, NOAA-21, and MODIS) over North India into an actionable, district-scoped administrative incident queue. It features true-km 50km grid binning, severity scoring calibrated against observed Fire Radiative Power (FRP), discrete satellite-pass time navigation, and strict sovereign boundary clipping to official Survey of India cartographic standards.

## Tech Stack

- **Framework**: Next.js (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + Design Tokens (Brand Teal, Slate Neutrals, ColorBrewer YlOrRd-7)
- **Database**: PostgreSQL (Neon Free Tier) via Prisma ORM
- **Satellite Data**: NASA FIRMS Area API (VIIRS NOAA-20/21, MODIS Aqua/Terra)
- **Map & Spatial Math**: Leaflet + Turf.js (50km true-km projection & point-in-polygon clipping)
- **Geocoding**: OpenStreetMap Nominatim (debounced server-side)
- **Authentication**: Auth.js / NextAuth (Role-based & district-scoped)
- **Deployment**: Vercel Serverless (Fluid Compute)

## Getting Started

### Prerequisites

- Node.js LTS (v20+ or v24+)
- **npm** package manager (`v10+`, bundled with Node.js)

### Setup

1. Clone repository and install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Provide your Neon `DATABASE_URL`, NASA FIRMS `FIRMS_MAP_KEY`, and `NEXTAUTH_SECRET`.

3. Initialize database with Prisma:
   ```bash
   npx prisma db push
   ```

4. Start development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. Build for production:
   ```bash
   npm run build
   ```

## Architecture & Verification

All architectural decisions, boundary benchmarks, and API limits are verified and documented:
- `docs/MASTER.md` — Project entry point and locked decisions
- `docs/SPEC.md` — Functional & non-functional requirements
- `docs/ARCHITECTURE.md` — System architecture, API contracts, and free-tier limits
- `docs/FRONTEND_DESIGN.md` — Design tokens, component anatomy, and accessibility criteria
- `docs/DATA_AND_ML.md` — Satellite dataset specifications and severity formulas
- `docs/PROJECT_TRACK.md` — Live task tracker and session handoffs
- `docs/HISTORY.md` — Architectural Decision Records (ADR-001 through ADR-014)
- `docs/INTERVIEW_PREP.md` — Interview evaluation defense and learning ledger

