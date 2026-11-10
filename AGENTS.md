# StubbleWatch — agent pointer file

Read `docs/MASTER.md` first, then `docs/PROJECT_TRACK.md` §A (NEXT-SESSION HANDOFF), then whichever of `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/DATA_AND_ML.md`, `docs/FRONTEND_DESIGN.md`, `docs/HISTORY.md`, `docs/INTERVIEW_PREP.md` the current task needs.

Three non-negotiables:
1. **Zero cost** — no paid tier, no card-required trial, ever, without explicit user sign-off (SPEC NFR-1).
2. **Docs are the contract** — don't deviate from SPEC/ARCHITECTURE without updating them; don't guess at an UNKNOWN, check `PROJECT_TRACK.md` for its spike status first.
3. **Update docs at session end** — rewrite `PROJECT_TRACK.md` §A fully; append to `HISTORY.md`.

Build preference: simple, commented, minimal files — see `ARCHITECTURE.md` §3 naming conventions before creating anything.

Package manager: **pnpm** (HISTORY ADR-011). Confirm this is still wanted before the first install if it's been a while or no lockfile exists yet.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
