# DATA_AND_ML — StubbleWatch

Last updated: 2026-10-30 09:39 IST

There is no trained model in this project. This file's "Model/AI" section is replaced by a rule/logic specification, per the doc-gen protocol's own instruction.

## 1. Dataset register

### 1.1 NASA FIRMS (primary, MUST)

| Field | Value |
|---|---|
| Publisher | NASA ESDIS / LANCE |
| URL | https://firms.modaps.eosdis.nasa.gov/api/ |
| License | Public domain — NASA "full and open sharing" policy [VERIFIED 2026-10-29] |
| Access | Free self-serve `MAP_KEY` via email signup, no approval wait, no card [VERIFIED 2026-10-29, https://firms.modaps.eosdis.nasa.gov/api/map_key/] |
| Rate limit | 5,000 transactions / 10 minutes per key [VERIFIED 2026-10-29] |
| Endpoint pattern | `/api/area/csv/{MAP_KEY}/{SOURCE}/{west,south,east,north}/{DAY_RANGE 1-5, whole days only}` [VERIFIED 2026-10-29, https://firms.modaps.eosdis.nasa.gov/api/area/] |
| Schema (confirmed columns) | `latitude, longitude, brightness/bright_ti4, scan, track, acq_date, acq_time (UTC, per-detection HHMM), satellite, instrument, confidence, version, bright_t31/bright_ti5, frp (MW), daynight` [VERIFIED 2026-10-29, https://www.earthdata.nasa.gov/data/tools/firms/active-fire-data-attributes-modis-viirs]. The `Type` field (vegetation/volcano/static-source/offshore) exists **only in the Standard-quality product, not NRT** — our pipeline never sees a ground-truth "this is a crop fire" label. |
| Latency | NRT: <3 hours globally, best-effort. RT: <30min. URT: <5min, **US/Canada direct-readout only, not applicable to India**. [VERIFIED 2026-10-29] |
| Update cadence | Fire maps refresh every 5 min; pre-packaged "last 24h/48h/7-day" CSV/SHP/KML files refresh hourly [VERIFIED 2026-10-29] |
| Coverage (temporal) | MODIS Terra from Nov 2000, Aqua from Jul 2002. VIIRS: NOAA-20 from Jan 2020, **NOAA-21 from Jan 2024**, Suomi-NPP 2012–**2026-11-02 (ending)** [VERIFIED 2026-10-29] |
| Coverage (spatial) | Global; VIIRS 375m pixel, MODIS 1km pixel — both far finer than our 50km grid cell |
| Known artifacts | Sun glint off reflective rooftops (algorithm-compensated), linear calibration-maneuver artifacts (lunar rolls), superheated-plume parallax displacement at night. None India-agriculture-specific. [VERIFIED 2026-10-29] |
| **⚠ Critical dated finding** | **Suomi-NPP VIIRS delivery to FIRMS stops permanently at 13:00 UTC on 2026-11-02** [VERIFIED 2026-10-29, https://www.earthdata.nasa.gov/news/blog/transitioning-from-suomi-npp-viirs-omps-what-firms-users-need-know, published 2026-10-27]. This falls *inside* the 10-day build window (started 2026-10-30). Design decision (ADR-006): SOURCE parameter = `VIIRS_NOAA20_NRT,VIIRS_NOAA21_NRT,MODIS_NRT` from the first commit, never SNPP. |
| Verdict | **USABLE** |

### 1.2 Our own live verification pull (2026-10-29, user-run script, outputs inspected directly)

| Metric | Finding |
|---|---|
| Total detections, broad bbox (67–100°E, 5–38°N), 1 day, 4 sources | 3,288 rows |
| By source (broad bbox) | NOAA-20: 1,369. SNPP: 936. NOAA-21: 508. MODIS (Terra 61 + Aqua 414): 475 |
| User's `india_fires_approx` filter (6.5–35.7°N, 68.1–97.4°E) | 3,185 rows — barely trimmed anything. **Proven insufficient**: a Thailand coordinate (14.52128, 99.91885) survived this filter. This is the direct evidentiary basis for ADR-008 (polygon clip, not bbox). |
| North India target bbox (73–81°E, 27–32.5°N), same day | **1,562 detections** — note this is *pre-peak* season (late Oct; Punjab/Haryana burning typically intensifies through November) |
| By source (North India bbox) | SNPP 537, NOAA-20 503, MODIS 275 (274 Aqua + 1 Terra), NOAA-21 247 |
| Confidence field format | **Confirmed inconsistent across sources**: MODIS gives numeric 0–100 (e.g. 21, 58–70 observed); VIIRS gives categorical `l`/`n`/`h` (low/nominal/high). **Must be normalized before blending into one severity score** — see §3. |
| FRP distribution (North India subset) | Median 4.5 MW, mean 6.6 MW, max 104.03 MW, 62 of 1,562 detections above 20 MW |
| Duplicates | Zero exact duplicates (same lat/lon/date/time) within any single file |
| Cross-source near-duplicates | 149 of 1,246 ~2km-rounded cells had detections from 2+ sources — treated as independent confirmation, aggregated per grid-cell-per-pass, not deduplicated away |
| Satellite pass clustering | N20: single cluster, 08:28 UTC (0 min spread). SNPP: 08:07–08:09 UTC. Aqua: 10:45 UTC. **N21: two clusters** — primary at 07:31 UTC (184 rows), secondary partial pass at 09:11–09:13 UTC (14 rows), ~1h40m apart — confirms real mid-latitude orbital-overlap double-coverage, not noise. Validates the discrete/snapped slider design (FR-5). |

### 1.3 India/district boundary candidates (needed for FR-1, FR-3, FR-7's district-scoping)

| Repo | License | Notes |
|---|---|---|
| `udit-001/india-maps-data` | MIT | State + district GeoJSON/TopoJSON |
| `datameet/maps` | CC BY 4.0 | Country, state, district, constituency boundaries + SOI index maps |
| `datta07/INDIAN-SHAPEFILES` | — | 753 districts, GeoJSON, ~37MB |
| `guneetnarula/indian-district-boundaries` | MIT | GOI-2019-recognised districts (except Saitual, Mizoram) |
| `yashveeeeeeer/india-geodata` | Mixed (CC BY 4.0 for datameet-sourced layers) | Has a **separate `survey-of-india/` folder** (SOI index/reference boundaries) AND a **separate `disputed/india-disputed-lsib.geojson`** (US State Dept LSIB — neutral/disputed boundary, explicitly NOT India's official claim) |
| `theju/india-admin-boundaries` | — | `national_boundary.geojson`, repo description says "includes disputed territories" |

[VERIFIED 2026-10-30 — repos located and described live; **NOT verified**: which specific file among these actually renders India's full official-claim boundary (undivided J&K, Aksai Chin, Arunachal Pradesh) as opposed to the LSIB/neutral version. This distinction matters directly for FR-3 ("official India-recognised" map) and has not been opened/inspected.]

**Verdict: USABLE WITH FIXES.** Fix #1: do not use the LSIB file for FR-3 — it is explicitly a neutral/disputed-boundary product, not India's official claim. Fix #2: before committing to a source, open the candidate boundary file and visually QA it against a known official Indian map (this is as much a visual check as a license check — tracked as a PROJECT_TRACK Phase-0 spike). Fix #3: slice to just the North-India states needed, don't ship all 753 districts.

### 1.4 Supporting services (not strictly "datasets," registered for completeness)

| Service | Role | License/cost |
|---|---|---|
| Nominatim (OpenStreetMap) | Place-name search (FR-6) | Free, ODbL data, 1 req/sec usage-policy limit |
| Open-Meteo | Serverless-safe weather/wind enrichment (LATER scope) | Free, no key |

## 2. Pipeline: raw → clean → features → DB

```mermaid
flowchart LR
    A[FIRMS Area API call - broad bbox, 3 sources] --> B[Parse CSV]
    B --> C[Point-in-polygon clip: India national boundary]
    C --> D[Clip to North India ROI - state/district list]
    D --> E[Normalize confidence field - MODIS numeric to bucket, VIIRS letter to bucket]
    E --> F[Bin into 50km true-km grid cells - Turf.js]
    F --> G[Compute severity score per cell]
    G --> H[Upsert GridCell + Detection rows in Postgres via Prisma]
```

Script locations (PROPOSED, unbuilt): `lib/firms.ts` (A–B), `lib/india-boundary.ts` (C), `lib/grid.ts` (D, F), `lib/severity.ts` (E, G), `app/api/fires-sync/route.ts` orchestrates all of the above.

Reproduction command (PROPOSED): `curl -X POST https://<deployed-url>/api/fires-sync -H "Authorization: Bearer $CRON_SECRET"`, or trigger via Vercel Cron.

## 3. Rule/logic specification (no ML — this replaces the "Model/AI" section)

**Confidence normalization** (PROPOSED, needed because the two product families use incompatible formats — confirmed in §1.2):
- VIIRS (`l`/`n`/`h`) → low=33, nominal=66, high=100
- MODIS (0–100 numeric) → used directly, or bucketed to low(<50)/nominal(50–75)/high(>75) if a simpler model is preferred

**Severity score formula** (PROPOSED default, adjustable — not dictated by the user, authored this session from the real FRP distribution in §1.2):

```
severity = normalize( log(1 + detectionCount) * mean(normalizedConfidence) * mean(frp) )
```

Rationale: raw detection count alone over-weights grid cells that happen to sit under a wide satellite swath; log-dampening plus an FRP (fire intensity) factor better reflects "how much burning is actually happening here" than a simple count. Calibrate the yellow→red color buckets (see FRONTEND_DESIGN) against the real observed distribution: median FRP 4.5MW, 96% of detections ≤20MW — so the top color bucket should kick in around the 20MW+ tail (62 of 1,562 detections in the verification pull), not at the median.

**Crop-fire proxy, explicitly not a ground-truth label**: a detection counts toward the North-India ROI's active dashboard *only if* it falls within the India boundary clip + the North-India ROI clip + (optionally, LATER) an agricultural-land mask. There is no satellite-confirmed "this is stubble, not a brick kiln" signal in the NRT product (confirmed in §1.1) — this limitation is stated explicitly in SPEC and INTERVIEW_PREP rather than implied away.

**Why rule-based, not trained ML**: zero GPU/Colab dependency, zero training-data requirement, zero model-deprecation risk, fully explainable in one sentence for cross-questioning, fits a 10-day solo timeline. If time allows, a LATER-scope classifier (crop-fire vs. other) would need an external land-cover join (e.g., a land-cover dataset) as training signal — explicitly out of MVP.

## 4. Experiment log

Not applicable — no ML experiments in this project (section dropped per the "if it doesn't apply, cut it" rule; retained as a one-line note rather than removed, so a future agent doesn't wonder if it was forgotten).
