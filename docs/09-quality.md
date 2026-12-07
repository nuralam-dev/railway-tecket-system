# Quality and Test Specification — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Draft — derived design from approved decisions; no test implementation |
| Date | 2026-12-04 |
| Derived from | [01-brief.md](01-brief.md) (S1–S10, §7), [02-requirements.md](02-requirements.md) (FR-01–FR-37, NFR-01–NFR-15), [04-business-rules.md](04-business-rules.md) (BR, BC), [07-booking-engine.md](07-booking-engine.md) (T1–T6, §5 races, §8 edges), [openapi.yaml](openapi.yaml), [08-security.md](08-security.md) (SEC controls, risk register), [decisions.md](decisions.md) |
| Related | [03-user-flows.md](03-user-flows.md) (JG/UC, matrix), [05-architecture.md](05-architecture.md), [06-database.md](06-database.md), [Security standards](security.md), [Roadmap](roadmap.md) |

Scope: quality design — measurable acceptance criteria with requirement
IDs, test levels and scenarios (unit, integration, E2E, security),
concurrency/payment-expiry/idempotency tests, performance targets,
synthetic fixtures, and release gates. Requirement, rule, engine, and
security text is reused by ID, never restated; endpoint behavior follows
[openapi.yaml](openapi.yaml); races and edge cases follow
[07-booking-engine.md](07-booking-engine.md) §5 and §8. Excluded: test code,
fixture-as-code, and framework choice beyond the approved runner (Vitest,
2026-12-04); policy values are no longer pending — POL-01–POL-06 and
POL-08 were approved 2026-12-04. No full audit is claimed —
this document defines what to verify, not the results.

ID scheme: **AC** = acceptance criterion, **UT** = unit test scenario,
**IT** = integration test scenario (API + database), **E2E** = end-to-end
scenario, **ST** = security test scenario, **CT** = concurrency/race/
idempotency test scenario, **RG** = release gate. Status: **approved**
(reuse of an accepted target or decision), **approved derivation** (follows
from an approved requirement), **pending** (gated on an open policy — no
row remains so gated: POL-01–POL-06 and POL-08 were approved 2026-12-04 and auth
rate-limit thresholds were approved 2026-12-07; only non-auth
rate-limit thresholds and the booking-reference format are still open).

## 1. Test Levels

| Level | Scope | Runs against | Trace |
| --- | --- | --- | --- |
| Unit (UT) | Pure logic: overlap predicate, fare math, allocation order, validators, transition guards, fingerprints | No database | NFR-14; 07 §2–§3 |
| Integration (IT) | API boundary → modules → MongoDB; transactions T1–T6; session and role checks | Real transaction-capable MongoDB (replica set) — approved 2026-12-04 (test strategy: Vitest) | AD-11, AD-12; 05 §7 |
| End-to-end (E2E) | Role journeys JG-1–JG-3 and use cases UC-01–UC-12 through the client UI | Client + API + database | 03-user-flows; NFR-09, NFR-13 |
| Security (ST) | Negative authorization, tamper, CSRF/CORS, rate limit, secrets, log/privacy scans | API + repository | 08-security.md; NFR-11, NFR-12 |

Unit and integration tests may be written per module (AD-02); the
boundary check for NFR-14 runs with the suite. Runner (Vitest) and local
replica-set MongoDB provisioning are approved 2026-12-04; CI provisioning
detail lands with the scaffold.

## 2. Acceptance Criteria

Every criterion is measurable and cites the requirement IDs it accepts.
P0 = MVP acceptance; P1 = sequenced after core flow (02 §1).

