# Security Specification — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Draft — derived design from approved decisions; no implementation |
| Date | 2026-12-04 |
| Derived from | [05-architecture.md](05-architecture.md) (AD-04, AD-06–AD-09, AD-11), [06-database.md](06-database.md) (DM-05, DM-11–DM-16, INV-01–INV-12, T1–T6), [07-booking-engine.md](07-booking-engine.md), [openapi.yaml](openapi.yaml), [decisions.md](decisions.md), [04-business-rules.md](04-business-rules.md), [02-requirements.md](02-requirements.md), [03-user-flows.md](03-user-flows.md) |
| Related | [Security standards](security.md) (non-negotiable summary and review checklist), [architecture.md](architecture.md), [Roadmap](roadmap.md) |

Scope: security design — threat model, controls per surface (authn, authz,
validation, CORS/CSRF, rate limiting, secrets, payment integrity,
concurrency, privacy, audit), and a risk register with verification
criteria. Business rules live in [04-business-rules.md](04-business-rules.md),
flows in [03-user-flows.md](03-user-flows.md), architecture in
[05-architecture.md](05-architecture.md), schemas in
[06-database.md](06-database.md), engine logic in
[07-booking-engine.md](07-booking-engine.md), endpoints in
[openapi.yaml](openapi.yaml); none is restated beyond what the controls
need. [security.md](security.md) keeps the short non-negotiable list, the
workspace guardrails, and the per-task review checklist; **this file is the
canonical security specification**. Excluded: code, numeric tuning values
not fixed by any decision, and real payment security (mock-only MVP).

ID scheme: **SEC** = security control, **RISK** = register entry. Status:
**approved** (recorded `accepted` in [decisions.md](decisions.md)),
**approved derivation** (follows from an approved requirement or decision),
**proposed / pending** (recommended default, not approved — no row remains
so gated: POL-05/POL-08 retention and POL-01 tiers were approved
2026-12-04; auth rate-limit thresholds were approved 2026-12-07; only
non-auth rate-limit thresholds remain open).

## 1. Threat Model

Assets: account credentials and session records, seat-inventory state,
server-computed fares, mock payment outcomes, passenger PII, the audit
trail, and configuration secrets.

Trust boundaries (AD-04, AD-07): the browser is untrusted — it renders,
collects input, and calls the API; only the HTTPS API accepts credentials
or identity claims; the database is reachable only from the API process;
seed data is synthetic. Client-supplied identity, ownership, role, fare,
inventory, or payment values are never authoritative (AD-04, AD-06, AD-09).

Actors: anonymous network attacker; authenticated malicious passenger;
co-passenger (data only, BR-24); misuse by a legitimate Admin (bounded by
audit, BR-27); client-side tampering; accidental secret/PII exposure via
logs, errors, or diffs.

