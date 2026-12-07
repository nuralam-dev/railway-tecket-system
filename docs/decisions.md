# Decisions

Record durable decisions here before implementation. Keep entries short.
Open policies from [01-brief.md](01-brief.md) §9 are written P1–P8 there;
referenced here and in [02-requirements.md](02-requirements.md) as
POL-01–POL-08.

## Template

```md
### YYYY-MM-DD — Title

- Status: proposed | accepted | superseded
- Context: why a decision is needed
- Decision: what was chosen
- Consequences: trade-offs or follow-up work
```

## Accepted

### 2026-12-04 — Backend foundation implementation authorized

- Status: accepted
- Context: the user authorized AI implementation, superseding earlier placeholder-only/manual-coding requests for this foundation.
- Decision: implement the M2 backend foundation with the requested dependencies, preserving AD-02/AD-03 and all security guardrails. No standing manual-only rule was found in AGENTS.md; historical placeholder-task evidence remains historical. Document `GET /api/v1/health` as public liveness (`200 {"status":"ok"}`), not database readiness; no prior health path was specified. Use local port 3001 as already shown in OpenAPI. MongoDB URI is optional outside production for foundation-only development; production requires it. A configured database must connect, ping, and identify as a replica set before HTTP starts; failures abort startup. No business routes exist in disconnected development.
- Consequences: MongoDB connectivity remains unverified when configuration is absent. Never log connection strings or raw errors. Graceful shutdown drains HTTP then closes MongoDB, with a 10-second deadline. JSON bodies are capped at 100 KiB (framework default made explicit); this is not a rate-limit policy. Auth, CSRF-protected mutations, and business features remain future tasks.

### 2026-12-07 — Better Auth native account/session schema

- Status: accepted (user-approved 2026-12-07)
- Context: DM-14/DM-15 and openapi described `users`/`sessions`/`auth_sessions` with a `passwordHash` field, while Better Auth's native schema uses `user`, `session`, `account`, `verification` with the password hash in `account.password`. Collection naming was an open conflict (08 §conflicts).
- Decision: use Better Auth's configured native account/session schema unchanged; sync 06-database.md (DM-14/DM-15, §2 collections, ER, indexes, retention), 08-security.md (SEC-01/SEC-02, conflicts), AGENTS.md, and openapi (routes `/auth/sign-up/email`, `/auth/sign-in/email`, `/auth/sign-out`, `/auth/get-session`; cookie `better-auth.session_token`; `UserSession` = user + session) to the implementation.
- Consequences: TTL index targets `session.expiresAt` (verified `expireAfterSeconds: 0`); registration always writes `passenger`/`active` (server-set, not client-input); contract consumers must call the library paths and expect 200/401/422 status semantics; rate-limit thresholds remain open.

### 2026-12-07 — M2 tooling and development port 4000

- Status: accepted
- Context: G-M2 needs lint, typecheck, and a test runner green; OpenAPI/README/AGENTS listed port 3001 while the running `.env` uses 4000 (user-directed); no server linter or runner existed. typescript-eslint (8.74.0, even canary) has no TypeScript 7.0 support — TS 7.0 ships no programmatic API until 7.1.
- Decision: align the documented development port to 4000 (superseding the 3001 default in the 2026-12-04 foundation entry) across `openapi.yaml`, README, AGENTS, and the `env.ts` default. Server tooling: ESLint 10 + typescript-eslint recommended (flat config), Vitest (approved test strategy 2026-12-04), Supertest for HTTP smoke tests — user-directed 2026-12-07. TypeScript runs side-by-side per the official TS 7.0 transition pattern: `typescript` → `npm:@typescript/typescript6` (API for typescript-eslint) and `@typescript/native` → `npm:typescript@7.0.2` (the `tsc` used by build/typecheck); no `--legacy-peer-deps` needed.
- Consequences: `npm run lint`, `npm test`, `npm run typecheck` gate M2; `npm ci` verified clean. Smoke tests cover health, Problem errors, and CORS without a database; MongoDB evidence stays per the Atlas entry above. Revisit when typescript-eslint supports TS ≥ 7.1.

### 2026-12-07 — Development database: MongoDB Atlas M0

