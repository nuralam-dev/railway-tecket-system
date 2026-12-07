# Decisions

### 2026-12-08 — Hybrid login throttling (revised policy approved)

- Supersedes the strict account-wide cutoff and resolves the pending
  victim-lockout choice. Keep native IP limits and all CSRF controls.
- Normalize identifiers by trim/lowercase, matching credential lookup;
  HMAC account and account/client keys in MongoDB (no plaintext emails).
  A server-issued random 256-bit, signed HttpOnly client cookie supplies
  the client identity; body/header IDs and IP addresses never select it.
  Secure host-only cookies are used in production. Cookie deletion can
  create a new client, but cannot reset account-wide failure history.
- Pair failure window: 15 minutes; the fifth failed credential attempt
  starts a fixed 15-minute cooldown. Rejected requests never extend it.
  Atomic expiring admission leases prevent concurrent requests from
  exceeding the five-failure budget. Success clears only that pair's
  failure history, not the account aggregate or other clients.
- Aggregate failures use a separate fixed 15-minute window. Per-admitted
  attempt delay: 0ms below 5 failures, 250ms at 5–9, 500ms at 10–19,
  1000ms at 20–39, capped at 2000ms thereafter. Apply the same delay to
  known/unknown accounts; no global account denial or serialized queue.
  A fresh legitimate client remains able to authenticate under attack.
- Mongo transactions finalize pair/account counters together and once
  per admission. Expiring leases recover from interrupted requests;
  expiry is checked on access, with TTL only for storage cleanup. Never
  change user status or impose permanent lockout. Database failures fail
  closed with safe errors. Invalid and nonexistent credentials share
  counter behavior and safe responses. No extra dependencies.
- Verification 2026-12-08: 28 unit/HTTP, 31 real-MongoDB integration,
  6 client helper/policy tests and 8 browser security groups pass. Counter
  completion commits before session insertion; outages at admission and
  completion emit no session/cookie. G-M3 passed and closed; evidence in
  roadmap.md. Homepage and CSRF work are preserved; no security waiver.

### 2026-12-07 — G-M3 security blocker resolution (in progress)

Historical stage; superseded by the approved hybrid policy and G-M3
closure on 2026-12-08. CSRF was implemented without changing its policy.

- User approved: account-based throttling after 5 failures per 15 minutes,
  normalized identifiers, atomic MongoDB counters, bounded progressive
  cooldown, no permanent lockout; retain the existing IP limits. A strict
  global account cutoff inherently permits temporary victim denial, so
  clarification of that tradeoff was requested before throttle changes.
- User approved: cryptographically secure session-bound `X-CSRF-Token`,
  including pre-auth protection, without weakening Better Auth cookies or
  Origin/Fetch Metadata checks.
- CSRF integration: safe `GET /api/v1/csrf` issues a 15-minute random-nonce
  HMAC token bound to the server-resolved session ID, or to a signed,
  random HttpOnly pre-auth context cookie (15-minute lifetime). Production
  cookies use Secure/host-only naming. HMAC uses domain separation and
  constant-time verification. Anonymous context is cleared on an
  authenticated token fetch; login/logout change the accepted binding.
- Token issuance requires the trusted client Origin, or same-origin fetch
  metadata for a same-origin deployment. Responses are no-store; tokens
  are returned only in JSON and held transiently in memory. Every unsafe
  `/api/v1` request must supply a valid header and retain Origin checks.
  No mutation is automatically replayed after a failure. Frontend request
  helpers obtain a fresh token before each mutation; no token persistence.
- M3 stays open until targeted security and browser tests pass. Homepage
  files are fingerprinted and will not be edited by this task.
- 2026-12-08 verification: CSRF is implemented and its unit, real-MongoDB
  and browser checks pass (roadmap evidence). The earlier exclusion of
  custom account throttling is superseded by the user's new authorization;
  at that stage the strict-cutoff/victim-denial conflict still awaited
  clarification; the later hybrid approval resolves it.

### 2026-12-07 — Fixed public navigation and local photography

- Status: accepted — explicit homepage refinement request.
- Keep the shared role-aware header fixed above content, with a reserved
  header-height offset, subtle token-colored shadow, bounded mobile menu
  scrolling and anchor/focus clearance. Authentication behavior stays intact.
- Extend the flat elevation rule only for this requested header shadow.
  Replace homepage placeholder art with real Bangladesh train/destination
  photographs, stored in `client/public/images/`, with source/license credits.
  Use Next.js Image, responsive sizes, hero preload and lazy route images;
  photographs illustrate destinations, never live services or availability.

### 2026-12-07 — G-M3 closure review: NO-GO

Historical outcome, superseded by the verified 2026-12-08 closure above.

