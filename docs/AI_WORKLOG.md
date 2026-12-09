# AI Worklog

This log records how AI assistance was used while building this project.
Fill in the sections below with **actual** prompts, mistakes, fixes, manual
changes, and time spent. Do not fabricate entries.

The "Build session record" section at the bottom contains verifiable facts
(git commit timestamps and fixes observed during the initial agent build).
Everything else is a template for you to complete.

---

## 1. Prompts log

| # | Date/Time | Phase/Task | Prompt (verbatim or faithful summary) | Outcome / files touched |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |

## 2. Mistakes and fixes

| # | Date | What went wrong | How it was detected (test/review/runtime) | Fix | Commit |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |

## 3. Manual (human) changes

| # | Date | File(s) | What was changed by hand and why |
| --- | --- | --- | --- |
| 1 | | | |
| 2 | | | |

## 4. Time tracking

| Date | Phase/Activity | Time spent | Notes |
| --- | --- | --- | --- |
| | Phase 1 — scaffold | | |
| | Phase 2 — database | | |
| | Phase 3 — auth | | |
| | Phase 4 — orders/state machine | | |
| | Phase 5 — providers/worker | | |
| | Phase 6 — admin UI | | |
| | Phase 7 — customer UI | | |
| | Phase 8 — tests/docs | | |
| | **Total** | | Target budget: 4 hours |

## 5. Verification checklist

- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm test` passes (unit)
- [ ] `npm run test:integration` passes (real PostgreSQL)
- [ ] `npm run build` succeeds
- [ ] Manual walkthrough: login → create order → worker processes → admin retry → audit log

---

## Build session record (initial agent build, 2026-12-09)

Verifiable facts from the initial automated build. Commit timestamps are
local time (PKT) taken from `git log`; they mark phase completion, not
measured work duration.

| Phase | Commit | Completed at |
| --- | --- | --- |
| 1 — scaffold + deps | `f11e127` | 05:35 |
| 2 — schema/migration/seed/Docker | `16c6d3e` | 05:36 |
| 3 — auth + login UI | `bca740c` | 05:38 |
| 4 — state machine + idempotency + APIs | `9b1dfb2` | 05:39 |
| 5 — providers + worker | `d6c310a` | 05:41 |
| 6 — admin dashboard | `9b9b708` | 05:42 |
| 7 — customer dashboard | `526e158` | 05:45 |
| 8 — tests + docs | (see latest commit) | |

Real issues encountered and fixed during that session:

1. `create-next-app` prompted interactively for Turbopack → re-ran with
   explicit `--no-turbopack --yes` flags.
2. Vitest 5 required `@types/node >= 22.12` (project had 20.x) → upgraded
   `@types/node` to ^22.
3. `empty-state.tsx` imported `LucideIcon` from `react` instead of
   `lucide-react` → caught by `tsc`, fixed before Phase 6 commit.
4. Long-running dev server accumulated stale `.next` chunks (404s on JS
   bundles, login form fell back to native GET submit) → cleared `.next`
   and restarted `next dev`. Recurred later when `npm run build` overwrote
   `.next` while the dev server was running → same fix; run production
   builds with the dev server stopped.
5. Vitest 5 removed `poolOptions` from config → replaced with
   `maxWorkers: 1` + `fileParallelism: false`.
6. Claim-safety integration test initially assumed only one leftover
   PENDING order and counted historical audit rows → fixed test to drain
   all pending orders and scope the audit assertion to the test window.
   No production code change was needed.

Environment note: Docker is not installed on the build machine, so the
Docker Compose path was authored but not executed there; all runtime
verification used the embedded PostgreSQL launcher (`npm run db:start`,
real PostgreSQL 19 binaries) instead.