| ID | Criterion (measurable) | Requirement IDs | Source |
| --- | --- | --- | --- |
| AC-01 | Guest searches and views schedules/fares with no account; non-operating or unpublished dates return empty results, not an error | FR-01, FR-04, FR-34 | Brief §2 flow; BC-13 |
| AC-02 | One result set spans all simulated operators; filters by seat class, operator, and departure window narrow results correctly | FR-04, FR-05, FR-27 | Decisions: Unified search |
| AC-03 | Booking and dashboards require Passenger login; registration, login, logout work and access ends after logout | FR-02, FR-03, FR-22 | UC-02, UC-12 |
| AC-04 | 100% of cross-user negative tests on protected endpoints are denied (403/404); co-passengers have no access; Admin views all records but cannot book or download a passenger PDF | FR-03, FR-36, FR-37 | NFR-04, S5, BC-14, BC-15 |
| AC-05 | Manual seat choice is honored; automatic choice is always a valid free seat; both leave identical inventory state; none free → no hold | FR-06, FR-07 | NFR-05, S6, BC-05 |
| AC-06 | Overlapping segment occupancy is rejected; touching (half-open) and non-overlapping intervals both sell | FR-08 | S2, BR-13, BC-02 |
| AC-07 | Reservation is all-or-nothing with an explicit expiry; a conflict is a normal outcome (409); 0 oversells and exactly 1 success across 100 conflicting requests | FR-09, FR-30 | NFR-01, NFR-15, S1, BC-03, BC-04 |
| AC-08 | Fare is computed server-side from stored data in BDT; client-supplied amounts are ignored; all times display in Asia/Dhaka | FR-11, FR-31, FR-32 | Decisions: Currency/timezone; 08 SEC-04 |
| AC-09 | Mock payment offers success, failure, abandonment; 0 confirmed bookings on failure/abandonment paths; an expired pending booking becomes cancelled and seats release | FR-12 | NFR-03, S4, BC-06 |
| AC-10 | One verified result confirms at most one booking and one charge; replaying the same idempotency key creates one booking and one mock charge; a changed body on the same key is rejected (409), never executed | FR-13 | NFR-02, S3, BC-07, DM-13 |
| AC-11 | Retry after failure while the hold is unexpired: new attempt, same booking, same expiry, no extension; retry after expiry is rejected | FR-12, FR-13 | BR-19, BC-08 (approved 2026-12-04) |
| AC-12 | A payment result verified after cancellation is recorded but ineffective; booking stays cancelled | FR-13, FR-28 | BR-30, BC-18 |
| AC-13 | A payment result verified after scheduled departure is rejected — no ticket for a departed journey | FR-28 | BR-31, BC-19 — **POL-06 approved 2026-12-04** |
| AC-14 | Every confirmation produces a PDF whose reference, trip, seat, passenger, and fare match database records | FR-14 | NFR-06, S7 |
| AC-15 | Dashboard lists only the owner's bookings; payment history is own (Passenger) vs all (Admin); two accounts never see each other's data | FR-15, FR-29 | NFR-07, S8 |
| AC-16 | Every admin action and passenger cancellation is logged with actor and timestamp; audit view is Admin-only; events are append-only | FR-21, FR-33, FR-35 | NFR-07, S8, BR-27, INV-10 |
| AC-17 | Booking status (pending payment / confirmed / cancelled) is server-controlled and shown to passenger and admin | FR-28 | INV-05, BR-16 |
| AC-18 | Duplicate cancellation has no additional effect; cancellation records actor and timestamp | FR-35 | BC-09 — **POL-01 approved 2026-12-04** |
| AC-19 | Multi-passenger booking reserves all requested seats or none, including under 100 conflicting requests | FR-30 | NFR-15, BC-04 (approved: Atomic multi-passenger) |
| AC-20 | Admin manages catalog and inventory through the dashboard; changes appear in search results | FR-18, FR-19, FR-23–FR-26 | UC-09 |
| AC-21 | Admin finds any booking and explains its state | FR-20 | UC-10 |
| AC-22 | p95 search response ≤ 1.5 s with 50 concurrent search users on the synthetic dataset | FR-04 | NFR-08, S9; **approved Load-test targets** |
| AC-23 | Security review: 0 critical or high findings; 100% of unauthorized-access tests denied; secret scan clean | FR-03 | NFR-11; 08 RISK register |
| AC-24 | Automated log scan finds 0 passwords, credentials, or personal details beyond record IDs | FR-10, FR-21 | NFR-12; 08 §10 |
| AC-25 | Booking completable keyboard-only; 0 critical automated accessibility issues | NFR-09 | S10 |
| AC-26 | Booking completable at 360×640 and 1366×768; 0 horizontal scroll at 360 px; interactive targets ≥ 24×24 CSS px | NFR-13 | AD-12 |
| AC-27 | 0 lint errors, 0 type errors, 0 cross-module internal imports, test suite green | NFR-14 | AGENTS Verification |
| AC-28 | Seed data exercises multi-operator catalog, multi-segment routes, fare classes, and peak demand sufficient for S1–S9 | FR-05 | NFR-10; brief §7 |

