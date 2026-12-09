# Architecture

## Overview

The application follows a layered architecture:

```
UI (React server/client components) ─┐
API route handlers (thin)            ├─► Service layer ─► Repository / Prisma ─► PostgreSQL
Background worker ───────────────────┘         │
                                               ├─► State machine (pure)
                                               └─► Provider strategies (mocked)
```

Rules enforced throughout:

- **No business logic in React components or route handlers.** Components
  render data; handlers parse input (Zod), check the session, call a service,
  and map errors to JSON responses.
- **Roles come only from the server-signed session**, never from client input.
- **All state changes that matter are transactional and audited.**

## Design patterns

### 1. Service Layer

- **Where:** `src/modules/orders/order.service.ts`,
  `src/modules/auth/auth.service.ts`,
  `src/modules/mailboxes/provisioning.service.ts`,
  `src/modules/audit/audit.service.ts`,
  `src/modules/customers/customer.service.ts`.
- **Why:** one place per use case (create order, retry, transition, login)
  shared by API routes, server components, and the worker. Keeps handlers
  trivial and makes the logic unit/integration-testable without HTTP.
- **Rejected alternative:** fat route handlers with inline Prisma calls.
  Faster to write initially, but duplicates authorization/idempotency logic
  across endpoints and cannot be reused by the worker.

### 2. Repository Pattern

- **Where:** `src/modules/orders/order.repository.ts` — query composition
  (filters, pagination, includes) and the raw-SQL claim query
  (`claimNextPending`). Simple single-table reads elsewhere use Prisma
  directly, which already acts as a generic repository.
- **Why:** isolates non-trivial data access (search/filter/pagination and
  `SELECT … FOR UPDATE SKIP LOCKED`) from business rules; the service never
  writes SQL.
- **Rejected alternative:** a repository class per model wrapping every
  Prisma call. Pure delegation boilerplate with no added value — Prisma's
  typed client already provides that abstraction.

### 3. State Machine Pattern

- **Where:** `src/modules/orders/state-machine.ts` (pure module:
  `ORDER_TRANSITIONS`, `canTransition`, `assertTransition`).
  Enforced inside transactions in `OrderService.transitionOrder`,
  `OrderService.retryOrder`, and the claim query.
- **Why:** the transition table is declarative, exhaustively unit-tested
  (`tests/unit/state-machine.test.ts`), and independent of HTTP/DB.
  `FAILED → PENDING` additionally requires an ADMIN actor.
- **Rejected alternative:** a library like XState. Powerful for UI-driven
  machines, but overkill for four statuses and five edges; it would add a
  dependency and runtime machinery for a 20-line table.

### 4. Strategy Pattern (providers)

- **Where:** `src/modules/providers/` — `MailboxProvider` interface,
  `MockMailboxProvider` base (delay + failure simulation),
  `GoogleMailboxProvider`, `MicrosoftMailboxProvider`, and a registry
  (`getProvider`) keyed by the `Provider` enum.
- **Why:** provisioning code depends only on the interface; swapping in real
  Google/Microsoft implementations later touches no calling code. Failure
  rate/delay/rng are injectable for deterministic tests.
- **Rejected alternative:** `if (provider === "GOOGLE") … else …` branches in
  the provisioning service. Works for two providers but couples the service
  to every provider's details and violates open/closed as providers grow.

### 5. Background Worker Pattern

- **Where:** `src/worker/index.ts` (standalone process, `npm run worker:start`
  / `worker:dev`, separate Compose service). Claims via
  `OrderRepository.claimNextPending`, processes via `ProvisioningService`.
- **Why:** provisioning takes seconds per mailbox and must not block web
  requests. Claiming uses PostgreSQL row-level locking
  (`FOR UPDATE SKIP LOCKED`) inside a transaction that also flips the order
  to `PROVISIONING` and writes the audit entry, so any number of worker
  instances can run without double-processing. Unexpected errors fail the
  order (audited) instead of leaving it stuck in `PROVISIONING`.
- **Rejected alternative:** in-process timers / Next.js API-triggered
  processing. Ties long jobs to the web lifecycle (restarts kill jobs),
  cannot scale horizontally, and risks double-processing without the same
  locking guarantees.

### 6. Idempotent creation (constraint-driven)

- **Where:** `Order.idempotencyKey` + `@@unique([customerId, idempotencyKey])`
  in `prisma/schema.prisma`; `OrderService.createOrder` pre-checks the key and
  catches `P2002` to return the winning row under races. The client
  (`create-order-form.tsx`) generates one UUID per logical order and reuses it
  across retries of the same submission.
- **Why:** correctness is enforced by the database, not by application
  timing; verified by a concurrent-duplicate integration test.
- **Rejected alternative:** an in-memory dedupe map or Redis lock. Loses
  guarantees across processes/restarts and adds infrastructure for something
  a unique index solves exactly.

## Authentication & authorization

- bcrypt (cost 12) password hashing; login compares against a dummy hash for
  unknown emails to equalize timing.
- Session = HS256 JWT (`jose`) in an httpOnly, SameSite=Lax cookie
  (`secure` in production). "Remember me" extends expiry from 24 h to 30 d.
- `src/middleware.ts` guards page routes (edge-compatible verification);
  every API handler and server page additionally calls
  `requireUser()` / `requireAdmin()` — defense in depth, since middleware
  alone is not a security boundary.
- Customer ownership checks live in `OrderService.getOrderForUser`; other
  customers' orders return 404 to avoid ID enumeration.

## Data model

- `User 1─N Order 1─N Mailbox`, `Order 1─N AuditLog`, `User 1─N AuditLog`
  (nullable actor; `NULL` = system worker).
- UUID primary keys; enums for roles, providers, and statuses; timestamps on
  all mutable rows; indexes on `Order(status, createdAt)`,
  `Order(customerId, createdAt)`, `AuditLog(orderId, createdAt)`.
- Audit rows are append-only and written in the same transaction as the
  status change they describe.

## Error handling

`src/lib/errors.ts` defines typed application errors (401/403/404/400/409).
`src/lib/api.ts#errorResponse` maps them (and Zod errors) to a consistent
JSON shape: `{ error: { code, message, issues? } }`. Unknown errors are
logged server-side and returned as a generic 500.