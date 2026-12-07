# Roadmap

Status values: `todo`, `in_progress`, `blocked`, `done`. Mark `done` only after
verification, with the evidence noted in the task.

Milestones, dependencies, acceptance gates, and coding standards live in
[12-roadmap.md](12-roadmap.md); phases below carry their milestone ID
(M0–M8), and this file remains the single home for status and evidence.

## Phase 0 — Workspace (M0)

**Status:** done.

- [x] Initialize Git and repository docs.
  - Evidence: initial commit `c8c688a`; repository structure reviewed.
- [x] Add OpenCode permission guardrails.
  - Evidence: `opencode debug config` loaded 171 rules with OpenCode 2.1.4;
    134/134 dummy-path permission cases passed.

## Phase 1 — Requirements and Architecture (M1)

**Status:** in progress — product scope, architecture baseline, auth,
repository layout/package manager, API contract, test strategy, and
POL-01–POL-06/POL-08 approved in [decisions.md](decisions.md)
(2026-12-04); data-model approval and remaining doc tasks open.

> All listed approvals are recorded in [decisions.md](decisions.md)
> (2026-12-04). Scaffolding (Phase 2 / M2) is unblocked but must not start
> until the milestone begins; remaining open: rate-limit thresholds,
> product name, concrete PDF library selection (decisions Open).

- [x] Draft the product brief in [01-brief.md](01-brief.md).
  - Evidence: revised to the approved scope at 150 lines; covers the problem,
    scope, users, objectives, testable criteria S1–S10, Bangladesh platform
    research with sources, feasibility, constraints, assumptions, open policies
    P1–P8, and next steps.
- [x] Record approved product-scope decisions in [decisions.md](decisions.md).
  - Evidence: accepted entries for market and data, roles and login, segment
    inventory, mock payments, and dashboards/PDF tickets; payment-provider
    entry marked superseded.
- [x] Write requirements traced to S1–S10 and P1–P8.
  - Evidence: [02-requirements.md](02-requirements.md) — 21 FRs, 10 measurable
    NFRs traced to S1–S10, 10 user stories, approved exclusions, and unresolved
    items flagged (P1–P8 mapping plus U-01–U-04); no policies invented.
- [x] Define user flows: guest search, passenger booking with manual and
  automatic seat selection, mock payment, PDF ticket, cancellation, admin.
  - Evidence: [03-user-flows.md](03-user-flows.md) — 3 role journeys, 12 use
    cases with preconditions, success and failure flows, role-permission
    matrix, ownership rules, 3 Mermaid diagrams, FR/NFR/US traces, and
    POL-01–POL-08 plus G-flags; review blockers resolved 2026-12-03.
- [x] Define business rules: segment inventory, fare calculation, hold expiry,
  idempotency, authorization matrix, refund tiers.
  - Evidence: [04-business-rules.md](04-business-rules.md) — BR-01–BR-32
    traced to FR/NFR/S/UC/POL/G IDs (half-open segments/eligibility/limits,
    fares and pricing snapshots, allocation, atomic holds, payment attempts
    and race outcomes, state transitions, cancellation idempotency and
    unpaid cancellation, data/ownership/audit), 19 boundary cases
    (BC-01–BC-19), and proposed defaults for POL-01–POL-08 and G-02, all
    marked pending approval with unsupported assumptions flagged; no code.