- Status: accepted
- Context: a local Homebrew MongoDB install stalled on GitHub connectivity and was cancelled; development needs a transaction-capable replica set.
- Decision: use a MongoDB Atlas M0 cluster as the development database for `server/`. Connection settings (`MONGODB_URI`, `MONGODB_DB_NAME`) live only in git-ignored `server/.env`; secrets are never logged or committed. A local `mongod` remains an optional substitute for offline work.
- Consequences: connect, ping, replica-set topology, and transaction commit/rollback verified against Atlas on 2026-12-07; startup and `GET /api/v1/health` verified on port 4000. Each developer provisions their own `.env`; CI/local testing still per 09-quality.md.

### 2026-12-02 — Modular monolith

- Status: accepted
- Context: the project needs clear module boundaries without distributed-system overhead.
- Decision: use a modular monolith as the stack baseline; detailed module boundaries were approved with the architecture baseline on 2026-12-04.
- Consequences: enforce boundaries once approved; extract services only if scaling requires it.

### 2026-12-02 — Documentation-first workflow

- Status: accepted
- Context: requirements and security constraints must be agreed before code exists.
- Decision: record tasks in the roadmap and decisions here before implementing; update docs with code.
- Consequences: small documentation overhead per task; fewer scope and design surprises.

### 2026-12-02 — Product scope: Bangladesh simulation

- Status: accepted
- Context: market, operator model, and data source must be fixed before requirements work.
- Decision: Bangladesh market; multiple simulated railway operators; realistic synthetic data; English UI.
- Consequences: no live operator integration in the MVP; a synthetic data seeding task joins the roadmap.

### 2026-12-02 — Roles and login

- Status: accepted
- Context: booking must be attributable to a user, with three distinct roles.
- Decision: Guest (browse only), Passenger (login required to book and manage bookings), Admin; authorization enforced server-side.
- Consequences: the auth mechanism was resolved 2026-12-04 (Better Auth with database-backed sessions); Phase 3 is unblocked.

### 2026-12-02 — Seat selection and segment inventory

- Status: accepted
- Context: seat availability must be correct across multi-stop routes and concurrent requests.
- Decision: manual and automatic seat selection; inventory evaluated per route segment (boarding to alighting); reservations are atomic conditional writes.
- Consequences: data model must represent segments; concurrency tests must cover overlapping and non-overlapping segments.

### 2026-12-02 — Mock payments only

- Status: accepted
- Context: the MVP must prove booking integrity without real money or provider integration.
- Decision: simulated payment success, failure, and abandonment paths only; no real provider, webhook, or credential. Supersedes the pending payment-provider decision for the MVP.
- Consequences: confirmation still requires a server-side verified payment result and idempotent processing; real payments are out of scope until separately approved.

### 2026-12-02 — Dashboards and PDF tickets

- Status: accepted
- Context: passengers and staff need self-service views; tickets must be portable.
- Decision: passenger dashboard (bookings, tickets, profile), admin dashboard (catalog, inventory, bookings, audit), and a downloadable PDF ticket for every confirmed booking.
- Consequences: PDF library choice is an implementation decision (see Open below); admin approval limits remain open policy POL-08.

### 2026-12-03 — Support handled by Admin

- Status: accepted
- Context: U-01 asked whether a separate support role exists; approved roles are Guest/Passenger/Admin.
- Decision: Admin performs support duties (find a booking, explain state, apply approved cancellation); no support role.
- Consequences: support requirements sit under Admin (FR-20, FR-33); cancellation was unblocked when POL-01 was approved 2026-12-04.

### 2026-12-03 — Unified search, one journey per booking

- Status: accepted
- Context: U-02 left cross-operator search behavior undefined.
- Decision: search spans all simulated operators in one result set; a booking covers exactly one journey — no connections or cross-operator itineraries.
- Consequences: fixes FR-04; multi-leg itineraries are excluded from the MVP.

### 2026-12-03 — Atomic multi-passenger reservations

- Status: accepted
- Context: U-03 left multi-passenger bookings undecided.
- Decision: a booking may cover multiple passengers; all requested seats are reserved in one all-or-nothing operation.
- Consequences: FR-30 and NFR-15; family/group booking is priority P1; booking limits remain POL-04.

### 2026-12-03 — Load-test targets

