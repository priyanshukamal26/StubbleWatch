# FRONTEND_DESIGN — StubbleWatch

Last updated: 2026-10-30 09:39 IST. **No existing DESIGN.md/brand file was provided** — this entire design system is authored fresh this session (logged in HISTORY), labeled PROPOSED throughout unless noted otherwise.

## 1. Design intent

**Personality (3 adjectives)**: Precise · Legible · Composed.
**Anti-adjectives**: Decorative · Playful · Alarmist.
**User context**: district officers, plausibly on mid-range Android devices over 4G in field/district offices; assume this as the performance baseline (not high-end desktop). English for MVP; structure kept i18n-ready for Hindi/Punjabi later (no hardcoded concatenated strings).
**Emotional goal**: the officer should feel in control and trust the data — not overwhelmed by it. This is a monitoring tool for a real environmental/public-health problem; tone stays calm and technical, never alarmist (no flame emoji, no siren-red "DANGER" styling — severity is communicated through the data-viz scale itself, not decoration).
**Signature idea**: the grid itself is the memorable device — a precise, snapped-to-satellite-pass heat grid, not generic map pins/clusters. The pass slider, labeled by actual satellite name and sized by real detection count, is the one interaction nobody else's fire dashboard has, because it's honest about what the data actually is (discrete passes, not continuous).
**Avoid-list**: unmodified default component-library look, generic purple/blue SaaS gradients, emoji as icons, lorem ipsum, stock hero imagery, literal flame iconography, traffic-light red/green clichés outside the severity scale itself.

## 2. Information architecture

**Sitemap** (deliberately minimal — explicit user preference for fewest files):
- `/login` — sign in
- `/` — the dashboard (map + slider + search + grid); role-conditional rendering (officer sees their district highlighted + scoped incident actions; admin sees all districts). **No separate `/officer` or `/admin` route trees.** Incident creation/assignment/review happens in an in-page drawer, not separate pages.

**Navigation model**: single-page app feel — top bar (logo, user menu, district indicator) + the map fills the rest of the viewport. Mobile: top bar collapses, search bar becomes a full-width expandable field, slider moves to a bottom sheet.
**Primary journey in 3 clicks**: click cell → click "Create incident" in panel → select assignee + submit.

## 3. Design tokens (exact values)

### 3.1 Color

**Brand (teal — deliberately not generic SaaS blue/purple)**:
`brand-50 #EEF9F8, 100 #D4F0EE, 200 #A9E1DD, 300 #7ACFC9, 400 #4BB8B1, 500 #2D9A93, 600 #1F7A74 (primary), 700 #1A625D, 800 #164D49, 900 #103835, 950 #0A2422`

**Neutral (slate)**:
`neutral-50 #F8FAFA, 100 #F1F4F4, 200 #E2E8E8, 300 #CBD5D5, 400 #94A3A3, 500 #64748B, 600 #475569, 700 #334155, 800 #1E293B, 900 #0F172A, 950 #020617`

**Semantic**: success `#16A34A`, warning `#D97706`, danger `#DC2626`, info `#2563EB` — used for system/UI messages (toasts, form validation), kept visually distinct from the severity data-viz scale so the two never get confused.

**Data-viz sequential (fire severity, yellow→red)**: ColorBrewer **YlOrRd-7**, a published colorblind-safe sequential scheme [SOURCE-STATED: ColorBrewer, widely-used standard, matches earlier D3 `interpolateYlOrRd` recommendation — not freshly re-fetched this session]:
`#ffffb2, #fed976, #feb24c, #fd8d3c, #fc4e2a, #e31a1c, #b10026`
Calibrated against the real FRP distribution (DATA_AND_ML §1.2): bucket boundaries at approximately the 0/15/30/50/70/85/96th percentiles of observed severity scores, so the top (darkest red) bucket corresponds roughly to the >20MW FRP tail actually observed in the data, not an arbitrary guess.

**Data-viz categorical (satellite source, for the pass-slider ticks)**: a small colorblind-safe categorical set distinguishing MODIS/NOAA-20/NOAA-21: `#1F7A74` (brand teal, MODIS), `#B08968` (warm tan, NOAA-20), `#5B6B8C` (slate-blue, NOAA-21) — chosen for mutual distinguishability under common color-vision deficiencies, verify with a simulator during QA (§12 checklist).