AC-01..AC-21 map to success criteria S1–S8 where a source column names
them; AC-22 → S9, AC-25 → S10 (brief success criteria).

## 3. Test Scenarios

### 3.1 Unit (UT)

| ID | Scenario | Expected | Trace |
| --- | --- | --- | --- |
| UT-01 | Half-open overlap and liveness predicates on occupancy intervals | Overlap iff `iv.board < alight && board < iv.alight`; expired `held` not live | BR-13, INV-01; 07 §2 |
| UT-02 | Fare computation and snapshot capture per class | Server-computed whole-BDT total; snapshot immutable once created | FR-11, BR-06 (content **approved 2026-12-04 — POL-02/BR-07**), INV-06 |
| UT-03 | Automatic allocation order and no-seat-free case | Deterministic first valid seat; none free → no assignment, no hold | BR-10 (**approved 2026-12-04**), BC-05 |
| UT-04 | Multi-passenger allocation fallback tiers | All seats or none; never a partial pick | BR-11, INV-02, NFR-15 |
| UT-05 | Boundary validators: types, enums, lengths (email ≤ 254, password 8–128, page `limit` ≤ 100, key 8–128) | Valid passes; invalid rejected with a field error | 08 SEC-04; openapi schemas |
| UT-06 | Booking eligibility: origin = destination, reversed destination | Rejected before any reservation attempt | BR-03, BC-01; sales window **BR-04 untracked** |
| UT-07 | Hold expiry computation | `expiresAt = now + holdDuration`; retry never extends expiry | BR-15 (**10 min, POL-03 approved 2026-12-04**), BR-19 |
| UT-08 | Booking state-transition guards | Only `pending→confirmed`, `pending→cancelled`, `confirmed→cancelled`, server-set | INV-05, FR-28 |
| UT-09 | Idempotency fingerprint logic | Same key + same normalized body → replay; same key + different body → reject | DM-13, FR-13 |
| UT-10 | Error mapping to the RFC 9457 problem shape | Stable `code`; no stack traces or internals | NFR-05; 08 SEC-04 |
| UT-11 | Audit event payload builder | actor, actorRole, action, target, timestamp; no PII fields | DM-12, BR-27 |

### 3.2 Integration (IT)

| ID | Scenario | Expected | Trace |
| --- | --- | --- | --- |
| IT-01 | Session cookie lifecycle against the API: register → login → protected call → logout → reuse cookie | Access ends after logout; guests get no session | FR-02, FR-22, FR-03; 08 SEC-01 |
| IT-02 | Role guard on every protected route in the matrix | Guest/Passenger/Admin each get exactly the allowed set | FR-03; 03 §3 |
| IT-03 | Ownership checks: second account reads/updates another's booking, ticket, payment | Denied 403/404 in every case | NFR-04, S5, BC-14 |
| IT-04 | Admin boundary: view-all booking/payment lookups succeed; booking creation and PDF download denied | Allowed set matches FR-20/FR-29; denials per FR-37 | FR-37, INV-11, BC-15 |

