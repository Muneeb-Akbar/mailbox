# Mailbox Order Manager

A full-stack SaaS-style application for ordering and tracking domain mailbox
provisioning. Customers create orders (domain + provider + mailbox count); an
independent background worker claims pending orders, provisions mailboxes
through mocked Google / Microsoft providers, and records every status change
in an audit log. Administrators manage all orders, retry failed ones, and
inspect customers and audit history.

## Tech stack

- Next.js 15 (App Router) + TypeScript (strict)
- PostgreSQL + Prisma ORM
- Tailwind CSS v4, Lucide icons, React Hook Form, Zod, Sonner
- Credentials auth: bcrypt hashing + signed JWT in an httpOnly session cookie (jose)
- Vitest (unit + real-PostgreSQL integration tests)
- Docker Compose for the full stack

## Quick start (Docker Compose)

Requires Docker with Compose v2.

```bash
cp .env.example .env
# Set AUTH_SECRET to a random 64-char hex string:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

docker compose up --build
```

This starts PostgreSQL 16, runs migrations + seed automatically, then starts
the web app on http://localhost:3000 and the background worker.

> Note: Compose maps PostgreSQL to host port **5432**. The `.env`
> `DATABASE_URL` (port 5433) is only used for non-Docker local development;
> the Compose services inject their own `DATABASE_URL` pointing at `db:5432`.

## Local development (without Docker)

This repo ships an embedded PostgreSQL launcher (real PostgreSQL binaries via
npm, stored in `.pgdata/`), so no system-wide database install is needed.

```bash
npm install
cp .env.example .env          # then set AUTH_SECRET (see above)

# Terminal 1 — database (port 5433)
npm run db:start

# Terminal 2 — migrations + seed (first time only)
npm run db:setup

# Terminal 3 — web app
npm run dev

# Terminal 4 — background worker (required for orders to process)
npm run worker:dev
```

Open http://localhost:3000.

### Environment configuration

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | ≥32-char secret used to sign session JWTs |
| `WORKER_POLL_INTERVAL_MS` | Worker poll interval (default 2000) |

### Database commands

| Command | Purpose |
| --- | --- |
| `npm run db:start` | Start embedded PostgreSQL on port 5433 |
| `npm run db:migrate` | Apply committed Prisma migrations |
| `npm run db:seed` | Seed admin + customer accounts (idempotent) |
| `npm run db:setup` | Migrate + seed |
| `npm run db:generate` | Regenerate Prisma client |

To create a new migration after editing `prisma/schema.prisma`:

```bash
npx dotenv -e .env -- prisma migrate dev --name <change-name>
```

## Login credentials (seeded)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Admin123!` |
| Customer | `customer@example.com` | `Customer123!` |

## Testing

```bash
npm run typecheck        # TypeScript strict check
npm run lint             # ESLint
npm test                 # unit tests (state machine, providers)
npm run test:integration # integration tests on a real throwaway PostgreSQL (port 5434)
npm run test:all         # unit + integration
```

Integration tests spin up their own embedded PostgreSQL instance, apply
migrations, and cover order creation, idempotency (including concurrent
duplicate requests), ownership isolation, admin-only retry, and concurrent
worker claiming (`FOR UPDATE SKIP LOCKED`).

## How it works

1. A customer submits an order with a client-generated idempotency key.
   The `(customerId, idempotencyKey)` unique constraint makes repeated
   submissions return the original order instead of creating duplicates.
2. The worker claims the oldest `PENDING` order using
   `SELECT … FOR UPDATE SKIP LOCKED`, flips it to `PROVISIONING`, and writes
   an audit entry — all in one transaction. Multiple workers are safe.
3. Each mailbox is provisioned by a mocked provider strategy (1–3 s per
   mailbox, ~20% simulated failure). Mailbox statuses are persisted as they
   complete.
4. The order becomes `ACTIVE` if every mailbox succeeded, otherwise `FAILED`.
   Only admins can retry (`FAILED → PENDING`), which resets mailboxes.

State machine: `PENDING → PROVISIONING → ACTIVE | FAILED`, `FAILED → PENDING`
(admin only). Invalid transitions are rejected with HTTP 409.

## Known limitations

- Providers are mocks; no real Google/Microsoft APIs are called.
- No signup flow, password reset, or rate limiting on login (seeded accounts only).
- Sessions are stateless JWTs; logout clears the cookie but a stolen token
  remains valid until expiry (no server-side revocation list).
- The worker provisions mailboxes sequentially per order; very large orders
  (50 mailboxes) take up to ~2.5 minutes.
- No CSRF token layer: mutation APIs rely on `SameSite=Lax` cookies and JSON
  content type; add CSRF protection before exposing to untrusted networks.
- Dashboard pages read the database on each request (no caching layer);
  status changes appear on refresh, not via live push.
- `bcryptjs` (pure-JS bcrypt implementation) is used instead of native bcrypt
  for portability; the hashing algorithm and cost factor (12) are the same.

## Demo video

_Placeholder — record a walkthrough (login → create order → worker processing
→ admin retry → audit log) and link it here._

## Project layout

```
src/
  app/            # routes: login, customer/*, admin/*, api/*
  components/     # ui/, layout/, orders/ (reusable presentational components)
  modules/        # auth, orders (state machine, service, repository),
                  # mailboxes, providers (strategy), audit, customers
  lib/            # db client, errors, validation (Zod), API helpers
  worker/         # independent background worker entry point
prisma/           # schema, migrations, seed
tests/            # unit/ and integration/ (Vitest)
docs/             # ARCHITECTURE.md, AI_WORKLOG.md
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for design-pattern details.