- [x] Resolve open policies P1–P8 in [01-brief.md](01-brief.md).
  - Evidence: POL-01–POL-06 and POL-08 approved with their recommended
    defaults 2026-12-04 in [decisions.md](decisions.md) ("Open policies
    POL-01–POL-06 and POL-08 approved"); brief §9 markers flipped.
- [ ] Design architecture and approve module boundaries, API contract, and
  data model in [decisions.md](decisions.md).
  - Draft prepared: [05-architecture.md](05-architecture.md) (AD-01–AD-12,
    context/component/sequence diagrams, trade-offs, recommended defaults);
    architecture baseline approved 2026-12-04 (modular monolith,
    transaction-capable MongoDB); AD-02 module alignment and the data-model
    approval remain.
  - Data model drafted: [06-database.md](06-database.md) (DM-01–DM-16,
    ERD, example documents, index/unique-constraint table, transaction
    boundaries T1–T6, integrity invariants INV-01–INV-12, embedding
    trade-offs, unresolved choices); approval still pending.
- [x] Approve the auth mechanism (session vs token, password storage,
  recovery).
  - Evidence: POL-07 resolved 2026-12-04 — Better Auth with
    database-backed sessions ([decisions.md](decisions.md)); Phase 3
    unblocked per [12-roadmap.md](12-roadmap.md) M3.

## Phase 2 — Scaffold (M2)

**Status:** closed 2026-12-07 — gate G-M2 passed; evidence below and in
[12-roadmap.md](12-roadmap.md) §2. Business module placeholders remain empty.

- [x] Backend foundation (2026-12-04, user-authorized AI implementation):
  implement Express startup, validated environment, MongoDB lifecycle,
  strict-origin CORS, Helmet, bounded JSON parsing, safe Problem errors,
  404 handling, and bounded graceful shutdown. Preserve AD-02 modules;
  no auth/business features. Add the health contract before code: no
  health endpoint was previously specified. Use `/api/v1/health` for
  liveness only; MongoDB configuration may be absent outside production,
  and database connectivity must then be reported as unverified.
  Dependencies authorized: mongodb, cors, dotenv, helmet, zod, existing tsx,
  and required types. Verification evidence follows after execution.
  - Evidence (2026-12-04): strict `npm run typecheck` and `npm run build`
    exit 0; repeated on Node 24.14.1 using the explicit Node 24 PATH.
    Existing scripts and AD-02 module structure preserved; added only the
    foundation source and `middleware/not-found.ts`. `.env.example` updated;
    existing `.gitignore` already covers dependencies, dist, logs, and local
    env files while permitting the example. Earlier manual-only constraints
    are superseded by the current user request and accepted foundation entry;
    historical placeholder-only verification above/below remains historical.
  - HTTP/process verification: temporary Node harness
    `/tmp/railway-foundation-check.mjs` passed 40 assertions on Node 24.14.1:
    compiled startup and actual `npm start`; health 200 with exactly
    `{status: "ok"}`; Helmet/no Express header; no-store liveness; exact-origin
    credential-compatible CORS, denied-origin 403, allowed preflight;
    safe Problem 404/500; malformed JSON 400, oversized body 413,
    unsupported charset 415; invalid environment rejection without value
    leaks; production URI/HTTPS requirements; configured unreachable MongoDB
    refuses to listen; SIGINT/SIGTERM clean exit. Test processes stopped.
  - Dependencies: mongodb 7.10.0, cors 2.8.6, dotenv 18.0.10, helmet 8.3.0,
    zod 4.6.7, @types/cors 2.8.19; retained Express/TypeScript/tsx and types.
    Install audits reported 0 vulnerabilities. The elevated install shell
    selected Node 22.14.0 and emitted the existing Node-24 engine warning;
    final runtime verification used Node 24.14.1 as required by package.json.
  - MongoDB URI presence check from `server/` returned false without printing
    configuration values. Successful database connectivity and replica-set
    operation remain **unverified**; the MongoDB setup task is still open.
    Liveness does not claim database readiness. Database logic connects,
    pings, verifies replica-set topology, and closes on failure/shutdown.
  - Backend lint and Vitest are not configured yet; no lint/full-suite claim
    is made. M2 stays in progress. No authentication or business logic,
    client changes, subagents, or permission-config edits. `git diff --check`
    clean; README/AGENTS and the health OpenAPI contract updated.

- [x] Scaffold the Next.js client with TypeScript and Tailwind.
  - Evidence: `client/` via create-next-app — Next 16.5, React 19.3,
    TypeScript strict, App Router, Tailwind CSS v4, ESLint 10, npm,
    `@/*` alias; verified 2026-12-04: `npm run dev` HTTP 200 with
    correct title, `npm run lint` exit 0, `tsc --noEmit` exit 0,
    `npm run build` exit 0 (static routes generated).
- [x] Add ShadCN UI using the project's chosen configuration.
  - Evidence: shadcn init in `client/` (Radix base, Nova preset, lucide,
    CSS variables); theme tokens applied from
    [11-design-system.md](11-design-system.md) §8 (navy/blue/light plus
    custom `--navy`/`--success`/`--warning`) and Inter per §3; core
    components `button`, `badge`, `card`, `input`, `label` in
    `components/ui/`; §10 folder structure created; same verification
    run green.

- [ ] Scaffold the Next.js client with TypeScript and Tailwind.
- [ ] Add ShadCN UI using the project's chosen configuration.
- [x] Scaffold the Express server with TypeScript.
  - Backend tooling subtask (2026-12-04): user authorized npm initialization,
    Express, and development dependencies TypeScript, tsx, @types/node,
    @types/express. Configure strict NodeNext TypeScript (`src` → `dist`),
    explicit ESM package mode, and dev/build/start/typecheck scripts.
    Preserve the existing empty source files and AD-02 module folders.
    Add server-local ignore rules and a secret-free environment example;
    no routes, middleware, authentication, database connection, or business
    logic. Record verification below before completing this scaffold task;
    lint/test tooling and the full G-M2 gate remain separate tasks.
    Verification: Node 24.14.1 / npm 11.11.0; `npm ls --depth=0`
    lists Express 5.3.0, TypeScript 7.0.2, tsx 4.23.15,
    @types/node 24.19.4 (matched to Node 24), @types/express 5.0.6.
    Both install audits reported 0 vulnerabilities. `npm run typecheck`,
    `npm run build`, and `npm start` exit 0; start serves nothing because
    the entry is empty. `npm run dev` starts and watches successfully
    outside the sandbox (tsx IPC was denied inside); stopped after check.
    Confirmed all 16 source placeholders remain zero bytes, dependency
    lists match the lockfile, generated files/dependencies/local env files
    are ignored, and `.env.example` is not ignored. `git diff --check`
    clean. README.md and AGENTS.md now describe actual backend commands.
    No server lint/test runner is configured; no application logic or
    client/permission configuration changes were made.
  - Structure-only subtask (2026-12-04): requested by the user; create
    `server/src/` with empty TypeScript placeholders only. Inspection found
    no existing `server/` directory. Use `config/`, `modules/`,
    `middleware/`, `utils/`, and `types/`; module folders are `identity`,
    `catalog`, `inventory`, `booking`, `payment`, and cross-cutting `audit`
    (05 AD-02). Each module starts with an empty `index.ts` reserved for its
    public interface (AD-03); add internal files manually as needed.
    Booking remains the lifecycle orchestrator; PDF belongs to Booking,
    search uses Catalog/Inventory, and Admin is a role, not another module.
    No application logic, packages, tooling configuration, or client changes.
    The full server scaffold and G-M2 remain incomplete.
    Documentation conflict flagged: README.md and AGENTS.md describe no
    scaffold, while this phase records the existing client scaffold and M2
    in progress; broad status reconciliation is outside this task.
    Structure-only subtask verified complete: 16 zero-byte `.ts` files,
    exact AD-02 module set, and hashes of all pre-existing files unchanged
    since task recording (including client files and security guardrails).
    `git diff --check` clean. No tests, lint, or type checks run: there is
    no server manifest, tooling configuration, or application logic yet.
- [ ] Configure lint, formatting, type checks, and tests for both apps.
  - Status (2026-12-07): lint, type checks, and tests are configured and
    green for both apps — server: ESLint 10 flat config (types-eslint
    via the TS6 side-by-side alias), `tsc --noEmit -p tsconfig.test.json`,
    Vitest + Supertest; client: ESLint 10, `npx tsc --noEmit`, `next
    build`. Formatting tooling is not chosen: no approval on record, so
    the task stays open (flagged, not invented).
- [x] Document verified commands in `README.md` and `AGENTS.md`.
  - Evidence (2026-12-07): README lists server commands (`npm ci`, `dev`,
    `typecheck`, `lint`, `test`, `build`, `start`), client commands
    (`ci`, `dev`, `lint`, `tsc --noEmit`, `build`), env-file setup, and
    the port-4000 health URL; AGENTS backend command line includes
    `npm run lint`/`npm test` and port 4000. Stale "tooling pending"
    and "connectivity unverified" claims replaced with verified status.
- [x] Connect to MongoDB and document local setup.
  - Evidence (2026-12-07): MongoDB Atlas M0 chosen as the development
    database ([decisions.md](decisions.md) 2026-12-07); `server/.env`
    (git-ignored) holds `MONGODB_URI`/`MONGODB_DB_NAME` — values never
    printed. Non-destructive check via native driver: connect, ping,
    replica-set topology (`hello.setName`), transaction commit with
    read-back, and rollback (aborted insert leaves no document); temp
    collection dropped afterwards. Startup: `npm run build` + `npm start`
    verified "MongoDB replica-set connection verified", listening on port
    4000, `GET /api/v1/health` → 200 `{"status":"ok"}`, clean SIGTERM
    shutdown. `npm run typecheck` exit 0. Homebrew local install attempt
    cancelled (network stalls); nothing installed or uninstalled.
- [x] Connect the client to the API foundation (env + fetch client).
  - Evidence (2026-12-07): inspected client config and OpenAPI contract
    (`servers`, `Problem`, `/health`). Added `client/.env.example` with
    `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` plus a
    `!.env.example` gitignore negation (template trackable; `.env.local`
    stays ignored); created
    `client/lib/api-client.ts` — reusable `apiFetch` (sends session
    cookies, JSON `Content-Type` only with a body, maps `Problem` bodies
    to `ApiError`, reports a missing env var by name only) plus
    `getHealth`. Browser verification (Chromium, origin
    `http://localhost:3000`): health fetch → 200 `{"status":"ok"}` with
    `access-control-allow-origin: http://localhost:3000`,
    `allow-credentials: true`, `vary: Origin`; preflight OPTIONS → 204;
    foreign Origin → 403; page console 0 errors; existing UI unchanged.
    Client gates: `npm run lint` exit 0, `npx tsc --noEmit` exit 0,
    `npm run build` exit 0. Servers stopped after verification.
    Manual input: `client/.env.local` must be copied from `.env.example`
    — `*.env.*` edits are permission-denied (guardrail); it stays
    git-ignored by `.env*`. Port conflict resolved 2026-12-07: OpenAPI,
    README, AGENTS, and the `env.ts` default now use 4000 (decisions.md).
- [x] Close M2 — gate G-M2 passed (2026-12-07).
  - Server gates: `npm ci` clean (0 vulnerabilities; official TS
    side-by-side aliases, decisions.md), `npm run lint` exit 0,
    `npm run typecheck` exit 0 (src + tests via `tsconfig.test.json`),
    `npm run build` exit 0 (tests excluded from `dist/`), `npm test`
    7/7 (health `{"status":"ok"}` + no-store/no `X-Powered-By`;
    Problem 404/400 invalid JSON/413 cap; CORS allow + credentials,
    preflight 204, foreign origin 403). Client gates: `npm run lint`,
    `npx tsc --noEmit`, `npm run build` all exit 0.
  - MongoDB evidence reused: Atlas M0 2026-12-07 (connect, ping,
    replica set, commit, rollback) — entry above; no re-run needed.
  - RG-01/AC-27 checks: 0 lint/type errors, 0 cross-module internal
    imports (grep), health discloses no configuration, `.env` and
    `.env.local` git-ignored while `.env.example`s are trackable, no
    secrets in the diff, `git diff --check` clean. Commands documented
    in README/AGENTS. Open: formatter choice (no approval — flagged).

## Phase 3 — Identity (M3)

**Status:** complete — **G-M3 PASS, closed 2026-12-08**. The revised
hybrid policy resolves the strict-cutoff/victim-denial conflict; both
security blockers are implemented and verified. No control was waived.
M2 is closed and POL-07 resolved. Homepage/CSRF work is preserved.
Gate: [12-roadmap.md](12-roadmap.md) §2.

### Final G-M3 closure (2026-12-08)

- [x] Implement approved hybrid account/client throttling. Signed random
  HttpOnly client identity is provisioned by the existing CSRF bootstrap;
  header/body/IP claims cannot select it. Pair admission is atomically
  reserved in MongoDB, capped at five outstanding/failed verifications.
  The fifth failure starts a fixed 15-minute cooldown; rejected requests
  never extend it. Aggregate account failures persist across client-cookie
  churn and add 0/250/500/1000/2000ms delay with no global hard lockout.
  Transactions finalize completion once. Successful pair accounting
  commits before session insertion/cookie issuance; storage failure is
  safe 503. No user status changes, permanent lockouts or dependencies.
- [x] Gate evidence: **28/28 server unit/HTTP tests**, **31/31 real-MongoDB
  integration tests**, **6/6 client helper/policy tests**, **8 browser
  security groups plus exact fixture cleanup PASS**. Server lint,
  typecheck/build and client lint/typecheck pass; reuse the unchanged
  frontend auth implementation's passing production-build evidence from
  CSRF resolution. Tests cover normalized known/unknown accounts, 20
  concurrent requests with exactly five admissions, 40 distributed clients
  with exact aggregate counts, duplicate completion, signed-cookie forgery,
  non-extendable cooldown, access-time expiry independent of TTL, interrupted
  leases, successful-pair reset, fresh legitimate access, unchanged native
  IP limits, and storage failure before/after password verification with
  no new session/cookie. Completion guards added before session creation
  were included in the final browser/integration runs.
- [x] Earlier AC-03/AC-04, IT-01–IT-04, ST-01/ST-10 evidence is retained
  and revalidated by the auth/RBAC regressions. SEC-05/ST-03 and cookie
  flags pass with signed client provisioning. SEC-06/ST-05 now passes the
  revised hybrid policy. Actual booking/ticket/payment endpoint checks
  remain required with their future domain milestones; M3 covers reusable
  policies and auth-only shells, not unimplemented business flows.
- [x] Contract/spec/data-model/decision sync: account/client cookie,
  counters/TTL, bounded delay, safe 429/retry headers and 503 documented;
  OpenAPI YAML and local-reference/header/schema assertions pass.
  Runtime return-header propagation and integration harness timeouts
  were corrected during verification. Integration case timeout is now
  30 seconds for multi-request MongoDB cases; deliberate production delay
  remains capped at two seconds and is tested separately.
- [x] Close G-M3. No remaining M3 blocker. Next milestone **M4**, whose
  existing public-homepage work is preserved. No M4/M5/M8 feature work,
  permission changes, subagents or Git commits were performed here.

### Prior G-M3 review and resolution history (superseded by closure above)

Security resolution authorized 2026-12-07 and in progress: session/pre-auth
CSRF tokens, atomic MongoDB account throttling, frontend integration, and
targeted security/browser verification. The account-wide cutoff's inherent
temporary-denial tradeoff is flagged for clarification before implementation.
See the new security-resolution decision; no closure claim yet.

### Security resolution evidence (2026-12-08)

- [x] Session-bound/pre-auth `X-CSRF-Token` implemented:
  `middleware/csrf.ts` and `csrf-tokens.ts` provide a 15-minute HMAC-SHA256
  proof with random 256-bit nonce, bound to active stored session ID or
  signed HttpOnly pre-auth context; constant-time verification, no-store
  responses, trusted Origin and same-origin bootstrap metadata checks.
  All unsafe `/api/v1` routes are guarded before provider/domain handlers;
  existing Better Auth checks and session cookies remain intact. Production
  context-cookie flags tested, including `__Host-`, Secure and no Domain.
  Missing-session-cookie fast path in Identity avoids DB access for guests
  carrying only the pre-auth context cookie.
- [x] Frontend auth/API fetch helpers obtain proof before each mutation,
  attach the header, and do not persist proof or automatically replay
  mutations. No UI/design/homepage changes by this task.
- [x] Verification: server **25/25 unit/HTTP tests**, **23/23 real-MongoDB
  integration tests** (existing auth/RBAC plus 3 CSRF integration cases),
  client **6/6 helper/policy tests**, and **6 browser security scenario
  groups plus fixture cleanup PASS**. Server/client lint, typecheck and
  production builds pass. Browser checks confirm real registration,
  login/logout/context transitions, missing-header denial, valid header
  success, no web-storage tokens, reload persistence and role denial.
  Fixtures use exact UUID emails and are removed; no uncaught browser
  exceptions. Test is persisted at `client/tests/auth-security.browser.mjs`.
  An isolated API on 4100 and Chrome on 9224 route client API requests
  there through CDP, preserving existing services on 3000/4000; no origin
  or cookie controls are disabled. Build cache retained a sandbox worker
  port error; preserving/refreshing generated cache and elevated retry
  passed. Existing lockfile warning remains.
- [x] OpenAPI YAML parsed; **220 local references** and CSRF header
  declarations for **16 unsafe operations** verified. Specs, decision log
  and commands synced; `GET /csrf` and token/cookie/error semantics recorded.
- [ ] Account throttling: 5 failures/15 minutes, normalized identifiers,
  atomic MongoDB storage and bounded cooldown are approved. A strict
  account-wide cutoff permits attacker-induced temporary victim denial;
  clarification is pending on accepting bounded non-extendable denial
  versus a narrower account/client key. No throttling implementation,
  weaker key or acceptance waiver was silently introduced.
- [x] Close G-M3 — resolved by the revised hybrid policy and final gate
  evidence above. Homepage
  work is preserved; no dependencies, subagents or commits added here.
  Final scoped `git diff --check` passed; concurrent homepage/component/
  design-file edits were detected by fingerprints and preserved. The
  isolated test API/Chrome processes were stopped after verification.

### Historical closure review (2026-12-07; CSRF finding superseded above)

Review scope: existing implementation and recorded evidence only; no
feature implementation, acceptance waiver, or milestone closure authorized
by this review. Account throttling and anti-CSRF-token controls remain
unsatisfied; existing completed implementation subtasks stay completed.

| Criterion/control | Result | Existing implementation and evidence reused |
| --- | --- | --- |
| AC-03, IT-01 | PASS for M3 identity/shell scope | Better Auth register/login/logout; `auth.itest.ts` real-cookie lifecycle; Chrome registration, login, reload, sign-out and revoked-cookie rejection. Booking journey remains a later domain milestone. |
| AC-04, IT-02–IT-04, ST-01 | PASS for reusable M3 policies | `authorize.ts` explicit roles/default deny, stored-owner resolver, explicit Admin inspection; `authorize.test.ts`/`authorize.itest.ts` cover Guest 401, wrong-role 403, cross-user 403/hidden 404, Admin exclusion, forged claims and profile escalation. No claim of unimplemented domain endpoint coverage. |
| ST-10, SEC-01 | PASS | `authenticate.ts` via Identity public API checks stored session expiry/status/role; integration tests cover missing/tampered/Bearer-only/expired/logged-out/disabled sessions. Role promotion/demotion applies to an existing cookie. |
| SEC-02; cookie/session configuration | PASS within recorded scope | scrypt credential hashes; native Mongo collections, TTL evidence, httpOnly/SameSite cookie assertions; production Secure-cookie and HTTPS/secret validation in config. Browser reads cannot access the session cookie; no token persistence. Production deployment itself was not tested. |
| Frontend integration | PASS | M3 frontend evidence: 16 Chrome scenario groups and 3 policy tests; role-specific server/client guards, local return URLs, safe validation/loading/API-error/429 states, responsive form. Temporary skill exception is scoped to auth only. |
| SEC-05, AD-07, ST-03 token requirement | NO-GO | Origin/Fetch Metadata/CORS negatives pass, but successful trusted-Origin mutations in `auth.itest.ts` send no separate anti-CSRF token; neither client nor server issues/verifies it. No approved replacement/waiver. |
| Account-based login throttling (SEC-06) | NO-GO | Only native IP+path limits are configured and tested. Account key/threshold/window/storage remain undecided; no safe account-throttling implementation/evidence or approved deferral. Do not add account-disabling lockout. |
| Standards/module boundaries | PASS for reviewed auth change | Reuse server 17/17 unit/HTTP + 20/20 integration and client lint/typecheck/build evidence; no cross-module internal imports in reviewed auth path. No code changes in this review justify rerunning those suites. |

- [x] Final G-M3 closure review completed: **NO-GO**, not milestone closure.
  - Resolve account-throttling policy/integration and the separate-token
    requirement (or obtain explicit approved specification revisions),
    implement/verify those authorized changes, then repeat the gate review.
    No requirement is waived by documenting a provider limitation.
  - Consistency fixes: OpenAPI now explicitly permits public/null session
    lookup and idempotent no-session logout, requires the session member,
    lists general-auth 429 responses, and clarifies provider error envelopes.
    E2E-10 expects duplicate registration 422, consistent with the contract.
    Security specs/decisions/implementation roadmap retain both blockers.
  - Only necessary checks rerun: system Ruby/Psych parsed OpenAPI;
    Node 24 assertions resolved **203 local references** and checked auth
    security overrides, 429 responses, required session and role enums.
    Review-doc `git diff --check` passed. No browser/database/test-suite
    reruns, dependencies, application changes, subagents, or commits.
  - Homepage and related components/design files fingerprinted before
    review. Concurrent homepage/component edits were detected on final
    comparison and preserved; this review edited none of those files
    and makes no new validation claim about their ongoing changes.
    Next milestone: **M4**. Its guest-facing work depends on closed M2;
    M3-dependent signed-in work, M5 and M8 remain gated by M3 closure.
- [x] Close M3 — both controls resolved; see final gate evidence above.

- [x] Frontend authentication integration (completed 2026-12-07).
  - Plan: Better Auth React client using `NEXT_PUBLIC_API_URL` and
    `/auth`, credentialed cookies only; sign-in/register, sign-out,
    session loading/error handling, and Passenger/Admin route shells.
    Preserve design tokens, existing home, and backend authorization.
    No business features or token persistence. Verify browser flows,
    client lint/typecheck/build before completion.
  - UI exception approved by user 2026-12-07 for this task only: use
    approved UI/UX, design-system, and Stitch references directly without
    unavailable `ui-ux` skill; recorded in decisions.md. Implementation
    resumed; AGENTS.md unchanged.
  - Partial verification (2026-12-07): Better Auth 1.7.29 installed in
    client (0 audit vulnerabilities; existing ESLint peer warnings).
    `lib/auth-client.ts` configures React client, separate typed role/status
    fields, existing API URL + `/auth`, credentialed/no-store requests,
    focus/60-second session refresh. `lib/auth-policy.ts` supplies safe
    error messages and role-scoped local return destinations. No token
    persistence or server changes. Configuration follows the
    [Better Auth client documentation](https://better-auth.com/docs/concepts/client).
    Client `npm run lint`, `npx tsc --noEmit`, `npm run build` exit 0;
    `node --experimental-strip-types --test lib/auth-policy.test.mjs`
    **3/3 PASS** (redirect attacks, role allowlist, safe errors).
    `git diff --check` clean. Existing multiple-lockfile build warning
    remains. At this preparation stage browser flows were unverified;
    completion evidence follows.
  - Completion: `/sign-in` and `/register` use centered ShadCN cards,
    unchanged navy/blue tokens, contract-required name/email/password,
    accessible inline validation with first-error focus, busy/disabled
    states, and safe provider/Problem/rate-limit errors. Role-aware header
    supplies sign-out, with errors/retry and no role switcher.
    `/dashboard` and `/admin` contain auth-only shells: server layouts
    verify cookie sessions via the existing API, withhold wrong-role
    content, and client guards respond to session expiry/errors.
    Auth entry pages redirect to role home or a validated local return URL.
    No booking, railway, or admin business functionality introduced.
  - Final verification: client `npm run lint`, `npx tsc --noEmit`,
    `npm run build` exit 0; policy tests **3/3 PASS**. Build prerenders
    auth pages and streams protected shells dynamically. Turbopack's
    sandbox port-binding failure persisted in generated build cache;
    cache moved to `/tmp/railway-auth-check/build-cache-before-retry`,
    elevated clean-cache build passed. Existing lockfile warning remains.
  - Real isolated headless Chrome + existing local API/MongoDB browser
    verification: **16 scenario groups PASS**, covering Guest redirects,
    mobile 390px layout/no overflow, validation and focus, registration,
    httpOnly/SameSite cookie and no tokens in browser storage, reload
    persistence, signed-in redirects, Passenger/Admin mutual denial,
    logout/stale-cookie rejection, invalid/correct login, unsafe return
    URL rejection, duplicate registration 422, expiry and return URL,
    session-error retry, failed-logout retry, and 429 presentation.
    Network failure and 429 were simulated in Chrome; successful auth,
    duplicate, cookie revocation, role and expiry checks used the real API.
    No uncaught browser exceptions during checks. Temporary scripts and
    mobile/desktop screenshots: `/tmp/railway-auth-check/`.
  - Isolation/cleanup: UUID synthetic account only; promoted only that
    fixture for Admin tests, expired only its sessions, then removed its
    exact user/account/session records. Existing services reused; temporary
    Chrome profile closed. Public `client/.env.local` created from
    `.env.example` (git-ignored, no secrets). Backend, AGENTS.md, tokens,
    and permission controls unchanged. No added dependencies beyond the
    requested Better Auth client, subagents, or commits.
    Auth-scoped `git diff --check` clean; unrelated concurrent
    `client/app/page.tsx` edits include trailing whitespace and are preserved.

- [x] Auth foundation — Better Auth, MongoDB adapter, route mounting (2026-12-07).
  - Evidence: `better-auth@1.7.29` installed (0 vulnerabilities; mongodb
    peer `^6 || ^7` satisfied). `modules/identity/auth.ts` (AD-07, POL-07):
    email/password enabled with contract bounds 8–128, database-backed
    sessions via the native-driver adapter (`mongodbAdapter(getDatabase())`),
    httpOnly + SameSite=Lax defaults with `Secure` cookies in production,
    `trustedOrigins` limited to `CLIENT_ORIGIN` (deny-by-default, mirrors
    CORS). Role escalation blocked three ways: `role`/`status` are
    `input: false` additional fields, a create hook forces
    `passenger`/`active`, and an update hook strips `role`/`status` from
    every payload. Environment: `BETTER_AUTH_SECRET` (blank → ephemeral dev
    secret; production requires ≥32 chars) and `BETTER_AUTH_URL` (single
    origin; HTTPS in production) validated in `env.ts`; `.env.example`
    documents both. Mounted at `/api/v1/auth` before body parsing via the
    identity module's public interface (AD-03 preserved). DM-15 TTL index
    on `session.expiresAt` ensured at startup (warn-only on failure).
  - Verification: `npm run typecheck`/`lint`/`build` exit 0, `npm test`
    7/7 (existing suite unchanged); startup smoke against Atlas: health
    200, `POST /api/v1/auth/sign-in/email` → 400 (route mounted, library
    validation), unknown route still 404, clean SIGTERM. No secrets logged.
  - Flags: **manual input** — `BETTER_AUTH_SECRET` now present in
    `server/.env` (set manually; value never read or printed).
    **Resolved 2026-12-07 (schema/contract sync, below):** collection
    naming, DM-14 password storage, auth leaf paths and response shapes.
    **Open, flagged for approval:** rate-limit thresholds (library
    production-only defaults kept meanwhile).
- [x] Auth environment, native schema, and contract sync (2026-12-07).
  - Verified: basePath `/api/v1/auth` + `baseURL` port 4000 serve the
    provider routes; `trustedOrigins` = `CLIENT_ORIGIN` only (foreign
    Origin → 403, missing Origin on POST → 403); session cookie flags
    `HttpOnly SameSite=Lax Path=/` + expiry (`Secure` only in production,
    where HTTPS is enforced); TTL index `session.expiresAt_1`
    (`expireAfterSeconds: 0`) verified against Atlas and the stray
    `sessions` collection dropped; production env validation rejects a
    blank `BETTER_AUTH_SECRET` alongside HTTPS/URI checks (field names
    only, no values).
  - Native schema approved and synced: `user`, `session`, `account`
    (credential password hash), `verification` — DM-14/DM-15, §2
    collections/ER/indexes/retention, SEC-01/SEC-02, and openapi
    (`session` not `auth_sessions`; cookie `better-auth.session_token`)
    updated; 08 §conflicts session-name item resolved, rate-limit item
    re-flagged.
  - Contract synced to observed behavior: `/auth/sign-up/email` (200 +
    `AuthResult`, `name` required, 400/403/422), `/auth/sign-in/email`
    (200, 400/401/403), `/auth/sign-out` (200 `{success}`),
    `/auth/get-session` (200 `UserSession | null`); `UserSession` =
    `user` + `session` (incl. `expiresAt`); duplicate key `/bookings`
    path merged (pre-existing invalid YAML). `js-yaml` parses clean.
  - Smoke (live Atlas, cleaned up after): register → 200, escalation
    attempt (`role: admin`, `status: disabled`) → stored `passenger`/
    `active`, session read-back 200, sign-out 200 + cookie cleared,
    wrong password/unknown user → 401, weak password → 400, duplicate →
    422, health 200. Gates re-run: server typecheck/lint/build 0, tests
    7/7. No secrets logged or committed; `git diff --check` clean.
  - **Flagged for approval:** rate-limit thresholds (open decision; no
    NFR value on record). Note: sign-up/sign-in responses include the
    session `token` in the body (library default) — browser clients must
    use the httpOnly cookie only.
- [x] Implement passenger registration (2026-12-07).
  - Evidence: reused Better Auth `POST /api/v1/auth/sign-up/email` in
    `server/src/modules/identity/auth.ts`; added `hooks.before`
    (`createAuthMiddleware`) enforcing `openapi.yaml` bounds (`name`
    trimmed 1–128, `email` ≤ 254) alongside Better Auth's email format,
    password bounds (8–128), duplicate-email rejection (422,
    case-insensitive), scrypt hashing in `account.password`, and
    `databaseHooks` + `input: false` locking `role: passenger` and
    `status: active`. Enabled Better Auth `rateLimit` in all
    environments with approved thresholds: 5/15min/IP registration,
    10/15min/IP login, 100/min/IP general auth (`disableOriginCheck: false`).
    Synced [decisions.md](decisions.md), [08-security.md](08-security.md),
    [security.md](security.md), [09-quality.md](09-quality.md),
    [openapi.yaml](openapi.yaml), and [12-roadmap.md](12-roadmap.md).
  - Verification: `server/` `npm run typecheck`, `npm run lint`,
    `npm run build` exit 0; `npm test` 7/7 passed;
    `npm run test:integration` (real Atlas replica-set MongoDB) 11/11
    passed (`server/src/modules/identity/auth.itest.ts`: registration
    cookie/session, name/email/password bounds, case-insensitive
    duplicate email, `role`/`status`/`emailVerified` escalation prevention,
    scrypt hash, CORS/CSRF Origin checks, login/logout session lifecycle,
    and 5/15min, 10/15min, 100/min rate limits). `git diff --check` clean.
  - Flagged unsupported controls: (1) Better Auth built-in `rateLimit`
    keys by `IP + path` only (per-process memory); **account-based login
    protection** (per-account throttling/lockout) is unsupported natively
    without custom auth; (2) response-body `token` removal is unsupported
    without breaking Better Auth's `AuthResult` contract or dropping the
    session cookie (`autoSignIn: false`); clients use `httpOnly` cookies
    (`credentials: "include"`) and never persist tokens client-side.
- [x] Complete login, logout, and session authentication middleware (`authenticate.ts`) (2026-12-07).
  - Evidence: reused Better Auth `POST /api/v1/auth/sign-in/email`,
    `POST /api/v1/auth/sign-out`, `GET /api/v1/auth/get-session`, and
    `auth.api.getSession` via [modules/identity/index.ts](../server/src/modules/identity/index.ts)
    (`resolveRequestAuth`, AD-03). [middleware/authenticate.ts](../server/src/middleware/authenticate.ts)
    augments `Request.auth` (`AuthenticatedRequest`), attaches typed
    `{ user, session }` without exposing `token`, and rejects missing,
    malformed, Bearer-only, expired, logged-out, or inactive sessions
    with RFC 9457 `401 unauthorized` (`application/problem+json`).
    [modules/identity/auth.ts](../server/src/modules/identity/auth.ts)
    blocks `status !== 'active'` users at sign-in after password verification
    (`databaseHooks.session.create.before` → `403 ACCOUNT_DISABLED`, wrong
    password still `401`) and revokes/clears disabled-user sessions on
    `/get-session` (`hooks.after` → `null`). Synced [decisions.md](decisions.md),
    [08-security.md](08-security.md), [09-quality.md](09-quality.md), and
    [openapi.yaml](openapi.yaml).
  - Verification: `server/` `npm run typecheck`, `npm run lint`,
    `npm run build` exit 0; `npm test` 7/7 passed;
    `npm run test:integration` (real Atlas replica-set MongoDB) 15/15
    passed ([auth.itest.ts](../server/src/modules/identity/auth.itest.ts):
    registration, invalid credentials/inputs, logout invalidation, disabled
    user login 403 & session invalidation, `authenticate` cookie-only /
    missing / tampered / Bearer-only / expired / logged-out 401 Problem,
    and 5/15m, 10/15m, 100/m rate limits). `git diff --check` clean.
  - Flagged unresolved decisions: account-based login throttling without
    enabling account-lockout DoS/enumeration (requires custom `(IP, email)`
    or uniform per-account `429` middleware/shared store and an approved
    threshold decision; unsupported natively by Better Auth `1.7.29`
    `IP + path` rate limiter); response-body `token`s remain never
    persisted client-side.
- [x] Add server-side authorization, role checks (Guest/Passenger/Admin), and
  ownership checks (2026-12-07).
  - Implemented typed `requireRole`, `requireOwnership`, `assertOwnership`,
    and `checkOwnership` in `middleware/authorize.ts`, reusing
    `authenticate.ts` and the Identity public interface (AD-03). Guest is
    unauthenticated, never a database role. Empty grants deny all; Admin
    inspection requires explicit override; Passenger-only grants exclude
    Admin from booking/PDF operations. Stored ownership is resolved
    server-side, with 403/hidden 404 and safe resolver errors.
- [x] Add auth tests, including negative cases (authorization/ownership).
  - Verification (2026-12-07): `npm run typecheck`, `npm run lint`,
    `npm run build` exit 0; `npm test` **17/17 PASS**;
    `npm run test:integration` **20/20 PASS** against the real MongoDB
    replica set (15 identity + 5 RBAC cases). Guest 401, forbidden 403,
    authorized roles, cross-user/hidden records, Admin boundaries,
    forged identity/owner/role claims, profile-update escalation rejection,
    and promotion/demotion/invalid role on an existing cookie verified.
    Unit guards additionally cover empty IDs/grants, disabled users,
    missing resources, errors, and role denial before resource lookup.
  - Isolation: test-only Express routes and in-memory resource fixtures;
    UUID account identifiers, exact generated-email cleanup in both
    integration suites, no broad prefix deletion. No business routes,
    collections, dependencies, subagents, or commits introduced.
  - Sandbox attempts could not bind loopback/reach MongoDB; final suites
    passed outside the sandbox with approved execution. Initial profile
    tampering assertion corrected to observed `400 FIELD_NOT_ALLOWED`.
    `git diff --check` clean. Specs synced in 08-security, 09-quality,
    and decisions. Actual business-route authorization coverage remains
    required with each future module; M3 milestone closure is separate.

## Phase 4 — Search and Schedules (M4)

- [x] Replace CMP-27 photo with user-supplied
    `Modern Train Cabin with Scenic Views.png` (2026-12-08). Keep existing
    Next.js optimization, responsive crop and section behavior; update alt
    text to match the supplied cabin.
  - Verification: client lint, TypeScript and `git diff --check` pass.
    Chrome at 360, 768 and 1366px confirms lazy optimized image loading,
    responsive layout and no horizontal overflow; axe AA scan and existing
    homepage interaction checks pass. Source image visually inspected.

**Status:** public homepage presentation complete (2026-12-07); M2 closed.
Full G-M4 remains pending ([12-roadmap.md](12-roadmap.md) §1–§2).

- [x] Modernize SiteFooter (2026-12-08, user request): navy footer with
    planner invitation, responsive brand/navigation/project-info columns,
    subtle borders and icon tiles, photography credits and back-to-top
    anchor. Preserve simulation/non-affiliation notices and public-only
    links; existing tokens, no dependencies or commits.
  - Verification: client lint, TypeScript, `npm run build -- --webpack`
    and `git diff --check` pass; existing workspace-root warning remains.
    Chrome at 360×640, 768×1024 and 1366×768 verifies footer width,
    all public anchor targets, preserved credits/notices, keyboard back-to-top,
    no overflow and zero axe WCAG AA violations. Mobile/desktop screenshots
    inspected. Existing planner, route cards, benefits, HowItWorks, FAQ and
    synthetic role navigation checks pass; no runtime exceptions.
    Only SiteFooter and supporting presentation docs changed.

- [x] Modernize PopularRoutes (2026-12-08, user request): larger heading,
    destination photographs with location chips, origin/destination layout,
    train metadata and clear planner links. Responsive 1/2/3-column grid,
    subtle token-based hover/focus states, reduced-motion overrides and
    optimized local imagery. Preserve six synthetic fixtures, disclosures,
    planner behavior and other sections; no dependencies or commits.
  - Verification: client lint, TypeScript, `npm run build -- --webpack`
    and `git diff --check` pass; existing workspace-root warning remains.
    Chrome at 360×640, 768×1024 and 1366×768 confirms 1/2/3 columns,
    six unique accessible planner links, local optimized lazy images,
    non-live disclosure and reduced-motion transition override. Zero page
    overflow, axe WCAG AA violations or runtime exceptions. Desktop/mobile
    screenshots inspected. Existing planner validation/swap, FAQ keyboard,
    benefits, HowItWorks and synthetic role-navigation checks pass.
    Only PopularRoutes and its supporting presentation docs changed.

- [x] Modernize HomeFaq (2026-12-08, user request): responsive split
    layout, large heading, numbered disclosure cards, accent open/hover
    states and a public planner anchor. Preserve all five existing answers,
    native keyboard disclosures and other homepage sections. Existing tokens
    only; no dependencies or commits.
  - Verification: client lint, TypeScript, `npm run build -- --webpack`
    and `git diff --check` pass; existing workspace-root warning remains.
    Chrome at 360×640, 768×1024 and 1366×768: correct stacked/split layout,
    all five disclosures open with Enter and close with Space, planner
    anchor preserved, no overflow, zero axe WCAG AA violations in collapsed
    and expanded FAQ states. Mobile/desktop screenshots inspected.
    Existing planner, HowItWorks, benefits and synthetic role navigation
    checks pass; no runtime exceptions. Other homepage code unchanged.

- [x] Redesign HomeBenefits (2026-12-08, explicit user request): local
    licensed train-interior photo, desktop split layout, neutral surface,
    four static features in a responsive 2×2 grid, accent Lucide icons and
    reduced-motion-aware hover effects. Clearly label upcoming reservation,
    seat-selection and digital-ticket capabilities; no service guarantees.
    Preserve all other sections; no dependencies or commits.
  - Verification: client `npm run lint`, `npx tsc --noEmit` and
    `npm run build -- --webpack` exit 0 (existing workspace-root warning).
    Local licensed Patrick Shaun photo inspected: JPEG 1400×933, about
    169KiB; attribution/source in image credits. Chrome at 360×640,
    768×1024 and 1366×768 confirms stacked/split layout, 1/2-column feature
    grid, three coming-soon labels, lazy optimized image, no overflow and
    zero axe WCAG AA violations. Mobile/desktop screenshots inspected.
    Existing HowItWorks, planner validation/swap, FAQ keyboard and synthetic
    passenger/admin navigation checks pass; no runtime exceptions.
    `git diff --check` clean. Only HomeBenefits, its photo/credits and
    supporting presentation docs changed for this task.

- [x] Redesign HowItWorks (2026-12-08, explicit user request): full-width
    local railway photograph with navy overlay; four numbered Lucide
    glass cards, desktop dashed connectors, responsive grid and reduced-motion
    hover treatment. Reuse existing tokens and licensed sunset photography;
    keep upcoming-feature disclosure and all other homepage behavior.
  - Verification: client lint and `npx tsc --noEmit` exit 0;
    `npm run build -- --webpack` exit 0. Default Turbopack build fails on
    local-port binding permissions, including an escalated retry; existing
    multiple-lockfile warning remains. Chrome at 360×640, 768×1024 and
    1366×768: full-width background, 1/2/4 columns, optimized lazy local
    image, blur, desktop-only connectors, reduced-motion transition override,
    no horizontal overflow and zero axe WCAG AA violations. Desktop/mobile
    screenshots inspected. Existing planner validation/swap, FAQ keyboard
    and synthetic passenger/admin navigation pass; no runtime exceptions.
    No dependencies or commits added; other homepage components untouched.

- [x] Expand popular routes from three to six synthetic journey examples
    (2026-12-07): add Chattogram–Sylhet, Sylhet–Chattogram and
    Khulna–Rajshahi; reuse the existing licensed destination photographs
    and responsive cards. No live timetable, fare or availability claims.
  - Verification: `client/` lint, typecheck and build exit 0; existing
    workspace-root warning remains. Fixture check confirms six unique
    origin/destination pairs, supported planner stations and existing
    local images. Card keys now include both endpoints. `git diff --check`
    clean. Hero, authentication, dependencies and backend unchanged.

- [x] Replace banner photograph (2026-12-07): user requested a new image;
    use a locally stored, licensed Bangladesh train photograph, update
    credits, and retain existing banner composition and planner behavior.
  - New asset: `bangladesh-train-sunset.jpg`, Farhan Reza's Nilphamari
    train photograph (Unsplash License; source in image credits), landscape
    crop with left-aligned mobile positioning. Visually inspected;
    Sharp confirms JPEG 2400×1400. `client/` lint, typecheck and build
    exit 0; existing workspace-root warning remains. `git diff --check`
    clean. No layout, search, authentication or dependency changes.
  - User's latest selection: `/images/bangladesh-train-2.jpg`. Confirmed
    the supplied local asset exists and updated only the banner source.
    Layout, overlay, text and planner behavior unchanged; sunset candidate
    is no longer used by the homepage. `git diff --check` clean.

- [x] Hero-only banner refinement (2026-12-07, explicit user request):
    reuse the licensed local train photograph as a full-width cover
    background with a navy overlay; headline, description and unchanged
    SearchCard compose above it. Supersedes the previous framed 4:3 hero
    crop; use responsive positioning, `fill` and the explicitly requested
    `priority` prop (deprecated by installed Next.js in favor of `preload`).
    Fixed navigation and other sections stay unchanged.
  - Verification: `client/` `npm run lint`, `npx tsc --noEmit`,
    `npm run build` exit 0; existing workspace-root warning remains.
    Chrome at 360×640, 768×1024 and 1366×768: cover image loaded at
    full banner width, responsive positioning verified, search appears
    exactly once inside the background bounds, 80px navbar clearance,
    zero page overflow and zero axe AA violations. Planner validation,
    station swap, FAQ keyboard and synthetic role navigation passed;
    no browser runtime exceptions. Mobile/desktop screenshots inspected.
    `git diff --check` clean. Only HomeHero, its page composition and this
    hero task/evidence entry changed; existing photo credits apply.

- [x] Refine homepage navigation and photography (2026-12-07): fixed
    responsive header, content/anchor clearance, subtle shadow, local
    reusable photographs, optimized hero/destination images.
  - Verification: `client/` `npm run lint`, `npx tsc --noEmit`,
    `npm run build` exit 0; existing multiple-lockfile root warning remains.
    `git diff --check` clean. Four local photographs inspected; source,
    photographer, license and transformations in
    `client/public/images/CREDITS.txt` (linked from footer).
  - Headless Chrome: 360×640, 768×1024, 1024×768, 1366×768 all passed
    fixed-header/shadow checks, 80px content offset, anchor clearance,
    optimized images decoded, three lazy route images, responsive `sizes`,
    no horizontal overflow and zero axe WCAG AA violations. Mobile menu
    stays within the viewport, including 360×320; Escape returns focus.
    Existing planner validation/swap, FAQ keyboard interaction and
    synthetic guest/passenger/admin navigation passed; no runtime
    exceptions. Mobile and desktop screenshots visually inspected.
    Authentication logic, backend and dependencies unchanged.

- [x] Complete responsive public homepage (user-requested presentation slice):
    auth-aware navbar, hero, validated search form, synthetic popular routes,
    benefits, steps, FAQ and footer. This does not
    complete the API-backed search/results task below.
  - Verification (2026-12-07): `client/` `npm run lint`,
    `npx tsc --noEmit`, `npm run build` exit 0; existing
    `node --experimental-strip-types --test lib/auth-policy.test.mjs`
    3/3 passed. Build retains the existing multiple-lockfile root warning.
  - Headless Chrome checked 360×640, 768×1024 and 1366×768:
    zero page overflow; axe-core WCAG A/AA (2.0/2.1/2.2 tags) zero
    violations; desktop/mobile screenshots visually inspected.
    Checked mobile menu toggle/Escape/focus return, required fields,
    identical stations, past dates, valid planner acknowledgement,
    station swapping and native FAQ Enter interaction. Synthetic
    intercepted passenger/admin sessions showed only their respective
    destination plus sign-out; guest showed sign-in/register. No browser
    runtime exceptions. These fixtures do not verify live auth endpoints.
  - Sources: repository UI/UX skill, UI §2–§4/§7–§10, design-system
    tokens/CMP-04/CMP-25–30, Stitch UI-00/UI-01. No dependencies,
    booking engine, catalog writes, payment data or Git commits added.
    `git diff --check` clean.
- [ ] Seed realistic synthetic data (stations, trains, schedules, fares, seat layouts).
- [ ] Model stations, routes, trains, and schedules.
- [ ] Implement server-side search and schedule retrieval.
- [ ] Build the client search and results views.

## Phase 5 — Seat Inventory (M5)

**Status:** blocked — waits on M4 (M3 closed); gate G-M5
([12-roadmap.md](12-roadmap.md) §1–§2).

- [ ] Model segment-based seat inventory (boarding to alighting).
- [ ] Implement atomic hold, confirm, and release operations.
- [ ] Handle expiry, conflicts, and duplicate requests.
- [ ] Add concurrency tests for overlapping and non-overlapping segments.

## Phase 6 — Bookings and Fares (M6)

**Status:** blocked — waits on M5; gate G-M6
([12-roadmap.md](12-roadmap.md) §1–§2).

- [ ] Implement server-side fare calculation.
- [ ] Implement the booking lifecycle and passenger details.
- [ ] Build the booking and confirmation views.
- [ ] Build the passenger dashboard (bookings, tickets, profile).
- [ ] Generate a downloadable PDF ticket for confirmed bookings.

## Phase 7 — Payments (mock) (M7)

**Status:** blocked — waits on M6; gate G-M7
([12-roadmap.md](12-roadmap.md) §1–§2).

- [ ] Implement the mock payment flow: success, failure, and abandonment.
- [ ] Verify payment results server-side and keep confirmation idempotent.
- [ ] Release expired holds safely.
- [ ] Add failure, retry, and duplicate-request tests.

## Phase 8 — Admin and Hardening (M8)

**Status:** blocked — waits on M6 (M3 closed); gate G-M8
([12-roadmap.md](12-roadmap.md) §1–§2).

- [ ] Build the admin dashboard (catalog, inventory, bookings, audit).
- [ ] Add rate limiting and audit logging.
- [ ] Review authorization coverage and secret handling.
- [ ] Run the full verification suite and document the release steps.

## Verification

- 2026-12-04: Blanket approval sweep ("all approve", POL-01–POL-06/POL-08
  plus repository layout, API contract, test strategy, PDF criteria):
  decisions.md gained the four accepted entries and a rewritten Open list
  (rate-limit thresholds, product name/brand, concrete PDF library, plus
  two newly flagged items — booking-reference format and `sessions` vs
  `auth_sessions` naming). Status markers flipped across 01–12,
  stitch-prompt.md, security.md, README.md, AGENTS.md, architecture.md
  (Approval Status + Open Decisions), and docs/README.md Approval Gate:
  "pending/gated/blocked on POL-*" → approved 2026-12-04 with values
 pointing at 04 §9 / decisions.md; 04 §9 retitled to Approved Defaults;
  07 §9 and 09 §8 converted to remaining-open-only tables; 09 RG-08
  marked satisfied; 12-roadmap M4–M8 "Blocked until" columns updated
  (only PDF library, rate-limit thresholds, FR-19 deferral remain).
  Verified: repo-wide grep shows no leftover "pending POL / gated by POL /
  blocked by POL / pending approval" markers outside deliberate open items
  (rate-limit thresholds, booking-reference format, product name, PDF
  library, FR-19, dark theme, data-model approval); `git diff --check`
  clean; docs-only scope (no scaffolding, no code); permission configs
  untouched.
- 2026-12-04: Stage 17 approvals recorded and both blockers verified
  once — decisions.md entry extended with the approved specifics
  (REST/JSON under `/api/v1`; `openapi.yaml` adopted as canonical;
  separate client/server types aligned to OpenAPI, shared packages and
  automatic generation deferred; Zod for runtime validation; `client/`,
  `server/`, separate npm packages, no monorepo tooling). Statuses
  synced: roadmap Phase 1 (blockquote, POL P1–P8 task checked with
  evidence, POL-01–06/08 approval reflected) and Phase 2 (blocked →
  todo-unblocked, no-scaffold guard), 12-roadmap M1/M2 rows + §3 (Zod,
  Vitest) + §4/§5, AGENTS Current State, 10 §1/§12, 11 preamble/§10/§12,
  docs/README Approval Gate, architecture.md approval table (stale rows
  reconciled), 08 §13 flags updated (sessions naming and POL-06 wording
  re-flagged, not decided). Blocker 1 (repository layout): decision
  present, no stale blocker text in live docs, Phase 2 status correct.
  Blocker 2 (API contract): header canonical, `servers` `/api/v1`, YAML
  parses, 38 operations with 0 duplicate operationIds, 193 `$ref`
  occurrences / 38 unique targets all resolve. Guardrails untouched
  (no opencode/.opencode changes); deferred items preserved (rate-limit
  thresholds, product name, concrete PDF library, FR-19); POL entries
  unaltered; `git diff --check` clean; no scaffolding, no code.
- 2026-12-04: Roadmap/implementation-plan verification (12-roadmap.md ↔
  roadmap.md ↔ AGENTS.md ↔ 09 gates): material gaps fixed only — (1)
  error-handling standard cited NFR-05 (seat-selection correctness, the
  known Stage 10 M1 defect) in AGENTS Implementation and 12 §3; both now
  cite NFR-11, matching openapi `Problem`; (2) Phase 1 "Approve the auth
  mechanism" was still open though POL-07 was accepted 2026-12-04 —
  checked with evidence (M3 unblocked); (3) Phases 2–8 had no status
  lines despite the file's status convention — added `blocked` statuses
  pointing at their 12 §1 dependencies and G-Mx gates (no dependency
  restatement); (4) 12 M1 "Blocked until" read as if POLs blocked M2,
  contradicting AGENTS/roadmap "scaffolding blocked only on repository
  layout and API contract" — clarified POLs keep M1 open but do not block
  M2; (5) M2 gate closure additionally needs the test-strategy decision
  (G-M2 runner per 12 §5) — now stated. Verified consistent: M0–M8 ↔
  Phase 0–8 one-to-one, G-M0–G-M8/G-MVP criteria (39 IDs) all resolve in
  09, policy-gating covered by RG-08/G-MVP, AGENTS refs all exist, no
  duplicated instructions (12 § division of authority), permission
  configs and security guardrails untouched. Self-check once:
  `git diff --check` clean, docs + AGENTS only, no code.
- 2026-12-04: Implementation roadmap created: docs/12-roadmap.md (user
  chose `12-` after `11-design-system.md` already claimed the prefix) —
  §1 milestones M0–M8 mapped one-to-one to roadmap phases 0–8 with a
  dependency graph and the blocking decisions per milestone (repository
  layout + API contract → M2; POL-02/03/04/05 → M5–M7; POL-06 → M7;
  POL-08 + rate limits → M8); §2 acceptance gates G-M0–G-M8 + G-MVP built
  only from existing 09-quality RG/AC/S and NFR IDs (all cited IDs verified
  to exist); §3 coding-standards table (TypeScript, module boundaries,
  naming, validation, error handling, data authority, testing, UI, Git,
  security) with an honest approved/proposed status and a canonical
  source per row — no standard restated; §4 defines the doc division of
  authority. `roadmap.md` aligned: header pointer + (M0)–(M8) phase tags,
  status/evidence remain here. `AGENTS.md` updated: stale pending-approval
  rows replaced with the approved decisions and Open list, and a concise
  `## Implementation` section added (standards/tests/UI/Git/security all
  link to canonical docs) with security guardrails unchanged. Self-check
  once: cross-links resolve, milestone tags match phases, no duplicated
  instructions across AGENTS.md/roadmap/12-roadmap, docs-only diff,
  `git diff --check` clean. Flagged: duplicate `Design system` index lines
  (concurrent edit, one described a nonexistent "per-screen application"
  section) — merged into one accurate entry.
- 2026-12-04: Design-system consistency check (11 ↔ 10 ↔ stitch ↔ skill):
  material gaps fixed only — 11 §1/§2/§5 cited a stale stitch UI-00
  (neutral surfaces, 8 px grid) now synced to the navy/blue, 4 px
  directive; 11 §4 primary was TBD/zinc-900, contradicting stitch UI-00
  (blue accent) — replaced with proposed `blue-700` plus the `navy` band
  token; CMP-02 payment-result variants used `failed`/`abandoned` against
  server enums — corrected to `success`/`failure`/`abandonment` (DM-11,
  openapi) and the two stitch chip mentions synced; 10 §9 and stitch
  UI-00 pointed at 11 §2 instead of §4 for chip values. Verified
  consistent without changes: responsive rules (NFR-13 viewports and
  breakpoints), accessibility (NFR-09, 10 §8, DS-08), skill references
  (CMP ids, 11 §8/§10), component reuse (10 §10 restated in 11 §8).
  Self-check once: 12 sections, CMP-01–24 and DS-01–09 contiguous,
  cross-links resolve, fences balanced, no stale phrases,
  `git diff --check` clean, no code.
- 2026-12-04: Design system specified: docs/11-design-system.md — DS-01–DS-09
  (token conventions, typography scale, semantic color tokens with the
  10 §9 status palette marked proposed, spacing/breakpoint/layout tokens
  reusing 10 §4, interaction-state and accessibility tables derived from
  10 §7–§8) and CMP-01–CMP-24 (components with variants, key states, and
  shadcn/ui mapping per 10 §10), §9 listing the custom railway components
  (seat map, route diagram, segment pill, fare summary, hold countdown,
  mock payment panel, ticket card, stepper, status chips) with their
  server sources, and §10 proposing the component
  folder tree (`ui/`, `railway/`, `layout/`, feature folders, `tokens/`)
  with naming conventions (shadcn lowercase files, PascalCase customs,
  typed variant props, CMP-id registration) — flagged as proposals since
  repository layout is decisions Open. Missing design references flagged
  in §1: no Stitch exports, no brand/product name, no approved hex values,
  no design-token file. `ui-ux` skill updated to reference the spec
  (workflow steps 5 and 9, references list, description). Self-check once:
  DS/CMP IDs unique and contiguous, no value contradicts 10-ui-ux.md,
  unpinned values marked proposed, no code/CSS/deps. Docs + skill files
  only; `git diff --check` clean.
- 2026-12-04: Stitch prompt library created: docs/stitch-prompt.md —
  UI-00 base prompt (shadcn/ui tokens, role-aware shell per 10 §3,
  breakpoints/viewport rules per §4, problem-shape error mapping per §7,
  accessibility per §8) plus 16 reusable page blocks (UI-01–UI-16) grouped
  into the five requested areas: public/auth, search + seat selection,
  passengers/review/mock payment/confirmation (wizard steps 4–9 per 10
  §5), passenger dashboard, and admin console. Visual direction, component
  mapping, and states derived from 10-ui-ux.md (source of truth); admin
  inventory rendered as a placeholder per the FR-19 deferral; mock methods
  match the openapi enum (mock card / bKash / Nagad); status chips match
  server enums; permission table matches 03 §3 including the Admin booking
  and PDF denials; policy-gated elements (POL-01/03/04/05/06/08) shown
  disabled or absent. First draft flagged 10-ui-ux.md as missing and was
  rewritten on reconciliation. Self-check once: blocks map to 10 §2 pages
  and §5 steps, §3/§4/§7/§8/§9/§10 rules reproduced without conflicting
  text, synthetic data only, no code or CSS. Docs-only diff;
  `git diff --check` clean.
- 2026-12-04: Design system created: docs/11-design-system.md — visual
  tokens for the directed style (clean minimal light theme; deep navy
  `#0B1B33`, blue accents `#1D4ED8`/`#2563EB`, white surfaces, subtle
  borders; no gradients or decorative motion): core/status/seat-map color
  tables with WCAG contrast ratios, typography scale with tabular-
  numerals rule, 4 px spacing grid and containers, border-over-shadow
  elevation, 150 ms functional-motion rules, icon/imagery conventions,
  shadcn/ui CSS-variable mapping, per-screen application table, feature
  coverage map, do/don't, and open items (font, theme format, brand —
  scaffold decisions Open). Derived docs synced: 10 §9 now links 11 for
  canonical tokens; stitch-prompt UI-00/§3/UI-06 moved to the navy/blue
  palette and 4 px grid under its own "spec wins" rule. Verified once:
  12 sections numbered, 19 cited IDs resolve, all cross-links (README,
  10, stitch, 11) target existing files, no stale stitch phrases,
  fences balanced, 56 hex tokens well-formed, `git diff --check` clean,
  docs-only, no UI code.
- 2026-12-04: UI/UX specification created: docs/10-ui-ux.md — page
  inventory (11 pages; routes marked proposed), role-aware navigation
  (FR-03/FR-37, 03 §3), responsive rules bound to NFR-13 viewports and
  targets, 9-step booking wizard traced to UC-03–UC-06/D1 with
  idempotent submit and hold countdown (DM-13, FR-09), passenger and
  admin dashboard structures (FR-15–FR-21, FR-29/FR-33, G-03), loading/
  error/empty states mapped to the openapi problem shape, accessibility
  bound to NFR-09/NFR-13, visual direction and shadcn/ui mapping under
  stack constraints (Next.js, Tailwind CSS, shadcn/ui; AD-04), §12
  deferrals (POL-01/03/04/05/06/08, FR-19, BR-04, repo layout, API
  contract, PDF library). Reusable `ui-ux` skill created at
  `.claude/skills/ui-ux/SKILL.md` — `.opencode/*` writes are
  permission-denied per AGENTS.md, and `.claude/skills` is an
  OpenCode-documented project skill source; it links the spec instead of
  duplicating it, and no prior project skills existed (inspected first).
  Verified once (self-check): 12 contiguous sections, all internal §
  references valid, 81 cited IDs resolve across 01–09, skill frontmatter
  and single skill ID present, `git diff --check` clean, docs-only, no
  UI implementation.
- 2026-12-04: Quality specification created: docs/09-quality.md —
  28 measurable acceptance criteria (AC-01–AC-28) each citing FR/NFR/S/BC
  IDs; test scenarios at four levels (UT-01–UT-11, IT-01–IT-15,
  E2E-01–E2E-11, ST-01–ST-10) reusing rule/engine/security IDs instead of
  restating them; CT-01–CT-15 covering segment races, T3-vs-T4 expiry
  races, T3-vs-T6 close races, and idempotency replays from 07 §5–§8;
  performance targets reused from approved decisions only (50 concurrent
  search users, 100 conflicting requests, p95 ≤ 1.5 s, viewports, scan
  counts); synthetic fixture requirements per NFR-10; release gates
  RG-01–RG-08 with a pending-policy hold (RG-08). Test strategy, tooling,
  and all POL-01/03/04/05/06/08 values flagged as gaps in §8, not decided.
  docs/README.md index updated. Self-check once: every AC has requirement
  IDs, no numeric target invented, scenario IDs unique vs existing FR/NFR/
  S/BR/BC/AD/DM/INV/T/SEC/RISK namespaces, no test code or tooling chosen.
  Docs-only diff; `git diff --check` clean.
- 2026-12-04: Security specification created: docs/08-security.md —
  canonical SEC-01–SEC-11 controls derived only from approved sources
  (Better Auth sessions AD-07/POL-07, role+ownership AD-08, mock-payment
  integrity AD-09, atomic inventory DM-05/INV-01, audit DM-12/BR-27, the
  openapi contract), covering the threat model (T-S1–T-P1), authentication,
  role/ownership enforcement, input validation, CORS/CSRF, rate limiting,
  secrets, payment integrity, concurrency, data privacy, audit logging, and
  a risk register (RISK-01–RISK-11) with severity, mitigation, and
  verification criteria. docs/security.md aligned as the non-negotiable
  summary: pointed at 08 as canonical, mock-payment wording fixed (no
  provider/webhook controls claimed for the MVP), and CORS/CSRF, rate
  limiting, session-cookie, hold-purge, audit, and retention items added to
  the checklist. docs/README.md index gained 07-booking-engine and
  08-security entries. Self-check once: every control traced, no thresholds
  or policies invented as approved, no code. Conflicts flagged in 08 §13,
  not resolved: `sessions` (06) vs `auth_sessions` (openapi) naming, missing
  rate-limit thresholds (no NFR), POL-06 departure gate (07 §9), and stale
  pending rows in architecture.md. Docs-only diff; `git diff --check` clean.
- 2026-12-04: Stage 10 M1–M6 addressed in docs/openapi.yaml (docs-only;
  accepted decisions and all IDs preserved): M1 error-problem trace moved
  from NFR-05 (seat-selection correctness) to NFR-11/security.md; M2
  payment state aligned to DM-11 — collection named `payment_attempts`,
  status enum `open|success|failure|abandonment`, confirm outcome
  `success|failure`, `attempt`→`attemptSeq`, so FR-12 abandonment is
  representable and expiry stays hold-level; M3 hold status aligned to
  DM-06 `active|bound|released` with lazy-expiry note, and the confirm
  description no longer claims a `consumed` hold (T3 keeps it `bound`,
  INV-03); M4 added owner/Admin `GET /bookings/{bookingId}/payments`
  (FR-29); M5 added `departFrom`/`departTo` HH:MM Asia/Dhaka filters to
  `/search` (FR-27); M6 deferred with reason — FR-19/UC-09
  inventory-management endpoint is not specified by any approved doc (06
  defines the `seat_inventory` shape and engine transitions T1–T5 only),
  so operations were not invented; recorded as [OPEN] in the admin tag.
  Verified once: no stale `succeeded`/`created`/`consumed`/`NFR-05`
  values remain, new enums/params/operation present, YAML parses, all
  $refs resolve, no duplicate operationIds, every cited ID resolves,
  `git diff --check` clean, docs-only, no code.
- 2026-12-04: Stage 10 architecture-review material blockers resolved
  (docs-only; accepted decisions and all FR/BR/BC/INV/DM/T/POL/AD/G/UC
  IDs preserved): (1) openapi.yaml `GET /bookings/reference/{reference}`
  no longer unauthenticated — operation-level `security: []` removed so it
  inherits the session scheme, with 401/403 added and owner-or-Admin
  enforcement stated (FR-03, FR-20, FR-36, NFR-04; Guests cannot view
  bookings per 03 UC-01); (2) 07 T2 `bind()` now gates the bookings insert
  behind the conditional `active→bound` hold update and aborts on zero
  match, so a pending booking can never exist without a bound hold
  (INV-03; 06 §9 T2 guarantee); (3) 07 T4 `expiryCheck()` now cancels a
  `bound` booking conditionally before releasing the hold and aborts with
  zero writes when the booking is no longer `pending_payment`, so a
  confirmed booking's hold stays `bound` (INV-03, DM-06, 06 §9
  "loser … writes nothing"; BR-19/G-02 trace retained on the cancel
  line). openapi blocker notes for T2/T4 synced to "resolved". Verified
  once: 07 T2/T4 blocks re-read against 06 §9 guarantees; openapi.yaml
  parses, all $refs resolve, no duplicate operationIds, reference lookup
  carries session security with 401/403; no stale `07:106`/`07:148`
  blocker text remains; `git diff --check` clean; docs-only; no code.
