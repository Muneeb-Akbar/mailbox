# CLAUDE.md

Guidance for AI coding agents working in this repository.

## Project

Mailbox Order Manager — Next.js 15 (App Router) + TypeScript strict +
Prisma/PostgreSQL + Tailwind v4. Customers order domain mailboxes; an
independent worker provisions them via mocked providers; admins manage,
retry, and audit everything. Read `docs/ARCHITECTURE.md` before making
structural changes.

## Commands

```bash
npm run dev              # web app (needs DB running)
npm run db:start         # embedded PostgreSQL on :5433 (no Docker needed)
npm run db:setup         # migrate + seed
npm run worker:dev       # background worker (orders won't process without it)
npm run typecheck        # tsc --noEmit
npm run lint             # eslint
npm test                 # unit tests
npm run test:integration # real-PostgreSQL tests (own instance on :5434)
npm run build            # production build
```

Run typecheck + lint + relevant tests after every change. Never claim a
check passed without executing it.

## Architecture rules (do not violate)

1. **Business logic lives in `src/modules/*/…service.ts` only.** Route
   handlers (`src/app/api/**`) parse with Zod, call guards + services, and
   map errors via `errorResponse`. React components never contain business
   rules or fetch business data client-side when a server component can.
2. **Order status changes go through the state machine**
   (`src/modules/orders/state-machine.ts`) inside a Prisma transaction that
   also writes an `AuditLog`. Never update `Order.status` directly except in
   the claim query, which is itself transactional + audited.
3. **Idempotency is constraint-driven** — `(customerId, idempotencyKey)`
   unique. Don't replace it with app-level dedupe.
4. **Roles come from the server-signed session only** (`requireUser` /
   `requireAdmin`). Never accept a role/userId from request bodies.
5. **Worker claiming must stay `FOR UPDATE SKIP LOCKED`** inside a
   transaction. Don't "simplify" it to a plain find + update.
6. Providers implement `MailboxProvider` (Strategy). Add new providers as
   classes + registry entries, not branches in services.
7. Errors: throw typed errors from `src/lib/errors.ts`; don't hand-build
   error JSON in handlers.
8. Validation schemas live in `src/lib/validation.ts` (Zod v4).

## Conventions

- Path alias `@/*` → `src/*`.
- UI primitives in `src/components/ui/`, feature components in
  `src/components/orders|layout/`. Light theme, white cards, slate borders,
  indigo accent; status colors: PENDING amber, PROVISIONING blue, ACTIVE
  emerald, FAILED red.
- Server components fetch via services directly (no self-HTTP). Client
  components use `fetch` to `/api/*` for mutations, then `router.refresh()`.
- `tsx` runs TS scripts; package is CJS — **no top-level await** in
  worker/scripts (wrap in `main()`).
- Prisma migrations are committed; generate new ones with
  `npx dotenv -e .env -- prisma migrate dev --name <name>`. Never edit
  applied migrations.
- Tests: unit in `tests/unit/`, integration in `tests/integration/`
  (Vitest 5 — no `poolOptions`; use `maxWorkers`).

## Gotchas

- Two Vitest configs: `vitest.config.ts` (unit), `vitest.integration.config.ts`
  (integration, spins up its own PostgreSQL on :5434).
- `.env` is gitignored; `.env.example` documents required vars
  (`DATABASE_URL`, `AUTH_SECRET`).
- If dev-server JS chunks 404 after many edits, delete `.next` and restart.
- bcryptjs (pure JS) is intentional — don't swap to native bcrypt.
- Keep `docs/AI_WORKLOG.md` honest: record real prompts/fixes only.