| ID | STRIDE threat (surface) | Primary controls | Verification |
| --- | --- | --- | --- |
| T-S1 | Spoofing — stolen or forged session, credential stuffing at `/auth/*` | SEC-01 session cookie + server-side session record; SEC-02 password hashing; SEC-06 auth rate limits | Auth negative tests; 429 on burst login attempts |
| T-T1 | Tampering — client alters price, status, ownerId, or payment result | SEC-04, SEC-08, SEC-09 (server-computed fares, server-set status, server-owned results) | Tampered payload rejected (400/422); fare equals `fareSnapshot` |
| T-T2 | Tampering — client alters seat inventory by crafted reservation input | SEC-04 validation; SEC-09 atomic conditional write | 100 conflicting requests → zero oversells (S1, NFR-01) |
| T-R1 | Repudiation — disputed cancellation, payment, or admin action | SEC-11 audit events (actor, timestamp, action, target; append-only) | 100% of admin actions and passenger cancellations logged (S8, NFR-07) |
| T-I1 | Information disclosure — PII, tokens, or stack traces in logs/errors | SEC-07, SEC-10 redaction; RFC 9457 problem bodies without internals | Automated log scan: 0 credentials, 0 PII beyond record IDs (NFR-12) |
| T-I2 | Information disclosure — cross-user read of bookings, tickets, payments | SEC-03 role guard + ownership check | 100% cross-user negative tests denied (NFR-04, S5, BC-14, BC-15) |
| T-D1 | Denial of service — search/reservation floods, hold spam | SEC-06 rate limiting; SEC-09 holds expire (lazy, T4) | 429 under abuse; p95 ≤ 1.5 s at 50 search users (NFR-08) |
| T-D2 | Denial of service / integrity — partial multi-seat reservations under races | SEC-09 (T1 all-or-nothing, INV-02) | 0 partial reservations (NFR-15, BC-04) |
| T-E1 | Elevation of privilege — passenger reaches admin routes; Admin books or downloads a PDF | SEC-03 default deny, Admin boundary (FR-37, INV-11) | Unauthorized-access tests all denied (NFR-11) |
| T-E2 | CSRF/CORS abuse — third-party site drives authenticated state changes | SEC-05 (CORS deny-list origin, anti-CSRF token, SameSite=Lax) | Cross-origin mutation rejected; cookie flags asserted |
| T-P1 | Payment fraud — forged or replayed payment result confirms a booking | SEC-08 (server-owned result, verification, idempotency, T3 gate) | 0 confirmed bookings on failure/abandonment (NFR-03, S4); 0 duplicates on replay (NFR-02, S3) |

Out of scope for the MVP (approved exclusions): real payment providers and
webhooks, external operator systems, HA/multi-region, and a second-approver
admin tier (BR-28: single-tier Admin approved 2026-12-04). The
post-departure gate gap is carried as RISK-10.

## 2. Authentication (SEC-01, SEC-02) — approved

| ID | Control | Trace |
| --- | --- | --- |
| SEC-01 | Better Auth with database-backed sessions: the browser holds an httpOnly session cookie (`better-auth.session_token`; `Secure`, `SameSite=Lax`); the server resolves the stored `session` document and the user's role/status on every protected request via `authenticate.ts` (`resolveRequestAuth`); inactive (`status !== 'active'`) accounts are blocked at sign-in (`403 ACCOUNT_DISABLED`) and invalidated on session read (`null` + `401`); sessions expire via a TTL on `expiresAt`. Guests are unauthenticated — no `user` document and no session until registration | POL-07 accepted 2026-12-04; AD-07; DM-14, DM-15; FR-02, FR-22; BR-25; openapi `sessionCookie` |
| SEC-02 | Passwords stored only as hashes in `account.password` (provider `credential`) via the memory-hard KDF delegated to Better Auth (`scrypt` default, AD-07); registration/login/logout/reset flows follow the library; password length per contract (8–128) | AD-07; DM-14; decisions: *Auth: Better Auth*; openapi `/auth/*` |

Identity is verified server-side for every protected request; no
client-supplied identity claim is trusted (AD-07 trust boundary).

## 3. Role and Ownership Enforcement (SEC-03) — approved derivation

Two layers, applied to every operation, default deny (any operation without
an explicit grant is refused):

1. **Role guard** — Guest / Passenger / Admin per the matrix in
   [03-user-flows.md](03-user-flows.md) §3 (AD-08).
2. **Ownership check** — owner-or-Admin on the loaded resource; `ownerId`
   is server-set at creation, never client-supplied (AD-08, DM-09).

Boundaries: a booking has exactly one owning account; co-passengers are
data with no access to the booking, tickets, or payment records (FR-36,
BR-24, INV-07); Admin may view all booking and payment records but cannot
create bookings or download passenger ticket PDFs (FR-37, INV-11); Guests
own nothing persistent (BR-25). Failures map to 401 (no session), 403
(role/ownership denied), or 404 (resource hidden by ownership) per
openapi responses. Implemented via `server/src/middleware/authorize.ts`
(`requireRole`, `requireOwnership`, `assertOwnership`, `checkOwnership`)
layered over `server/src/middleware/authenticate.ts` (`request.auth`).