**Data-viz diverging (LATER — day-over-day trend comparison, not MVP)**: PROPOSED `#2166AC` (fewer than yesterday) → `#F7F7F7` (neutral) → `#B2182B` (more than yesterday).

**Light/dark mapping**: background = `neutral-50` (light) / `neutral-950` (dark); surface = `white` / `neutral-900`; text-primary = `neutral-900` / `neutral-50`; text-secondary = `neutral-600` / `neutral-400`; border = `neutral-200` / `neutral-800`.

**Contrast**: brand-600 on white = 5.1:1 (AA for normal text). neutral-900 on neutral-50 = 17.9:1. Severity-scale darkest red (`#b10026`) on white = 7.2:1 (used for text/icons on severe cells, not just fill). All PROPOSED pairings must be re-checked with an actual contrast tool during build, not assumed correct from this table alone.

### 3.2 Type

Font: **Inter** (self-hosted via Fontsource, free, strong tabular-figure support) for UI text; **JetBrains Mono** (free, OSS) for numeric/data displays (FRP values, coordinates, timestamps) — deliberately not the default system-ui stack, to avoid the "unmodified default" look.
Fallback stack: `Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` / `'JetBrains Mono', 'SF Mono', Consolas, monospace`.
Modular scale (1.25 ratio, base 16px): `xs 12.8px, sm 16px, base 16px, lg 20px, xl 25px, 2xl 31px, 3xl 39px`. Line-heights: 1.5 body, 1.2 headings. Tabular numerals (`font-variant-numeric: tabular-nums`) on all data displays (FRP, counts, coordinates) so columns of numbers align.

### 3.3 Layout and motion

Spacing scale (4px base): `1=4px, 2=8px, 3=12px, 4=16px, 6=24px, 8=32px, 12=48px, 16=64px, 24=96px`.
Radius: `sm=4px, md=8px, lg=12px, full=9999px` (pills/badges).
Elevation: subtle shadow steps only (`0 1px 2px rgba(0,0,0,.05)` → `0 4px 12px rgba(0,0,0,.1)`), no heavy skeuomorphism — consistent with "Composed" personality.
Breakpoints: 375 / 768 / 1024 / 1280 / 1536.
Icons: **lucide-react** (MIT, matches the broader available-library set), stroke-width 1.5–2, never filled unless indicating an active/selected state.
Motion: micro (hover/tap feedback) 150ms, standard (panel slide, color transitions) 250ms, panel-open 400ms. Easing: `ease-out` for entrances, `ease-in` for exits. **Reduced motion**: all slide/scale/spring animations collapse to instant opacity-only or no-animation state changes under `prefers-reduced-motion: reduce`.

### 3.4 Token file (CSS variables, excerpt)

```css
:root {
  --brand-600: #1F7A74;
  --neutral-50: #F8FAFA;
  --neutral-900: #0F172A;
  --severity-1: #ffffb2;
  --severity-7: #b10026;
  --space-4: 16px;
  --radius-md: 8px;
  --motion-standard: 250ms;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --neutral-50: #0F172A;
    --neutral-900: #F8FAFA;
    color-scheme: dark;
  }
}
```

Tailwind theme mapping: PROPOSED — extend `theme.colors.brand`, `theme.colors.neutral`, `theme.colors.severity` from the hex values above; extend `theme.spacing` from the 4px scale; extend `theme.fontFamily` with Inter/JetBrains Mono.

## 4. Component specs (MVP-critical components detailed; secondary ones summarized)

### Grid Cell (map polygon)
Anatomy: filled polygon (severity color) + 1px border (`neutral-300` light / `neutral-700` dark). States: default, hover (slight elevation via brightness +8%, cursor pointer), selected (2px brand-600 outline), empty/zero-detection (transparent fill, no border emphasis). Keyboard: cells are not individually tab-stoppable (impractical at ~150+ polygons); a parallel "cell list" (sorted by severity) provides keyboard/screen-reader access to the same data. ARIA: the map container has `role="img"` with a text summary; the cell list has proper `role="list"`/`listitem"`.