- 2026-12-04: REST contract drafted: docs/openapi.yaml (OpenAPI 3.1) —
  35 paths / 37 operations covering auth (Better Auth database-backed
  cookie session, POL-07), catalog (FR-07), unified search (FR-04, FR-27),
  segment availability (FR-05, BR-02), reservations T1 (all-or-nothing),
  bookings T2 (server-set ownerId, fareSnapshot), mock payments T3/T6 with
  retry-while-hold-unexpired (BR-19), tickets/PDF owner-only with Admin
  denied (FR-37), cancellation endpoint present but gated on POL-01,
  admin catalog/inventory CRUD (FR-18), booking/payment lookup (FR-20),
  audit (FR-21); pagination, RFC-style problem errors (NFR-05),
  Idempotency-Key per DM-13, role/ownership enforcement per 03 §3–§4 and
  FR-36. Unresolved items flagged inline as [OPEN]: API-contract decision,
  POL-01–POL-06/POL-08, BR-04 sales window, booking-reference format,
  idempotency lifetime, PDF library, plus the two known 07 blockers
  (07:106 zero-match insert, 07:148 T4 release) noted at the affected
  operations. Verified once: YAML parses, 179 $refs resolve, no duplicate
  operationIds, every operation has summary and responses,
  `git diff --check` clean, docs-only diff, no code.
