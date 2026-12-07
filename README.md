# Railway Ticket Booking System

Web application for searching train schedules, reserving seats, and booking
tickets.

**Status:** M3 identity is complete — **G-M3 passed 2026-12-08**. Cookie
sessions, RBAC/ownership, CSRF, hybrid login throttling and frontend auth
are implemented and verified. Next milestone: M4 search/schedules.
See [M3 evidence](docs/roadmap.md).
Public liveness is available at `GET /api/v1/health`; business modules
remain placeholders.
Product scope, architecture baseline, auth mechanism, repository layout, API
contract, test strategy, and all open policies are approved in
[docs/decisions.md](docs/decisions.md) (2026-12-04); payments are mock-only
for the MVP; remaining open: non-auth rate-limit thresholds, product name/brand, PDF
library choice.

## Stack

| Layer    | Technology                                      |
| -------- | ----------------------------------------------- |
| Client   | Next.js, TypeScript, Tailwind CSS, ShadCN UI    |
| Server   | Node.js, Express.js, TypeScript                 |
| Database | MongoDB                                         |
| Shape    | Modular monolith                                |

## Documentation

Start with [docs/README.md](docs/README.md).

- [Architecture](docs/architecture.md)
- [Security specification](docs/08-security.md) — canonical
- [Security standards](docs/security.md)
- [Roadmap](docs/roadmap.md)
- [Decisions](docs/decisions.md)

## Working Agreement

- Read [AGENTS.md](AGENTS.md) before changing code.
- Documentation first: record the task and any design decision before implementing.
- One roadmap task at a time; keep changes small and reviewable.
- Never trust the client for identity, ownership, fares, seat availability, or payment status.
- Run lint, type checks, and relevant tests after changes, and never report unverified success.
- OpenCode permissions are guardrails, not a sandbox; see [docs/security.md](docs/security.md).

## Getting Started

Backend prerequisites: Node.js 24 LTS and npm. From `server/`:

- `npm ci` — install the dependencies recorded in `package-lock.json`.
- `npm run dev` — run `src/server.ts` with tsx and watch for changes.
- `npm run typecheck` — check TypeScript (sources and tests) without generating files.
- `npm run lint` — run ESLint over the server sources and configuration.
- `npm test` — run the Vitest smoke suite (health, errors, CORS).
- `npm run build` — compile `src/` into `dist/` (test files excluded).
- `npm start` — run `dist/server.js` after building.

Copy `server/.env.example` to `server/.env` and adjust local settings. dotenv
loads `.env` when commands run from `server/`; existing process environment
variables take precedence. Never commit real connection strings or secrets.
The default API port is 4000 and the allowed client origin is
`http://localhost:3000`. `GET http://localhost:4000/api/v1/health` returns
`{"status":"ok"}` for process liveness; it does not assert database readiness.

For foundation-only development, `MONGODB_URI` may be blank; startup explicitly
reports database connectivity as unverified. To enable MongoDB, supply a URI
for an existing replica set (example URI in `.env.example`) and its database
name. The API connects, pings, and verifies replica-set topology before
listening; a configured but unavailable/standalone database aborts startup.
Replica-set provisioning and database connectivity were verified on
2026-12-07 against a MongoDB Atlas M0 development cluster (commit and
rollback exercised with temporary data; see `docs/roadmap.md`). Production
requires a MongoDB URI and an HTTPS client origin;
terminate HTTPS at the hosting reverse proxy. Better Auth routes are mounted
at `/api/v1/auth`; no business mutation endpoints exist yet.
SIGINT/SIGTERM drain HTTP and close MongoDB within 10 seconds.

Client commands from `client/` (Node.js 24 LTS and npm):

- `npm ci` — install the dependencies recorded in `package-lock.json`.
- `npm run dev` — start the Next.js dev server on `http://localhost:3000`.
- `npm run lint` — run ESLint.
- `npx tsc --noEmit` — type check without generating files.
- `npm run build` — production build (inlines `NEXT_PUBLIC_API_URL`).

Copy `client/.env.example` to `client/.env.local`; `.env.local` stays
git-ignored and must never hold real credentials.

Frontend authentication uses `/sign-in` and `/register`, with role-aware
navigation and sign-out. `/dashboard` and `/admin` are protected auth-only
shells. The Better Auth client uses `NEXT_PUBLIC_API_URL` plus `/auth`
and httpOnly session cookies; session tokens are never persisted in
localStorage/sessionStorage. Server authorization remains authoritative.
Unsafe API requests require `X-CSRF-Token`. Client auth/API helpers obtain
fresh session-bound or signed pre-auth proof from `GET /api/v1/csrf` before
each mutation; tokens are never persisted and mutations are not replayed.
Login retains native IP limits and adds MongoDB-backed hybrid protection:
five failures per account/signed-client start a non-extendable 15-minute
cooldown; account-wide progressive delay caps at two seconds, without a
global account lockout. Known/unknown accounts get the same safe errors.
Run auth policy checks from `client/` with
`node --experimental-strip-types --test lib/auth-policy.test.mjs lib/csrf-fetch.test.mjs`
(Node 24). `node tests/auth-security.browser.mjs` runs persisted native
Chrome/CDP checks with an isolated Chrome on port 9224, the client on 3000,
and a test API on 4100 (configure `PORT=4100`, `BETTER_AUTH_URL=http://localhost:4100`,
`CLIENT_ORIGIN=http://localhost:3000` when starting that API). The script
documents URL overrides and cleans up its exact UUID fixture account.

AI implementation is authorized for this foundation. Lint, type-check, and
test tooling is configured for both apps; security guardrails still apply.