| IT-05 | T1 hold: N `seat_inventory` conditional updates + `holds` insert | Conflict on any seat → abort, zero seats reserved | INV-01, INV-02, DM-05 |
| IT-06 | T2 bind: booking insert + hold `active→bound` | Pending booking exists only with a bound hold; zero-match = no-op | INV-03; 06 §9 |
| IT-07 | T3 confirm: attempt `null→success` + booking `pending→confirmed` + occupancy `held→booked` commit together | Exactly one confirmation and one accepted charge; replay no-op | INV-04, BR-17 |
| IT-08 | T4 expiry release via the lazy check | Open attempt closed as abandonment; hold released once; booking cancelled; intervals pulled | INV-09, BR-19, DM-06 |
| IT-09 | T5 cancellation | Conditional transition; duplicate = no-op; refund only on a `success` attempt | FR-35, BR-32, INV-08 |
| IT-10 | T6 attempt failure | Attempt closes only; hold and pending booking unchanged; retry opens the next `attemptSeq` | BR-18 amended, BR-19, BR-29 |
| IT-11 | Idempotency persistence: unique (`scope`, `key`), fingerprint mismatch | Replay returns the stored response; mismatch → 409, never executed; TTL ≥ hold window (**lifetime = hold duration, POL-03 approved 2026-12-04**) | DM-13, NFR-02; openapi |
| IT-12 | API boundary validation semantics | Unknown/malformed → 400; semantic invalid → 422; state conflict → 409 | 08 SEC-04; openapi responses |
| IT-13 | Availability read path under expired intervals | Advisory only (never reserves); expired `held` ignored or purged | AD-03, DM-05, INV-01 |
| IT-14 | Audit writes on admin mutations and cancellations | Append-only events with actor and target; no update path | INV-10, BR-27, NFR-07 |
| IT-15 | Retention TTL indexes | Only `purgeAt`/`expiresAt` documents purge; never `holds.expiresAt` | INV-12, DM-06 |

M3 authorization evidence uses test-only Express routes and in-memory
owned records (`middleware/authorize.test.ts`, `authorize.itest.ts`), with
real database-backed cookies in integration tests. It covers Guest 401,
role 403, authorized access, cross-user 403/hidden 404, explicit Admin
inspection, Passenger-only boundaries, client identity/role/owner tampering,
profile escalation rejection, and role changes using an existing session.
Registration and RBAC fixtures use UUID run identifiers and cleanup only
exact generated account emails and their dependent sessions/accounts.
These fixtures validate reusable policies; actual booking, ticket, and
payment endpoint coverage remains required when those modules are built.

### 3.3 End-to-End (E2E)

| ID | Scenario | Expected | Trace |
| --- | --- | --- | --- |
| E2E-01 | Guest search → filter → trip selection → attempt to book | Details visible pre-booking; booking blocked until login | FR-34, FR-02; UC-01, UC-03 |
| E2E-02 | Register → login → manual seat → passenger details → mock payment success → confirm → PDF download | Confirmed once; PDF matches database records | UC-02, UC-06, UC-07; S6, S7 |
| E2E-03 | Automatic seat selection completes the same journey | Valid free seat; identical inventory state to manual | UC-04; S6, FR-07 |
| E2E-04 | Multi-passenger booking (family group) in one reservation | Seats reserved together or not at all | UC-05; NFR-15 |
| E2E-05 | Mock payment failure → retry while hold valid → success | Same booking, same expiry; ends confirmed once | UC-06; BR-19, BC-08 |
| E2E-06 | Payment abandoned → hold expires | Booking cancelled, seats released, nothing confirmed | S4, BC-06; 07 §4 |
| E2E-07 | Two passenger accounts on dashboards | Each sees only own bookings and tickets | UC-07; S8, NFR-07 |
| E2E-08 | Admin publishes catalog → search reflects it; manages inventory; finds a booking; views audit | Catalog/inventory flows work; audit shows actor+timestamp | UC-09–UC-11; FR-18–FR-21, S8 |
| E2E-09 | Passenger cancellation and Admin support cancellation | Recorded with actor and timestamp; duplicate no effect | UC-08, UC-10; **POL-01 approved 2026-12-04** |
| E2E-10 | Duplicate registration (existing email) and logout | 422 on duplicate (Better Auth/OpenAPI); access ends after logout | UC-02, UC-12; FR-22 |
| E2E-11 | Accessibility and viewport passes over the booking flow | Keyboard-only completion; viewports 360×640 and 1366×768 clean | NFR-09, NFR-13, S10 |