Guard configuration is operation-specific: `requireRole('passenger')`
or `allowedRoles: ['passenger']` excludes Admin from booking creation and
ticket downloads. Ownership alone does not grant an operation. Admin
inspection explicitly opts into `allowAdmin: true`; missing resource
owners still fail closed. Owner resolvers load stored ownership through
the owning module's public interface, never from body/query/header claims.
No business routes are introduced by the M3 guard implementation.

Verification: 100% of unauthorized-access tests on protected endpoints
denied — NFR-04, NFR-11, S5, BC-14, BC-15.

## 4. Input and Output Validation (SEC-04) — baseline

- Validate every external input at the API boundary: body, query, params,
  and headers. Reject unknown or malformed fields; enforce types, ranges,
  lengths, and enum values (security.md; openapi: email ≤ 254, password
  8–128, pagination `limit` ≤ 100, `Idempotency-Key` 8–128).
- Semantic checks return 422 (e.g. `alight <= board`, origin equals or
  reversed destination — BC-01); shape/type failures return 400; conflicts
  return 409 (openapi).
- Defense in depth: per-collection JSON Schema validators (required
  fields, enums, lengths) beneath the API boundary — API validation remains
  mandatory (06 §1).
- Output: RFC 9457-style problem bodies with a stable `code`, safe
  messages, no stack traces or internals (NFR-05; openapi `Problem`).

## 5. CORS, CSRF, and Transport (SEC-05) — approved

- CORS is deny-by-default: only the configured client origin is allowed;
  no wildcard origin together with credentialed requests (AD-07).
- State-changing requests require an anti-CSRF token in addition to
  `SameSite=Lax` (AD-07).
  Implemented 2026-12-08: every unsafe `/api/v1` request requires
  `X-CSRF-Token`. `GET /api/v1/csrf` returns a no-store random-nonce HMAC
  proof, bound to the resolved active session ID or a signed HttpOnly
  pre-auth context cookie. Proof/context lifetime is at most 15 minutes;
  authenticated proof also expires no later than its session. Constant-time
  signature comparison, domain separation and per-transition bindings
  reject tampering, substitution and old-session replay. Anonymous context
  is cleared on authenticated bootstrap. Production context cookies are
  Secure, host-only (`__Host-railway.csrf_context`), SameSite=Lax, Path=/.
  Bootstrap requires trusted Origin, or same-origin fetch metadata when
  client/API origins coincide. Mutations additionally require trusted
  Origin; existing Better Auth Origin/Fetch Metadata checks remain enabled.
  Frontend helpers bootstrap immediately before each mutation without
  persistent token storage or automatic mutation replay.
- Session cookie flags: `httpOnly`, `Secure`, `SameSite=Lax` (AD-07;
  openapi `Set-Cookie` descriptions).
- Transport is HTTPS (05 §1); credentials and identity claims are accepted
  only at the API.

## 6. Rate Limiting and Abuse Control (SEC-06) — auth approved / non-auth pending

- Auth rate limits (approved 2026-12-07, [decisions.md](decisions.md)):
  registration 5 requests/15min/IP, login 10 requests/15min/IP, general
  auth 100 requests/min/IP, enforced via Better Auth's built-in
  `IP + path` rate limiter (in-memory, single-instance assumption).
- Hybrid account policy approved 2026-12-08 replaces the strict global
  cutoff: normalize email by trim/lowercase; HMAC account and account/client
  keys in Identity-owned `login_throttles`. A signed random 256-bit
  HttpOnly client cookie is issued by CSRF bootstrap, valid 30 days
  (Secure, host-only `__Host-railway.login_client` in production). Client
  IDs from body/headers/IP are ignored; invalid/duplicate/expired signed
  cookies require a fresh bootstrap. Cookie churn cannot erase aggregate
  failure history; it creates a new client subject to aggregate delay.
- Pair policy: five failed credential attempts within a fixed 15-minute
  window start a **fixed 15-minute cooldown**. Return safe 429 and bounded
  Retry-After; rejected attempts cannot extend deadlines. Atomic expiring
  60-second verification leases prevent parallel overshoot and recover
  from interrupted requests. Check expiry on access, independent of TTL.
