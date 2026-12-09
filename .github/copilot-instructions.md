# Copilot instructions — Mailbox Order Manager

Next.js 15 App Router + TypeScript strict + Prisma/PostgreSQL + Tailwind v4.
See `CLAUDE.md` and `docs/ARCHITECTURE.md` for full details.

## Non-negotiable rules

- Business logic only in `src/modules/**` service classes. API routes are
  thin: Zod parse → session guard (`requireUser`/`requireAdmin`) → service →
  `errorResponse` on failure. No business logic in React components.
- Order status transitions must use
  `src/modules/orders/state-machine.ts` and run in a Prisma transaction
  that writes an `AuditLog` (previousStatus, newStatus, actorId — null for
  the system worker).
- Order creation is idempotent via the `(customerId, idempotencyKey)` unique
  constraint; keep the P2002 catch-and-return-existing path.
- Worker claims orders with `SELECT … FOR UPDATE SKIP LOCKED` inside a
  transaction (`OrderRepository.claimNextPending`). Never weaken this.
- Never trust client-provided roles or user IDs; use the signed session.
- Providers follow the Strategy pattern (`MailboxProvider` interface +
  registry in `src/modules/providers/`). They are mocks — do not call real
  Google/Microsoft APIs.
- All dashboard numbers come from PostgreSQL queries; never hardcode stats.

## Style

- Zod v4 schemas in `src/lib/validation.ts`; typed errors from
  `src/lib/errors.ts`; consistent JSON error shape via `src/lib/api.ts`.
- UI: reusable primitives in `src/components/ui/`; light background, white
  cards, slate borders, indigo primary; badges — PENDING amber,
  PROVISIONING blue, ACTIVE emerald, FAILED red.
- `@/*` path alias; CJS package (no top-level await in tsx scripts).

## Verify before finishing

`npm run typecheck && npm run lint && npm test && npm run test:integration`
(integration tests start their own PostgreSQL on :5434). Run the worker
(`npm run worker:dev`) when testing order flows end to end.