### 3.4 Security (ST)

| ID | Scenario | Expected | Trace |
| --- | --- | --- | --- |
| ST-01 | Protected endpoints without a session / with the wrong role | 401 / 403 in 100% of cases | NFR-11; 08 SEC-01, SEC-03 |
| ST-02 | Tampered client payloads: `ownerId`, `role`, `status`, amount, fare | Rejected or ignored; server values win | 08 T-T1; INV-05, INV-06 |
| ST-03 | Cross-origin state-changing request; origin allowlist; pre-auth and session-bound CSRF proof | Missing/tampered/expired/cross-context/cross-session X-CSRF-Token rejected; old-session replay refused; valid bootstrap/mutations work; non-listed origin refused | AD-07; 08 SEC-05; csrf*.test.ts / csrf.itest.ts / client/tests/auth-security.browser.mjs |
| ST-04 | Session cookie attributes | `httpOnly`, `Secure`, `SameSite=Lax` present | AD-07; 08 SEC-05 |
| ST-05 | Burst against auth, mutation, and search endpoints; concurrent/distributed login failures | Preserve 5/15min/IP register, 10/15min/IP login, 100/min/IP general; hybrid pair cooldown after five failures, non-extendable 15 minutes; atomic aggregate counts, capped 2-second delay, expiry and fresh-client legitimate login; non-auth thresholds pending | 08 SEC-06; login-throttle tests; openapi `RateLimited`/`AuthRateLimited` |
| ST-06 | Repository and diff secret scan | No secrets or real payment data; only placeholders in `.env.example` | NFR-11; security.md |
| ST-07 | Log and error-body scan | No PII, credentials, tokens, or stack traces beyond record IDs | NFR-12; 08 SEC-07, SEC-10 |
| ST-08 | Client-supplied payment result/amount | Never confirms; verification stays server-side | AD-09; 08 SEC-08 |
| ST-09 | Co-passenger opens booking link; Admin requests a PDF | Both denied server-side | BC-14, BC-15, FR-37 |
| ST-10 | Session reuse after logout and after account disable | Denied (server-side session invalid / status `disabled`) | FR-22, DM-14, DM-15 |

## 4. Concurrency, Payment/Expiry Races, and Idempotency (CT)

Race definitions and outcomes are owned by
[07-booking-engine.md](07-booking-engine.md) §5 and §8; these scenarios
assert them. Load inputs reuse the approved decision (100 conflicting
requests; 50 concurrent users for search — test inputs, not SLOs).

| ID | Scenario | Expected | Trace |
| --- | --- | --- | --- |
| CT-01 | 100 concurrent requests for the last seat-segment | Exactly 1 hold success, 0 oversells (payment confirmation counted separately) | S1, BC-03, NFR-01 — **approved target** |
| CT-02 | Concurrent reservations on overlapping vs non-overlapping segments | Overlap rejected; non-overlapping both succeed | FR-08, S2; Decisions: Segment inventory |
| CT-03 | Multi-passenger request with one seat contested, 100 conflicting requests | Whole transaction aborts; 0 partial reservations | NFR-15, BC-04 |
| CT-04 | T1 vs T1 on the same seat document | One conditional-write winner; loser 409; zero read-then-write | INV-01, DM-05 |
| CT-05 | T3 confirm vs T4 expiry (hold expires while payment open) | Exactly one winner; loser matches zero documents and writes nothing | BC-06, BR-30 |
| CT-06 | T3 success vs T6 failure close on one attempt | One writer closes `result`; other records `lateResult` | DM-11, INV-08 |
| CT-07 | Result arrives after passenger cancellation (T5) | Recorded, ineffective; booking stays cancelled | BC-18, BR-30 |
| CT-08 | Double cancellation, concurrent | Second is a no-op; one audit entry of effect | BC-09, FR-35 |
| CT-09 | Duplicate payment submission / replayed confirm request | One booking, one mock charge | BC-07, S3, NFR-02 |
| CT-10 | Retry after failure with the hold still valid | Next `attemptSeq`; same booking, same expiry, no extension | BC-08, BR-19 (approved 2026-12-04) |
| CT-11 | Retry after hold expiry | Rejected: hold released, booking cancelled, no new attempt | BR-19; 07 §4 |
| CT-12 | Concurrent expiry checks on one hold | Release happens exactly once | INV-09, DM-06 |
| CT-13 | Crash/restart mid-T1/T2/T3/T4/T5/T6 | Transaction aborts, no partial state; restart resumes idempotent confirmation and lazy expiry | 07 §6, INV-02, AD-11 |
| CT-14 | Same idempotency key, concurrent duplicate requests | Single execution; all callers receive the stored response | DM-13, NFR-02 |
| CT-15 | Same idempotency key, different request body | 409 rejected, never executed | DM-13, openapi |