- 2026-12-04: Approvals synced across docs (decisions.md records all four):
  architecture baseline (modular monolith, transaction-capable MongoDB),
  auth POL-07 (Better Auth, database-backed sessions), payment retry within
  the original hold (BR-19/BC-08/G-02 approved, BR-18 amended — failure
  keeps hold + booking), and released-hold purging deferred. Affected docs:
  04-business-rules (BR-18/19, BC-06/08, POL-07, G-02 rows);
  03-user-flows (UC-05 failure path, G-02 note, POL-07 rows);
  05-architecture (expiry sequence edge now Booking→Inventory with Booking
  cancelling, Catalog/Inventory→Audit context edges added, AD-07/AD-11 and
  §7/§8 statuses); 06-database (T6 records failure only, T4 owns expiry
  release, INV-03 and §5/§6/§9 retry wording, sessions/users statuses,
  retention rows); architecture.md, 01-brief.md status lines. Verified once:
  no conflicting failure-release or pending-POL-07/G-02 text remains outside
  history, diagram defects fixed, traces resolve, `git diff --check` clean,
  docs-only diff, no code.
- 2026-12-04: Stage 07 data-model blockers resolved in
  docs/06-database.md (edit-only; DM/INV/T IDs and existing traces
  preserved): occupancy stays `held` until a server-verified success books
  charge, booking, and inventory atomically in T3 (DM-05, DM-08); one
  accepted charge per booking via partial unique (`bookingId`) where
  `result=success` (INV-04); explicit failure releases immediately in T6
  per approved BR-18 while retry-while-unexpired (BR-19) remains pending
  G-02 — the conflict is flagged in §13, not resolved; confirm/expiry/
  failure race guarded by conditional `pending_payment` transitions with
  zero-match no-ops and late outcomes recorded in `lateResult` with no
  effect (BR-30, BC-06, BC-18); attempt write paths closed exactly once
  (T3/T4/T6); expired `held` intervals purged by the same conditional
  write and never block availability; TTL never used for hold expiry;
  overlapping example intervals fixed (route gains stop 3, booked [2,3)
  adjacent to held [0,2)); invalid `routes` (`routeId`, `stops.seq`)
  multikey replaced with `_id` (schema has no `routeId`); ERD gains the
  routes→fares edge; BR-05 partial index relabeled to its actual
  (`ownerId`, `scheduleId`) scope; `payment_attempts.purgeAt` TTL row
  added; `guest` role removed (Guest is unauthenticated); auth shape kept
  provider-compatible for POL-07; DM-13 completed with scope, request
  fingerprint, and stored-response linkage; stop-level `stopTimes` and
  published-catalog protection added; retention table and INV-12
  reconciled (`purgeAt` vs `expiresAt`; released-hold retention flagged
  unresolved); timezone row synced to the accepted decision. Verified:
  DM-01–16, INV-01–12, T1–T6 contiguous; every FR/NFR/BR/BC/POL/AD/G/
  DM/INV trace resolves; ERD entities all declared; example JSON parses
  with no interval overlap and consistent seat/interval data;
  `git diff --check` clean; docs-only diff; no code.