- Status: accepted
- Context: U-04 left S9 and NFR-01/NFR-08 without numeric load inputs.
- Decision: proposed load tests use 50 concurrent search users and 100 conflicting reservation requests.
- Consequences: fixes the metrics for NFR-01 and NFR-08; test inputs only, not production SLOs.

### 2026-12-03 — Currency and timezone: BDT, Asia/Dhaka

- Status: accepted
- Context: fares, receipts, schedules, and audit times need a fixed currency and timezone.
- Decision: all money is BDT; all dates and times are Asia/Dhaka.
- Consequences: FR-31 and FR-32; localization beyond English and BDT remains out of scope.

### 2026-12-03 — Scope additions: logout, catalog entities, booking details

- Status: accepted
- Context: requirements review found missing basics.
- Decision: add logout; operator, route, coach, and seat-layout entities; search filters; booking status; payment history.
- Consequences: FR-22–FR-29; 01-brief.md §2 does not list these individually — this entry is authoritative for the additions.

### 2026-12-03 — Trip selection and registration

- Status: accepted
- Context: review found the brief's "select trip" flow step without a requirement and registration without a use case.
- Decision: add a trip-selection requirement (FR-34) and an explicit registration use case under FR-02.
- Consequences: closes G-01; UC-12 documents registration; registration fields follow Better Auth (POL-07 resolved 2026-12-04).

### 2026-12-03 — Cancellation attribution and idempotency

- Status: accepted
- Context: review found passenger cancellation without attribution or duplicate-submit handling.
- Decision: record passenger cancellations with actor and timestamp; duplicate cancellation requests produce no additional effect (FR-35).
- Consequences: UC-08 traces FR-35; behavior and refund tiers follow POL-01 (approved 2026-12-04).

### 2026-12-03 — Single booking owner

- Status: accepted
- Context: multi-passenger bookings left ownership and co-passenger access undefined.
- Decision: each booking has exactly one owning account — the account that created it; listed co-passengers have no independent access to the booking, its tickets, or its payment records.
- Consequences: FR-36; ownership rules in 03-user-flows.md; S5 tests treat co-passenger access as cross-user denial.

### 2026-12-03 — Admin permission boundary

- Status: accepted
- Context: review found Admin passenger-side permissions unspecified (G-03).
- Decision: Admin can view all booking and payment records but cannot create bookings or download passenger ticket PDFs.
- Consequences: FR-37; resolves G-03; permission matrix in 03-user-flows.md updated.

### 2026-12-04 — Architecture baseline

- Status: accepted
- Context: scaffolding (Phase 2) was blocked on module boundaries and deployment approval.
- Decision: adopt the modular monolith with transaction-capable MongoDB (replica set) as the architecture baseline; 05-architecture.md AD-01–AD-12 is the canonical detailed specification; architecture.md keeps the baseline summary.
- Consequences: Phase 2 unblocked; repository layout and API contract remain Open (decisions Open); AD-07 auth was approved separately via POL-07 below.

### 2026-12-04 — Auth: Better Auth with database-backed sessions

- Status: accepted
- Context: POL-07 selected the auth mechanism, session strategy, and password storage; Phase 3 was blocked.
- Decision: use Better Auth with database-backed sessions (server-side session cookie per AD-07); guests remain unauthenticated; password hashing is delegated to Better Auth (memory-hard KDF per AD-07).
- Consequences: POL-07 resolved; Phase 3 unblocked; registration, login, logout, and reset flows follow the library; users/sessions shapes in 06-database.md confirmed.

### 2026-12-04 — Payment retry within hold

- Status: accepted
- Context: BR-18 (failure releases the hold immediately) conflicted with BR-19/BC-08 (retry while the hold is unexpired); G-02 carried the pending decision.
- Decision: retry a failed mock payment while the original hold is unexpired — new attempt, same booking, same expiry, no extension; an explicit failure keeps the hold and pending booking intact; an expired pending booking becomes cancelled and seats release (BR-30).
- Consequences: BR-18 amended, BR-19 and BC-08 approved, G-02 resolved; 06-database.md T6 records the failure only and T4 owns expiry release.

### 2026-12-04 — Released-hold purging deferred