## 5. Performance Targets

Approved reuse only; anything absent below has no approved target.

| Target | Value | Source | Status |
| --- | --- | --- | --- |
| Concurrent search users | 50 | Decisions: Load-test targets (2026-12-03) | approved — test input, not a production SLO |
| Search latency | p95 ≤ 1.5 s at that load | NFR-08, S9 | approved derivation |
| Conflicting reservation requests | 100 | Decisions: Load-test targets | approved — test input |
| Oversells / partial reservations | 0 / 0 | NFR-01, NFR-15, S1 | approved |
| Viewports | 360×640 and 1366×768; ≥ 24×24 px targets; no horizontal scroll at 360 px | NFR-13; AD-12 | approved derivation |
| Accessibility | Keyboard-only booking; 0 critical automated issues (WCAG 2.2 AA) | NFR-09, S10 | approved |
| Maintainability | 0 lint/type errors; 0 cross-module internal imports; suite green | NFR-14 | approved |
| Security / privacy | 0 critical-high findings; 100% unauthorized denial; secret scan clean; log scan 0 | NFR-11, NFR-12 | approved |

Excluded (02 §4): uptime SLO, HA, multi-region — no availability or
throughput target beyond the rows above exists; do not invent one.
Measurement runs against a real transaction-capable MongoDB replica set
(approved 2026-12-04 — test strategy: Vitest, real local replica set;
05 §7).

## 6. Synthetic Fixtures

NFR-10 and brief §7 define the seeding task (roadmap Phase 4). Fixtures
must provide:

| Fixture aspect | Requirement | Trace |
| --- | --- | --- |
| Operators and catalog | Multiple simulated operators with stations, routes, trains, schedules, fares, coaches, seat layouts, seat classes | FR-05, FR-23–FR-26, NFR-10 |
| Segments | At least one route long enough (≥ 3 stops) to exercise overlapping, touching, and non-overlapping intervals | BR-02, BR-13, S2, BC-02 |
| Demand | At least one schedule with a single contested seat and peak demand capable of driving 100 conflicting requests | S1, CT-01; approved Load-test targets |
| Search | Non-operating and unpublished dates present; classes/operators/departure windows for filters | BC-13, FR-27 |
| Accounts | Two passenger accounts (dashboard isolation) and one Admin; guests unauthenticated | S8, BR-25 |
| Money and time | Whole-BDT fares; Asia/Dhaka display, UTC storage per data model | FR-31, FR-32, 06 §1 |
| Passengers | Synthetic-only names/phones; fields limited to the approved POL-05 list (name, age, phone); never real personal data | BR-26, NFR-12, 08 §7 |
| Expiry tests | May set `expiresAt` directly instead of waiting; hold duration 10 min (POL-03 approved 2026-12-04) | BR-15, DM-06 |

## 7. Release Gates