- Account-wide aggregate uses a separate fixed 15-minute failure window.
  Delay per admitted request: 0ms below 5 failures, 250ms at 5–9, 500ms
  at 10–19, 1000ms at 20–39, capped at 2000ms thereafter. No global denial
  or serialized queue; a fresh legitimate client can still authenticate.
  Delay is bounded per request, not a promise of aggregate throughput
  under unlimited parallelism; native IP limits remain complementary.
- Transactions finalize pair/account failures once per admission. Success
  resets only the successful pair, preserving aggregate/other-client
  failures; completion commits before session insertion/cookie issuance.
  Counter-storage failures return safe 503 before issuing a session.
  Known and unknown accounts follow identical counter/429 behavior, and
  invalid credentials retain generic 401. Never modify user status for
  throttling or create a permanent lockout. See the hybrid decision and
  `login-throttle.itest.ts` for concurrency, expiry and legitimate access.
- Non-auth rate limits: mutating booking/payment endpoints (hold spam,
  duplicate submissions) and search (load target: 50 concurrent users,
  NFR-08) await thresholds under the Phase 8 task "Add rate limiting
  and audit logging" (`todo`; openapi declares `429` `RateLimited`).
- Rate limiting complements, not replaces, idempotency (SEC-08): limits
  bound volume, idempotency keys bound duplicates per DM-13.
- **No NFR fixes non-auth numeric thresholds** — thresholds for
  booking/payment/search endpoints must be chosen and recorded in
  [decisions.md](decisions.md) before they are treated as approved.

## 7. Secrets and Configuration (SEC-07) — approved

- Secrets live in environment variables or an approved secret store; only
  placeholder values in `.env.example`; never committed (AD-11;
  security.md).
- Never log tokens, passwords, card data, or full payment payloads;
  redact authorization headers and cookies (security.md).
- No real payment data or provider credentials exist in the MVP (mock-only
  decision; AD-09).
- Workspace guardrails (OpenCode permission rules, denied paths, disabled
  `grep`) are summarized in [security.md](security.md) — guardrails, not a
  sandbox; agent edits to `opencode.json*` and `.opencode/*` remain denied.
- Verification: secret scan clean, diff review checklist in security.md
  (NFR-11).

## 8. Payment Integrity — Mock (SEC-08) — approved principles

- Results are generated and owned server-side by the Payment module; a
  client-supplied result, status, or amount is never trusted (AD-09).
- Verification before confirmation covers result, amount, currency,
  reference, and status; fares are computed server-side from stored data
  and client amounts are ignored (AD-06, AD-09; architecture.md
  consistency rules).
- Idempotency: one key per booking operation — `scope` + `key` + request
  fingerprint + stored response; same key with a matching fingerprint
  replays without re-executing, same key with a different body is rejected
  (409) and never executed (DM-13, FR-13, NFR-02).
- Confirmation is exactly-once: conditional `pending→confirmed` inside T3
  together with the charge and inventory, guarded by an open attempt and
  an unexpired hold; at most one accepted charge (INV-04, BR-17, BR-30).
  Late or post-cancellation outcomes are recorded (`result`/`lateResult`)
  with no effect (DM-11, BC-06, BC-18).
- No webhooks and no provider credentials in the MVP; webhook signature
  verification becomes mandatory only if a real provider is separately
  approved (AD-09; payment-provider decision superseded).
- Refund is recorded only against a `success` attempt; tiers follow
  POL-01 (approved 2026-12-04; BR-22, BR-32, INV-08).

## 9. Concurrency and Atomicity (SEC-09) — approved derivation

- Seat reservation is one atomic conditional write per `seat_inventory`
  document — purge expired `held` intervals, reject overlap, append — never
  read-then-write; a conflict is a normal outcome (409) and never oversells
  (architecture.md consistency rules; DM-05, INV-01).
- Multi-document steps (T1–T6: hold, bind, confirm, expiry release,
  cancel, attempt close) run in transactions on transaction-capable
  MongoDB; a multi-seat hold is all-or-nothing (AD-11, DM-07, INV-02).
- Competing transitions are conditional; the loser matches zero documents
  and writes nothing — confirm vs expiry, success vs failure close, double
  cancellation (BR-30, 07 §5).