- Status: accepted
- Context: no requirement or rule covers retention of released or expired hold documents.
- Decision: defer purging released holds — keep them as history until a later retention decision; never TTL-purge holds (06-database.md DM-06).
- Consequences: the retention gap stays open but no longer blocks; revisit alongside POL-05/POL-08 retention work.

### 2026-12-04 — Repository layout, package manager, API contract

- Status: accepted
- Context: these were the last decisions Open blocking scaffolding (Phase 2).
- Decision: repository layout `client/` (Next.js), `server/` (Express), `docs/` with npm as the package manager and separate `package.json` files (AD-10, no monorepo tooling); REST/JSON API under the `/api/v1` prefix with `docs/openapi.yaml` adopted as the canonical API contract (verified 2026-12-04); separate client/server TypeScript types aligned to the OpenAPI contract — shared packages and automatic type generation deferred; Zod for runtime validation at the API boundary.
- Consequences: Phase 2 unblocked; the scaffold must match AD-10; contract changes land in openapi.yaml before code; AD-10 status moves to approved; Zod is the approved runtime-validation library (12-roadmap.md §3); no shared type package is created.

### 2026-12-04 — Test strategy, runner, and local MongoDB

- Status: accepted
- Context: the test strategy and local MongoDB setup were Open; release gates in 09-quality.md had no tooling.
- Decision: Vitest as the test runner; integration, concurrency, and idempotency tests run against a real local transaction-capable MongoDB replica set (AD-11, AD-12); levels, scenarios, fixtures, and release gates remain per 09-quality.md.
- Consequences: 09-quality.md tooling rows resolved; CI and provisioning detail is recorded when the scaffold lands.

### 2026-12-04 — PDF library selection criteria

- Status: accepted
- Context: PDF library choice was Open with no candidates.
- Decision: select any server-side PDF library that meets NFR-06 when the ticketing milestone starts, and record the specific choice here; tickets stay HTML-first until then (10-ui-ux.md §12).
- Consequences: M6 no longer blocked on the library itself; the concrete choice is a follow-up entry, not a new debate.

### 2026-12-04 — Open policies POL-01–POL-06 and POL-08 approved

- Status: accepted
- Context: brief §9 P1–P8 each carried exactly one documented recommended default (04-business-rules.md §11); POL-07 was already resolved.
- Decision: approve the recommended defaults as written — POL-01 refund tiers 100% (≥24 h) / 50% (≥3 h) / 0% (<3 h) off the pricing snapshot, cancellation denied after departure (BR-22, BR-23); POL-02 flat per-class fare, no concessions or child/group pricing (BR-08); POL-03 10-minute seat hold (BR-15); POL-04 at most 6 passengers and one active booking per passenger per train-date (BR-05); POL-05 name, age, phone, retained 1 year after the journey (BR-26); POL-06 no cancellation after departure, journey completes, no no-show penalty (BR-16, BR-23, BR-31); POL-08 1-year audit retention, single-tier Admin with no second approver (BR-28). The unnumbered defaults are approved with them: sales window (BR-04), pricing snapshot semantics (BR-07), automatic allocation order (BR-10).
- Consequences: flagged-assumption notes become approved values; cancellation and admin cancellation (FR-17, FR-33, FR-35) and their UI are no longer gated; pending markers across the docs set flip to approved.

## Superseded

### 2026-12-02 — Payment provider (superseded)

- Status: superseded
- Context: the MVP no longer integrates a payment provider; mock payments were approved on 2026-12-02.
- Decision: superseded by "Mock payments only" above; no provider will be selected for the MVP.
- Consequences: Phase 7 becomes mock payment flow, verification, and idempotency tests; real payments require a new, separately approved decision.

## Open

Resolved 2026-12-04 (accepted above): repository layout and package
manager; API contract and shared type strategy; seat-hold duration;
test strategy and local MongoDB setup; PDF library selection criteria;
POL-01–POL-06 and POL-08.

Remaining open:

- Rate-limit thresholds — no NFR value exists (08-security.md §6)
- Product name and brand assets (11-design-system.md §1)
- Concrete PDF library selection — recorded when the ticketing milestone starts (criteria accepted 2026-12-04)
- Booking-reference format — openapi marks the value [OPEN] (openapi.yaml; 06 §1)
- `sessions` vs `auth_sessions` collection naming — 06 §1 vs the Better Auth default; flagged for the scaffold task