- Status: review finding; no security exception or new policy approved.
- Reuse the M3 server 17/17 unit/HTTP + 20/20 integration and client
  3/3 policy + 16 browser scenario-group evidence in roadmap.md.
  Auth, session invalidation, role/ownership guards, and frontend auth
  pass within the implemented foundation/fixture scope. Domain endpoints
  still require their own checks when introduced in later milestones.
- Account-based login throttling remains unimplemented. Existing limits
  key by IP + path; they do not satisfy account-based protection. Key,
  threshold, window and storage choices need approval before implementation;
  no account-disabling lockout or implicit deferral is accepted here.
- Newly explicit spec conflict: AD-07, SEC-05, security.md and ST-03
  require a separate anti-CSRF token in addition to SameSite. The current
  provider configuration checks Origin/Fetch Metadata, and successful
  auth tests send no separate token. These checks do not establish that
  token requirement. It remains mandatory unless explicitly revised by
  the user; no protection is disabled or silently redefined by this review.
- OpenAPI documentation corrections only: public/null session lookup,
  required session member, general-auth 429 responses and the existing
  provider error-envelope exception. E2E-10 duplicate-email expectation
  reconciled to the approved 422 contract. See roadmap.md for the matrix.
- Outcome: M3 remains open. Next milestone is M4 (search/schedules;
  guest-facing work depends on M2, signed-in shell depends on M3).

### 2026-12-07 — Public homepage presentation

- Status: accepted — explicit user request for the complete responsive homepage.
- Apply the repository UI/UX skill at `.claude/skills/ui-ux/SKILL.md`,
  existing tokens and primitives. No skill exception is needed; the skill
  was located after checking the available-skills catalog.
- The requested hero, benefits, steps, FAQ and footer supersede Stitch
  UI-01's “no marketing hero” direction for this page. No Stitch exports
  exist; use UI-00/UI-01 and the design specifications as references.
- Deliver one M4 presentation task only; preserve existing authentication.
  Use clearly labelled synthetic route examples without availability or
  fare claims. Search validates station choices and Asia/Dhaka dates,
  then explains that live search is not connected. No result route,
  booking engine, catalog seed, dependency or brand decision is included.

### 2026-12-07 — Frontend authentication integration

- Status: approved by user (2026-12-07).
- Temporary exception: user explicitly approved proceeding without the
  unavailable `ui-ux` skill for this frontend authentication task only.
  `10-ui-ux.md`, `11-design-system.md`, and Stitch UI-00/UI-02/UI-03 are
  the design sources. AGENTS.md and security controls remain unchanged.
- Use the Better Auth React client (same version as the server) with the
  existing `NEXT_PUBLIC_API_URL` plus `/auth`, credentialed cookies and
  no stored bearer tokens. Client types remain separate from server modules.
- Follow `/sign-in`, `/register`, `/dashboard`, `/admin` from UI §2.
  Route shells contain no business functionality. UI role checks complement
  the existing backend authorization. Return destinations must be local
  and limited to the authenticated role's route namespace.
- Contract reconciliation: Stitch UI-02 omits registration name and mentions
  duplicate-email 409; OpenAPI requires name and returns 422, so the form
  follows OpenAPI. Password recovery is not exposed as a dead link because
  it has no configured delivery/approved implemented flow in this task.
- Protected route layouts verify cookies with the existing API server-side;
  client session guards additionally handle expiry, sign-out, role changes,
  and errors. No browser-only claim substitutes for API authorization.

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

### 2026-12-07 — M3 server-side RBAC and ownership guards (`authorize.ts`)

- Status: accepted (user-approved 2026-12-07)
- Context: M3 requires reusable server-side role and ownership guards aligned with `03-user-flows.md` §3–§4, `08-security.md` SEC-03, FR-03, FR-36, FR-37, and AD-08 without implementing booking or railway domain features yet.
- Decision:
  - Implement `requireRole`, `requireOwnership`, `assertOwnership`, and `checkOwnership` in `server/src/middleware/authorize.ts`, reusing `authenticate.ts` (`request.auth` resolved from Better Auth database-backed cookies via `modules/identity/index.ts`, AD-03).
  - Roles are strictly `'passenger' | 'admin'` (`UserRole`); Guest is unauthenticated (missing/invalid/inactive session → `401 unauthorized`), never a database role.
  - Deny by default: empty `requireRole()` refuses all authenticated callers (`403 forbidden`), and `requireRole` / `requireOwnership` automatically invoke `authenticate` if `request.auth` is unset.
  - `requireOwnership(resolveOwnerId, policy)` resolves `ownerId` server-side (preventing IDOR; never trusting client-supplied `ownerId`), returns `404 not_found` when the resource is absent, supports `allowAdmin: false` (owner-only, e.g., FR-37 ticket PDF denial for Admin) vs `allowAdmin: true` (owner-or-Admin, e.g., FR-15/FR-20/FR-29), and supports `failureMode: 'forbidden' | 'not_found'` (`403` vs `404` resource hiding per SEC-03).