- Releases are idempotent and exactly-once (INV-09); expiry is a lazy check
  of `expiresAt` on access. **Hold expiry is never a TTL index** — TTL
  would delete whole documents and bypass the exactly-once status
  transition (DM-06, INV-12).
- Verification: concurrency tests for overlapping and non-overlapping
  segments, 100 conflicting requests with zero oversells and zero partial
  reservations (S1, NFR-01, NFR-15).

## 10. Data Privacy and Retention (SEC-10) — mixed status

| Item | Control | Status / trace |
| --- | --- | --- |
| Passenger data | Name, age, phone only; no identity documents; fields limited to the approved POL-05 list | approved 2026-12-04 (POL-05, BR-26) |
| Logs | Record IDs and outcomes only; no passwords, tokens, or passenger fields | approved derivation (BR-26, NFR-12; security.md) |
| Audit records | IDs only, no passenger PII | approved derivation (DM-12) |
| Retention | Bookings/payments: 1 year after journey (`purgeAt` TTL); audit: 1 year (`purgeAt` TTL); sessions and idempotency keys: `expiresAt` TTL; released holds kept until a retention rule exists, never TTL-purged | approved 2026-12-04 (POL-05/POL-08); sessions approved (POL-07); hold purge deferred (decisions) |
| Guests | No records exist before registration | approved (BR-25, DM-14) |

Verification: automated log scan finds 0 passwords, credentials, or
personal details beyond record IDs (NFR-12).

## 11. Audit Logging (SEC-11) — approved derivation

- `audit_events` is append-only; only retention purge deletes (INV-10).
- Every Admin action (catalog, inventory, cancellation) and every passenger
  cancellation is logged with actor, timestamp, action, and target record
  (BR-27, FR-21, FR-35). All modules write events; Admin reads them
  (AD-02).
- Shape: `actorId`, `actorRole`, `action`, `targetType`, `targetId`, `at`,
  `recordIds[]` — record IDs only (DM-12).
- Retention default 1 year with single-tier Admin (no second approver) —
  approved 2026-12-04 (POL-08, BR-28).
- Verification: 100% of admin actions logged with actor and timestamp
  (NFR-07, S8); audit view admin-only (03 §3).

## 12. Risk Register

Severity: critical / high / medium / low — as assessed for this MVP.