Applied before marking a roadmap task `done`; evidence is recorded in
[roadmap.md](roadmap.md) (AGENTS Verification).

| ID | Gate | Criteria | Trace |
| --- | --- | --- | --- |
| RG-01 | Phase verification | Tests, lint, and type checks for the changed area run and pass; evidence recorded; no unverified success claim | AGENTS; NFR-14 |
| RG-02 | Functional acceptance | AC-01–AC-21 pass (P0 set); CT-01–CT-15 pass | 02 §1; S1–S8 |
| RG-03 | Performance | AC-22 at the approved load inputs | NFR-08, S9 |
| RG-04 | Security review | AC-23: 0 critical/high findings; unauthorized-access suite; secret scan clean | NFR-11; 08 §13 |
| RG-05 | Privacy scan | AC-24: log scan finds 0 credentials/PII beyond record IDs | NFR-12 |
| RG-06 | Accessibility and responsive | AC-25, AC-26 pass on core flows | NFR-09, NFR-13 |
| RG-07 | Documentation sync | Affected docs updated in the same change; conflicts flagged, not silently resolved; `git diff --check` clean; docs-only scope respected | AGENTS; 08 §13 |
| RG-08 | Policy-gated criteria gate (satisfied 2026-12-04) | Criteria gated on POL-01/03/04/05/06/08 (AC-13, AC-18, E2E-09, UT-02/UT-07, IT-11) may now be marked passed — every gating policy was approved 2026-12-04; a criterion still fails this gate only if it depends on an item that remains open (rate-limit thresholds, booking-reference format) | 02 §5; decisions.md |

MVP release = the P0 acceptance set (AC-01–AC-17, AC-19–AC-28) with
RG-01–RG-08 green. All policies that previously held criteria at RG-08
(AC-13 under POL-06, the POL-03-dependent timing assertions in IT-11, and
the P1 cancellation/refund acceptance FR-17/FR-33/FR-35 → AC-18, E2E-09
under POL-01) were approved 2026-12-04 and are no longer held; auth
rate-limit thresholds were approved 2026-12-07; only non-auth
rate-limit thresholds (ST-05) and the booking-reference format remain
open. Separate CSRF proof and the revised hybrid account-throttling
policy were implemented in M3 (2026-12-08; evidence in roadmap.md).

## 8. Flagged Gaps (no decisions invented)

Resolved 2026-12-04 and recorded in [decisions.md](decisions.md):
test strategy (Vitest + real local replica set), POL-01–POL-06, POL-08,
BR-04, BR-10, and the API contract. Still open:

| Gap | Blocks | Status |
| --- | --- | --- |
| Non-auth rate-limit thresholds | Numeric assertions for mutation/search in ST-05 | non-auth thresholds remain open for M8 |
| Booking-reference format | PDF/reference assertions in AC-14, E2E-02 | open — openapi marks it [OPEN] |
| Availability/throughput beyond S9 | Any extra performance scenario | excluded — no approved target (02 §4) |
| BR-31 post-departure gate not yet built | AC-13, CT-13 departure variant (T3 checks hold expiry only) | build requirement, policy approved — 07 §9, 08 RISK-10 |
| Concrete PDF library (criteria approved) | Ticketing build implementation choice | open — record in decisions when selected |
| CI/replica-set provisioning detail | How the approved test strategy runs in CI | lands with the Phase 2 scaffold |

## 9. Self-Check and Verification

Self-check (2026-12-04, once): every AC cites requirement IDs; no target
or numeric value was invented — 50 users, 100 requests, p95 1.5 s,
viewports, and scan counts are reused from approved sources; open items
(rate-limit thresholds, booking-reference format) are flagged, never
asserted as passing; no tooling, commands, or
test code included; scenario IDs (AC/UT/IT/E2E/ST/CT/RG) are unique and do
not collide with existing FR/NFR/S/US/BR/BC/AD/DM/INV/T/SEC/RISK IDs;
conflicts are referenced to their owning docs (07 §9, 08 §13) rather than
re-decided here. Roadmap Verification records the evidence.