- Consequences: `authorize.ts` provides composable guards ready for M4–M8 routes; M3 RBAC tests exercise isolated fixtures without introducing business collections or routes.
  - Admin-excluded operations also require the Passenger role; ownership
    alone is not an operation grant. Empty owner IDs fail closed even
    with an Admin override. Fixture accounts use UUID run identifiers;
    cleanup targets exact generated emails, never shared prefix matches.

### 2026-12-07 — M3 login, logout, session middleware, and account-throttling assessment

- Status: accepted (user-approved 2026-12-07)
- Context: M3 requires login, logout, reusable typed `authenticate` middleware, inactive-user rejection, cookie-only sessions, and assessing account-based login throttling without enabling account-lockout abuse.
- Decision:
  - Reuse Better Auth `/auth/sign-in/email`, `/auth/sign-out`, `/auth/get-session`, and `auth.api.getSession` via the identity module boundary (`resolveRequestAuth` in `modules/identity/index.ts`, AD-03). `authenticate.ts` validates the `httpOnly` cookie server-side, attaches typed `request.auth` (`user` + `session` without `token`), and rejects missing, invalid, expired, logged-out, or inactive sessions with `401 unauthorized` (`application/problem+json`).
  - Enforce `user.status === 'active'` on login via `databaseHooks.session.create.before` (`403 ACCOUNT_DISABLED` after password verification, so wrong passwords still return `401 INVALID_EMAIL_OR_PASSWORD` with no account disclosure) and on `/get-session` via `hooks.after` (deletes session, clears cookie, returns `null`).
  - Retain cookie-only session transport (`better-auth.session_token`); Bearer/body tokens are not accepted, and response-body `token`s remain flagged and never persisted client-side.
- Assessment & flagged unresolved decisions (account-based login throttling):
  - Naive per-account lockout (disabling `user.status` or blocking all IPs after N failures) creates an unauthenticated account-lockout DoS vector and risks user enumeration. Safe account-based throttling requires per-`(IP, normalizedEmail)` or uniform short-window per-account `429` throttling that never disables accounts or reveals email existence.
  - Better Auth `1.7.29` natively keys `rateLimit` strictly on `(IP, path)` (`10/15min/IP` on `/sign-in/email`) with no custom key hook or per-account throttling plugin. Adding custom throttling middleware/shared store and selecting per-account thresholds remain **unresolved decisions** (flagged).

### 2026-12-07 — Auth rate limits and M3 passenger registration

- Status: accepted (user-approved 2026-12-07)
- Context: auth rate-limit thresholds were open (08-security.md §6); M3 passenger registration requires enforcing approved auth limits, matching `openapi.yaml` input bounds, using cookie-based sessions, and assessing response-body `token` removal.
- Decision:
  - Configure Better Auth's built-in `rateLimit` (`enabled: true` in all environments, in-memory storage): general auth 100 requests/min/IP (`window: 60, max: 100`), `/sign-up/email` 5 requests/15min/IP (`window: 900, max: 5`), `/sign-in/email` 10 requests/15min/IP (`window: 900, max: 10`).
  - Enforce `name` (trimmed 1–128 chars) and `email` (≤ 254 chars) via Better Auth `hooks.before` (`createAuthMiddleware`) alongside built-in email format, password length (8–128), duplicate-email rejection (422), scrypt hashing, and `databaseHooks` forcing `role: "passenger"` / `status: "active"`.
  - Keep Better Auth's response-body `token` intact; clients rely solely on the `httpOnly` cookie (`better-auth.session_token`) and never persist tokens client-side.
- Consequences and flagged unsupported controls:
  - **Account-based login protection unsupported:** Better Auth's built-in rate limiter keys strictly on `IP + path` (`createRateLimitKey(ip, path)`); per-account/email throttling or account lockout is not supported without custom auth logic (excluded). Default memory storage is per-process (single-instance assumption).
  - **Response-body `token` removal unsupported without breaking provider contract:** `emailAndPassword.autoSignIn: false` nulls `token` but skips session creation and omits the required `Set-Cookie`; mutating responses in `hooks.after` breaks Better Auth's `AuthResult` contract (`token` required on sign-in metadata/SDK).
  - Non-auth rate-limit thresholds (booking/payment mutations, search) remain open for M8.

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

- Non-auth rate-limit thresholds (booking/payment mutations, search) — auth limits approved 2026-12-07 above; non-auth thresholds have no NFR value (08-security.md §6)
- Product name and brand assets (11-design-system.md §1)
- Concrete PDF library selection — recorded when the ticketing milestone starts (criteria accepted 2026-12-04)
- Booking-reference format — openapi marks the value [OPEN] (openapi.yaml; 06 §1)