### Time Slider (snapped satellite-pass control)
Anatomy: horizontal track with discrete tick marks (one per real pass), tick size scaled by detection count, tick color matching the satellite-categorical palette, label on hover/focus showing satellite name + UTC/local time. States: default, dragging (Framer Motion spring, snaps to nearest real tick — never an interpolated position), focused (keyboard arrow-key steps between real ticks only). Keyboard: arrow keys move between actual passes; Home/End jump to first/last. ARIA: `role="slider"` with `aria-valuetext` set to the human-readable pass label (e.g. "NOAA-20, 08:28 UTC"), not a raw number.

### Cell Detail Panel (drawer)
Anatomy: slides in from the right (desktop) / bottom sheet (mobile), header with cell summary (count, max FRP, severity), scrollable detection list, "Create Incident" action. States: default, loading (skeleton rows), empty (shouldn't normally occur — only opens from a populated cell), error (fetch failed, retry button). Focus trap while open, returns focus to the triggering cell on close. Dismissal: close button, Escape key, click-outside.

### Search Bar
Anatomy: input + icon, expands slightly on focus (Framer Motion `layout`). States: default, focused, loading (spinner), results-found (pans map), no-results (clear empty message), error/rate-limited (clear message, no silent failure). Debounced to search-on-submit (Enter/button), not on-keystroke, per the Nominatim 1 req/sec constraint.

### Incident Status Badge
Pill component, color from semantic tokens (not severity tokens): Pending = `neutral-400` fill, Under Review = `warning`, Resolved = `success`. Text always included alongside color (never color-only) for accessibility.

### Stat Counter (header)
Animated count-up (react-countup) on dashboard load, respects reduced-motion (renders final value instantly if set).

### Toast
Via `sonner`. Used for: new high-severity incident notice (SHOULD-scope), save confirmations, error messages. Auto-dismiss 5s, manually dismissible, `role="status"` / `aria-live="polite"`.

## 5. Page inventory

### `/login`
Purpose: authenticate officer/admin. Entry: unauthenticated visit to `/`. Exit: redirect to `/` on success. Components: email/credential form, submit button, error message area. States: default, submitting, error (invalid credentials — generic message, no user-enumeration hints). Microcopy: headline "Sign in to StubbleWatch", button "Sign in", error "Couldn't sign you in — check your details and try again." No SEO needed (auth-gated tool).

ASCII wireframe (mobile, 375px):
```
┌─────────────────────┐
│     StubbleWatch     │
│                      │
│  [ email          ]  │
│  [ password       ]  │
│                      │
│  [    Sign in     ]  │
└─────────────────────┘
```

### `/` (Dashboard)
Purpose: the entire app. Persona: both roles, content scoped by role. Entry: post-login or direct visit (session check). Exit: logout via top-bar menu.
Components: top bar (logo, district indicator for officer / district filter for admin, user menu), search bar, map with grid-cell layer, time slider, cell detail panel (drawer, conditional), incident assign form (inside drawer), stat counter row.
Data/API: `GET /api/grid`, `GET /api/detections` (on cell click), `GET /api/search` (on query), `POST /api/incidents`, `PATCH /api/incidents/[id]`.
States: loading (skeleton grid + shimmer), populated, empty-pass (no detections for selected timestamp — neutral message, not an error), partial (some sources failed to sync — show what's available, note staleness), offline (cached last-known grid, "offline — showing last synced data" banner).
Permissions: officer sees/acts within their district only; admin sees/filters all.
Microcopy: header "StubbleWatch — North India, [date]"; empty-pass message "No detections for this pass."; create-incident button "Create incident"; status dropdown labels "Pending / Under Review / Resolved".
SEO/meta: N/A, auth-gated internal tool.

ASCII wireframe (desktop, 1280px):
```
┌──────────────────────────────────────────────────────────┐
│ StubbleWatch     [search______]      District: Punjab  ⋮  │
├──────────────────────────────────────────────────────────┤
│  Today: 1,562 detections   Active incidents: 4            │
├───────────────────────────────────────┬────────────────────┐
│                                        │  Cell detail        │
│            [ map with grid ]          │  12 detections       │
│                                        │  Max FRP 34 MW        │
│                                        │  [Create incident]     │
├───────────────────────────────────────┴────────────────────┘
│ ●──●──●────●──●   NOAA-20 08:28  NOAA-21 07:31 (+09:11)     │
└──────────────────────────────────────────────────────────┘
```

Every page above has a stated reason to exist; no additional pages proposed for MVP, consistent with the explicit minimal-files preference.

## 6. Overlay inventory

| Overlay | Trigger | Content | Dismissal | Priority |
|---|---|---|---|---|
| Cell detail drawer | Click grid cell | Detection list + create-incident action | Close button, Esc, click-outside | MUST |
| Incident assign form | "Create incident" inside drawer | Assignee select, optional note | Submit or cancel | MUST |
| Toast (save/error) | Any mutation | Confirmation or error text | Auto-dismiss 5s or manual | MUST |
| Toast (new high-severity) | Background sync detects a severe new cell | Short notice, links to that cell | Auto-dismiss or manual | SHOULD |
| Status-change confirm dialog | — | — | — | **SKIPPED for MVP** — instant update is simpler and matches the minimal-files/minimal-friction mandate; undo is via re-opening and changing status back, not a confirm modal |

## 7. Data-viz and AI-output presentation

Primary chart type: **choropleth grid** (not a traditional bar/line chart) — this IS the main visualization. Severity communicated via the YlOrRd fill, never by color alone (hover/click always surfaces the numeric count+FRP too). No AI/LLM output exists in this project, so no confidence/uncertainty-of-model-output section applies (no streaming UX needed either). If the LATER trend-comparison feature is built, it would use a simple bar or line chart (Chart.js, per earlier conversation's library survey) — out of MVP.

## 8. Forms, validation, voice/tone

Incident assign form: assignee (required select), note (optional textarea). Validation: PROPOSED via `zod` (free, pairs naturally with Next.js/Prisma) — assignee required, note max ~500 chars. Error pattern: inline field-level message, not a top-of-page summary. Voice: plain, operational, never alarmist — e.g. "Assign this incident" not "Urgent: assign now!".

## 9. Accessibility

WCAG 2.2 AA target. Touch targets ≥44px. Keyboard map: Tab through top bar → search → slider (arrow-key pass-stepping) → cell list (not individual map polygons, see §4) → drawer controls when open. Screen readers get the parallel cell list, not an attempt to narrate map polygons directly. 200% zoom: layout reflows, no horizontal scroll on the page body (wide content like the detection table scrolls in its own container). Reduced motion: per §3.3.

## 10. Performance budget

LCP < 2.5s, CLS < 0.1, INP < 200ms on mid-range mobile/4G (stated baseline). JS budget: Leaflet (lighter than MapLibre, chosen partly for this reason — ARCHITECTURE §2) + React + Prisma-client-free frontend bundle, lazy-load the map component (`dynamic(..., {ssr:false})`) so it's not in the critical initial bundle. Images: none required for MVP (no stock imagery, per avoid-list) — icons are SVG via lucide-react, not raster. Fonts: self-hosted via Fontsource, `font-display: swap`. Lazy loading: detail panel content fetched only on cell click, not pre-loaded. Skeleton screens: grid skeleton on initial load, row skeletons in the detail panel while fetching.

## 11. Implementation

Next.js App Router, TypeScript. **No Redux/Zustand/SWR/React Query** — plain React state (`useState`) + URL search params for slider-position/search-query state, and native `fetch` + `useEffect` for data loading. This is a deliberate simplicity trade-off (less automatic caching/revalidation) matching the explicit user preference for simple, understandable, minimal-dependency code over tooling sophistication; acceptable at this project's real data scale (~150–190 cells, a few hundred to ~1,600 detections/day). Folder structure: see ARCHITECTURE §3. Component naming: see ARCHITECTURE conventions. i18n readiness: no hardcoded concatenated strings; copy centralized enough to extract later, not a full i18n library for MVP.

## 12. Design QA checklist

- [ ] Screenshots at 375 / 768 / 1280
- [ ] Dark mode pass
- [ ] Keyboard-only pass (Tab/Shift-Tab/Enter/Esc through the full dashboard flow)
- [ ] Lighthouse accessibility ≥ 90, performance ≥ 90
- [ ] No hardcoded colors/spacing outside the token set (§3)
- [ ] Severity-scale categorical ticks checked with a color-vision-deficiency simulator

## 13. Demo-polish plan

First impression: dashboard loads already populated (pre-seeded demo data from a real synced day, not a live FIRMS call during the presentation — per PROJECT_TRACK demo-day checklist). Sample search queries ready in advance (e.g. a known Punjab town name, and a raw lat/long known to fall in a red cell). Loading choreography: skeleton grid fades to real data in one smooth transition, not a flash of empty state.