- 2026-12-03: Data model drafted: docs/06-database.md — DM-01–DM-16
  traced to FR/NFR/BR/AD/BC/POL IDs; Mermaid ERD; six concise example
  documents; required fields, validation, indexes, and unique constraints
  (partial/TTL noted with their pending policies); multi-operator catalog
  with ordered stops and schedule-scoped journey inventory; atomic
  multi-passenger reservation transaction (T1) with half-open segment
  conflict rule; hold expiry (lazy) and confirm-vs-expiry mutual
  exclusion (T3/T4); bookings, fare snapshots, mock attempts, refunds,
  audit records; auth data ownership and retention table; embedding vs
  reference trade-offs; integrity invariants INV-01–INV-12; 14 unresolved
  choices flagged pending (POL-01–POL-08, G-02, decisions Open, one
  untracked retention gap); no queries, migrations, or code.
- 2026-12-03: Stage 06 architecture findings resolved in
  docs/05-architecture.md (edit-only, AD IDs and traces preserved):
  transaction-capable MongoDB required for multi-document atomicity
  (AD-11/AD-12, architecture.md consistency rule); operation-specific
  authz with default deny (AD-08); auth trust boundary, cookie flags,
  CORS, CSRF (AD-07); server-owned payment results, idempotent
  confirm, atomic confirm-vs-expiry race (AD-09, §5); Booking sole
  orchestrator with acyclic deps and read-only search path (AD-03,
  component diagram); hold/pending-booking binding atomic, orphan
  holds released lazily (§5); lifecycle aligned to BR-17/19/22/32;
  expiry default changed to lazy-only, sweeper deferred (§5, §7, §8);
  restart-safe single-host deployment (AD-11); 05 designated canonical
  detailed spec and architecture.md reconciled (module names, mock
  payment note). No schemas, API specs, or code; all unapproved
  choices remain pending.