| ID | Risk | Severity | Mitigation | Verification criteria |
| --- | --- | --- | --- | --- |
| RISK-01 | Oversold or partially reserved seats under concurrency | critical | SEC-09: single conditional write, T1 all-or-nothing, INV-01/INV-02 | 100 conflicting reservation requests: zero oversells, zero partial holds (S1, NFR-15) |
| RISK-02 | Cross-user or co-passenger access to bookings, tickets, payments; Admin downloads a passenger PDF | critical | SEC-03: default deny, role guard + ownership, Admin boundary | 100% of cross-user and admin-PDF negative tests denied 403/404 (NFR-04, BC-14, BC-15) |
| RISK-03 | Forged or replayed payment result confirms an unpaid booking | high | SEC-08: server-owned results, verification of result/amount/currency/reference/status, idempotency keys, T3 gate | 0 confirmations on failure/abandonment paths; 0 duplicate bookings or charges across replay tests (NFR-02, NFR-03, S3, S4) |
| RISK-04 | Session hijacking, CSRF, or permissive CORS on authenticated mutations | high | SEC-01, SEC-05: Better Auth db-backed session, httpOnly/Secure/SameSite=Lax, anti-CSRF token, origin-deny CORS | Cookie flags asserted; cross-origin mutation rejected; auth negative tests denied (NFR-11) |
| RISK-05 | Client tampering with fare, booking status, ownerId, or role | high | SEC-04, SEC-08, SEC-03: server-computed fares, server-set transitions, server-set ownerId | Tampered payloads rejected; stored fare equals `fareSnapshot` (INV-05, INV-06) |
| RISK-06 | Credentials, tokens, or PII leaking via logs, errors, or diffs | high | SEC-07, SEC-10: redaction, safe RFC 9457 errors, record-ID logs | Automated log scan: 0 credentials/PII beyond IDs (NFR-12); secret scan clean (NFR-11) |
| RISK-07 | Brute force or abuse of auth, search, and reservation endpoints | medium | SEC-06 rate limiting (auth limits approved 2026-12-07: 5/15min/IP register, 10/15min/IP login, 100/min/IP general; account-based login protection unsupported natively; non-auth thresholds open §6) + SEC-08 idempotency | Auth burst requests return 429; search p95 ≤ 1.5 s at 50 users (NFR-08); non-auth thresholds recorded in decisions |
| RISK-08 | Audit trail gaps or tampering hides admin/passenger actions | medium | SEC-11 append-only events with actor and target | 100% of admin actions and cancellations logged; no update path exists (INV-10, NFR-07, S8) |
| RISK-09 | Data retained beyond policy; secrets or real payment data in the workspace | medium | SEC-07, SEC-10: TTL retention (POL-05/POL-08 approved 2026-12-04), mock-only, no committed secrets | TTL indexes only on `purgeAt`/`expiresAt`, never on `holds.expiresAt` (INV-12); secret scan clean (NFR-11) |
| RISK-10 | Payment verified after journey departure could still confirm (post-departure gate not yet built) | medium | Flagged known gap in 07 §9; T3 must add the BR-31 departure check (POL-06 approved 2026-12-04) | BC-19 test must reject verification after departure once the gate is implemented |
| RISK-11 | Refund applied wrongly — on unpaid bookings, double refunds, or wrong tiers | medium | SEC-08: refund only on a `success` attempt, one cancellation, tiers per POL-01 (approved 2026-12-04) | Unpaid cancellation records no refund (BR-32); refund once per success attempt (INV-08); BC-17 refund assertions |

## 13. Verification, Self-Check, and Flagged Conflicts

Per-task verification uses the review checklist in
[security.md](security.md); release evidence (NFR-11 security review,
NFR-12 log scan, unauthorized-access suite) is recorded in
[roadmap.md](roadmap.md) under Verification.

Self-check (2026-12-04, once): every control traces to an approved or
explicitly open source; no numeric rate limit was invented as approved
(thresholds remain open) and retention values come from the approved
POL-05/POL-08 decisions; mock-payment wording matches AD-09 (no
provider/webhook controls claimed for the MVP); risk register covers all
eleven requested areas; register severities and verification criteria are
present on every row; no code or implementation included.

Conflicts flagged, not resolved:

- **Anti-CSRF token vs provider checks:** resolved 2026-12-08 by the
  session/pre-auth proof in §5, retaining provider checks. Targeted unit,
  real-MongoDB and browser evidence is recorded in roadmap.md.

- **Session collection name:** resolved 2026-12-07 — Better Auth's native
  `session` collection is authoritative (user-approved native
  account/session schema); [06-database.md](06-database.md) DM-15 and
  [openapi.yaml](openapi.yaml) now both say `session` (the earlier
  `sessions` / `auth_sessions` split is gone; TTL index verified).
- **Rate-limit thresholds:** native auth IP limits remain unchanged.
  The account-control gap is resolved by the approved 2026-12-08 hybrid
  policy, signed client identities and atomic MongoDB counters (§6).
  **Non-auth endpoint thresholds** (search, booking/payment mutations)
  remain open for M8; no auth control is deferred there.
- **Response-body `token` field:** Better Auth returns `token` in
  `/auth/sign-up/email` and `/auth/sign-in/email` JSON bodies; removal
  is unsupported without breaking the provider contract or dropping the
  session cookie (`autoSignIn: false`). Clients must rely solely on the
  `httpOnly` cookie and never persist `token`.
- **Post-departure confirmation gate (POL-06):** POL-06 approved
  2026-12-04; 07 §9 records that T3 checks hold expiry only — verify
  BC-19 enforcement in the next booking-engine review (RISK-10).
- **architecture.md approval table** — reconciled 2026-12-04: baseline,
  auth, and mock-payment rows now show approved.