- 2026-12-03: Architecture design drafted: docs/05-architecture.md —
  AD-01–AD-12 traced to FR/NFR/S/BR IDs, Mermaid context, component, and
  two critical sequence diagrams (booking confirmation, hold-expiry race),
  trade-off table, and pending-decision defaults (POL-07, POL-03, POL-06,
  decisions Open); baseline unchanged in architecture.md (pointer added);
  no scaffolding or schemas.
- 2026-12-03: Business rules revised after review: half-open segment
  intervals and overlap rule (BR-02, BR-13); reservation success separated
  from payment confirmation in concurrency tests (BR-12, BC-03); payment
  attempts, idempotency, and expiry/cancellation/departure race outcomes
  (BR-29–BR-31, BC-18–BC-19); refund boundaries made half-open with
  reference instants (BR-22); unpaid cancellation defined (BR-32); snapshot,
  limits, lifecycle edge, and retention assumptions flagged pending
  (BR-05, BR-07, BR-16, BR-26, BR-28). IDs preserved (BR-01–BR-32,
  BC-01–BC-19); policies still pending; no code.
- 2026-12-03: Business rules created: BR-01–BR-28 across seven sections
  (segments/eligibility/limits, fare calculation and pricing snapshots,
  seat allocation, atomic multi-passenger holds, payment state transitions,
  cancellation/refunds/idempotency, data/ownership/audit), BC-01–BC-17
  boundary cases, proposed defaults for POL-01–POL-08, G-02, and two
  untracked gaps — all pending approval; approved decisions and policy IDs
  preserved; existing IDs re-traced after revision; no code.
- 2026-12-03: User-flows review blockers resolved: FR-34–FR-37 added (trip
  selection, cancellation attribution/idempotency, single booking owner,
  Admin permission boundary); UC-08 traces fixed; UC-12 registration added;
  brief §3 aligned to Admin-only support; four decisions recorded; docs
  indexed; no code.
- 2026-12-03: Requirements revised: U-01–U-04 resolved via decisions (Admin
  support, unified search with one journey per booking, atomic
  multi-passenger, load tests of 50 search users and 100 conflicting
  requests); BDT and Asia/Dhaka added; IDs preserved (FR-01–FR-33,
  NFR-01–NFR-15, US-01–US-13); policies re-keyed POL-01–POL-08; new
  security, privacy, responsiveness, maintainability NFRs; no code.
- 2026-12-03: Requirements doc created: IDs FR-01–FR-21, NFR-01–NFR-10,
  US-01–US-10, U-01–U-04; every NFR traces to S1–S10; unresolved items only
  flagged, no policies invented; no implementation code.
- 2026-12-03: Brief revised to approved scope: 150 lines, all 11 required
  sections present, no trailing whitespace or tabs; `git diff --check` clean;
  diff limited to documentation, no application code.
- 2026-12-03: Bangladesh platform research verified against official and
  reputable sources (eticket.railway.gov.bd, railway.gov.bd, TBS, The Daily
  Star), accessed 2026-12-02; single-operator and payment-provider
  assumptions removed from brief, architecture, README, and this roadmap.
- 2026-12-02: `opencode debug config` loaded 171 permission rules with OpenCode 2.1.4.
- 2026-12-02: Permission matcher passed 134/134 cases using dummy paths for
  secrets, config protection, grep, shell allow/deny, and external directories.
- 2026-12-02: Final `opencode.jsonc` is byte-identical to the tested candidate
  (13,376 bytes).
- 2026-12-02: `git check-ignore` confirmed `.envrc`, `id_rsa`, `.yarnrc.yml`,
  `.jks`, nested `.npmrc`/`secrets`, `.ssh`, `.aws`, `.config/*`, and OpenCode
  data directories; `.env.example` remains unignored.
