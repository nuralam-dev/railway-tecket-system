# Architecture Design — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Approved baseline — architecture baseline and auth approved 2026-12-04; open policies and decisions Open items also approved 2026-12-04 (rows carry per-item status) |
| Date | 2026-12-03 |
| Derived from | [architecture.md](architecture.md) (baseline, consistency rules), [02-requirements.md](02-requirements.md), [04-business-rules.md](04-business-rules.md), [decisions.md](decisions.md) |
| Related | [03-user-flows.md](03-user-flows.md), [Security](security.md), [Roadmap](roadmap.md) |

Scope: proposed detailed design — system boundaries, client/server
responsibilities, auth/authz and mock-payment architecture, consistency and
expiry flows, repository/hosting/runtime shape, and trade-offs. Business
rules live in [04-business-rules.md](04-business-rules.md); requirement
text in [02-requirements.md](02-requirements.md); neither is restated.
Excluded here: data schemas, API specifications, scaffolding. Standing
baseline and change process stay in [architecture.md](architecture.md).

ID scheme: AD = architecture decision. Status: **baseline** (approved shape
or stack — brief §8, accepted decisions), **approved derivation** (follows
from an approved requirement or decision), **proposed / pending** (simple
default recommended, not approved). This file is the canonical detailed
architecture specification; [architecture.md](architecture.md) keeps the
approved baseline summary, consistency rules, and change process. No AD is
approved until recorded as `accepted` in [decisions.md](decisions.md).

## 1. System Context

No external payment or operator systems exist in the MVP (approved
exclusions); the only integrations are the browser and the database.

```mermaid
flowchart LR
    U["Guest / Passenger / Admin (browser)"] --> C["Next.js client — UI only"]
    C -->|"JSON over HTTPS"| A["Express API — modular monolith"]
    A --> DB[("MongoDB")]
    S["Synthetic seed data"] --> DB
```

## 2. Modular Monolith, Boundaries, and Module Dependencies

| ID | Decision | Status | Trace |
| --- | --- | --- | --- |
| AD-01 | Shape: one Express API deployment, one Next.js client, one MongoDB database | baseline | Brief §8; Decisions: Modular monolith |
| AD-02 | Modules: Identity (registration, login, roles), Catalog (operators, routes, trains, schedules, fares, coaches, layouts), Inventory (segments, holds), Booking (lifecycle, passengers, fare snapshot, cancellation, PDF ticketing), Payment (mock attempts, verification). Audit log is cross-cutting: written by every module, read by Admin | approved — architecture.md module table aligned to these names in Stage 06; baseline approved 2026-12-04 | FR-18–FR-21, FR-14; NFR-07 |
| AD-03 | Dependencies are acyclic and public-interface only: Booking → Inventory, Booking → Catalog, Booking → Payment; Inventory → Catalog; all modules → Audit (events); no module imports another's internals. Booking is the sole orchestrator of the booking lifecycle — Inventory and Payment never call back into Booking; results return through Booking's public interface. Search is a read-only path over Catalog and Inventory public interfaces | proposed (enforcement is NFR-14's boundary check) | FR-04; NFR-14 |
| AD-04 | Client never holds authoritative identity, ownership, fare, inventory, or payment state; it renders, collects input, and calls the API | baseline | Brief §4; FR-03, FR-11 |

```mermaid
flowchart TB
    subgraph CL["Next.js client"]
        UI["Views, forms, dashboard"]
    end
    subgraph API["Express API — modular monolith"]
        IDN["Identity"]
        CAT["Catalog"]
        INV["Inventory"]
        BKG["Booking + PDF ticketing"]
        PAY["Payment (mock)"]
        AUD["Audit log"]
    end
    UI -->|"JSON over HTTPS (identity)"| IDN
    UI -->|"search, timetable (read-only)"| CAT
    UI -->|"availability (read-only)"| INV
    UI -->|"reserve, book, cancel, PDF"| BKG
    BKG -->|"hold / release"| INV
    BKG -->|"trains, fares"| CAT
    BKG -->|"start / verify attempt"| PAY
    INV --> CAT
    IDN -.->|"auth events"| AUD
    CAT -.->|"catalog events"| AUD
    INV -.->|"hold, inventory events"| AUD
    BKG -.->|"booking, cancellation events"| AUD
    PAY -.->|"payment events"| AUD
    DB[("MongoDB")] --- CAT
    DB --- INV
    DB --- BKG
    DB --- PAY
    DB --- IDN
    DB --- AUD
```

## 3. Client/Server Responsibilities

| ID | Side | Responsibilities | Trace |
| --- | --- | --- | --- |
| AD-05 | Client | Render search, seat map, dashboards; collect passenger details; display server-computed fares in BDT and Asia/Dhaka times; handle viewports per NFR-13 | FR-01, FR-04, FR-31, FR-32; NFR-13 |
| AD-06 | Server | Validate all external input; authenticate and authorize every protected operation (role + ownership); compute fares; enforce atomic inventory; verify mock payments and confirm idempotently; generate PDF tickets; write audit events | FR-03, FR-08–FR-13, FR-21; NFR-01, NFR-04, NFR-11 |

## 4. Authentication, Authorization, and Mock Payment Architecture

| ID | Decision | Status | Trace |
| --- | --- | --- | --- |
| AD-07 | Authn: server-side sessions in a cookie set with httpOnly, Secure, and SameSite=Lax; passwords stored with a memory-hard KDF (argon2id recommended); registration, login, logout endpoints. Trust boundary: the browser is untrusted — only the HTTPS API accepts credentials or identity claims, and no client-supplied identity is trusted. CORS is deny-by-default (only the configured client origin); state-changing requests require an anti-CSRF token in addition to SameSite | approved — POL-07 resolved 2026-12-04 (Better Auth, database-backed sessions) | FR-02, FR-03, FR-22; NFR-11; security.md; decisions: Better Auth with database-backed sessions |
| AD-08 | Authz: authorization is operation-specific — every route/operation declares its required role and ownership rule, with default deny (any operation without an explicit grant is refused). Two layers: role guard (Guest/Passenger/Admin) then resource ownership check (owner-or-Admin); Admin view-all but cannot book or download ticket PDFs | approved derivation (matrix and boundary approved) | FR-03, FR-15, FR-20, FR-29, FR-36, FR-37; NFR-04, NFR-11; 03-user-flows matrix |
| AD-09 | Mock payment: results are generated and owned server-side by the Payment module — a client-supplied result, status, or amount is never trusted; each attempt records one outcome (success/failure/abandonment). Verification covers result, amount, currency, reference, and status; idempotency uses one key per booking operation, so duplicates return the recorded outcome and never double-charge or double-confirm. Confirmation and expiry-release are mutually exclusive atomic transitions on booking state — exactly one wins: confirmation only while pending with a valid hold and a journey not yet departed; otherwise expiry/cancellation wins and the late result is ineffective (BR-30). Cancellation of a paid booking records a mock refund against the payment record (BR-22, BR-32; tiers approved 2026-12-04) so FR-29 history is complete; no webhooks or provider credentials | approved (mock-payments decision); refund tiers and post-departure gate approved 2026-12-04 (POL-01, POL-06) | FR-12, FR-13, FR-28, FR-29; BR-17, BR-22, BR-29, BR-30, BR-31, BR-32; NFR-02, NFR-03 |

## 5. Data Flow, Booking Consistency, and Reservation Expiry

Consistency strategy (from [architecture.md](architecture.md) Consistency
Rules, referenced not restated): seat reservation is a single atomic
conditional write — never read-then-write; holds carry an explicit expiry;
booking and payment accept idempotency keys; fare is computed server-side
from persisted data; reservation success is distinct from payment
confirmation (BR-12).

Lifecycle and orphan safety (aligned to 04): booking states are pending →
confirmed (BR-17 gate) or pending → cancelled/expired (BR-19; G-02
disposition: cancelled, rebook — resolved 2026-12-04); cancelling a paid booking records the mock refund
(BR-22, BR-32). A seat hold whose selection never becomes a booking is an
orphan reservation: it is released by the lazy expiry check on next access
(BR-18) and never blocks inventory indefinitely. A pending booking always
references exactly one valid hold, and binding hold to booking is one
multi-document atomic transition (transaction-capable MongoDB, AD-11) — so
there is never a pending booking without held seats, nor held seats
without a booking or expiry. Confirmation and expiry-release are competing
conditional transitions on the same booking state: exactly one wins, the
loser leaves no partial effect (BR-30), and duplicate confirmations are
no-ops (FR-13).

```mermaid
sequenceDiagram
    participant P as Passenger
    participant C as Client
    participant A as API Booking
    participant I as Inventory
    participant Y as Payment mock
    P->>C: Select seats (manual or automatic)
    C->>A: Reserve request
    A->>I: Atomic all-or-nothing hold with expiry
    I-->>A: held or rejected
    A-->>C: seat selection result
    P->>C: Passenger details, fare shown
    C->>A: Create booking (pending payment)
    A->>Y: Start attempt
    Y-->>A: result (success / failure / abandonment)
    A->>A: Verify server-side, gate: pending + hold valid + not departed
    A-->>C: confirmed exactly once + PDF ticket
    Note over A: duplicate submissions are no-ops (FR-13, BC-07)
```

Expiry and race flow (hold duration and cleanup approved 2026-12-04 —
POL-03: 10 minutes, lazy-only per §5; expiry → cancelled per BR-19,
G-02 resolved 2026-12-04):

```mermaid
sequenceDiagram
    participant Q as Any access (lazy check)
    participant I as Inventory
    participant A as API Booking
    participant Y as Payment mock
    Note over A: booking pending, hold expiry T passed
    Q->>I: access consults expiry timestamp first
    I-->>A: hold expired (lazy check)
    A->>I: release seats exactly once (BR-19)
    A->>A: cancel pending booking (BR-19, G-02 resolved)
    Y-->>A: late success result
    A->>A: ineffective (BR-30) — conditional transition already lost, no effect
    A-->>Y: recorded against attempt history
```

Expiry default (POL-03 approved 2026-12-04): lazy-only — verification,
availability queries, and booking actions all check the hold's explicit
expiry timestamp and release expired holds on access (BR-18); a periodic
sweeper is deferred as an optional optimization, not required for
correctness. Duration per 04 BR-15 (10 minutes, approved 2026-12-04);
expired pending booking → cancelled (BR-19, G-02 resolved 2026-12-04).

## 6. Repository Structure, Hosting, and Runtime

| ID | Decision | Status | Trace |
| --- | --- | --- | --- |
| AD-10 | Repository: `client/` (Next.js app), `server/` (Express app), `docs/`; no shared package until the API contract and shared-type strategy are decided; npm as the simplest default package manager | approved 2026-12-04 (repository layout, package manager, API contract) | decisions.md; Brief §8 |
| AD-11 | Hosting/runtime: two Node.js LTS processes — one for the Express API, one for the Next.js client — plus one MongoDB instance that is transaction-capable (replica set, including local dev and test) wherever multi-document atomicity is used; MVP runs on a single host; all state lives in the database (no in-memory-only state), so restarts resume idempotent confirmation and lazy expiry without warm-up; configuration via environment variables; secrets never committed; no HA or multi-region (approved exclusion) | approved (architecture baseline 2026-12-04) | Brief §2 exclusions; security.md; NFR-11 |
| AD-12 | Runtime targets: current Node LTS; transaction-capable MongoDB (replica set) for dev/test — standalone is insufficient where multi-document atomicity is used (test strategy approved 2026-12-04: Vitest, real local replica set); viewports 360×640 and 1366×768; Asia/Dhaka, BDT | approved derivation (runtime targets); datastore topology approved 2026-12-04 (test strategy) | Brief §8; NFR-13; FR-31, FR-32 |

## 7. Technology Trade-offs

| Topic | Options | Recommendation | Status |
| --- | --- | --- | --- |
| Deployment shape | Modular monolith vs services | Modular monolith | baseline (approved) |
| Client/server | Next.js + Express (stack constraint) | Keep | baseline (Brief §8) |
| Auth mechanism | Server-side session vs token (JWT) | Better Auth with database-backed session cookie | approved (POL-07, 2026-12-04) |
| Password storage | argon2id vs bcrypt vs other | Memory-hard KDF via Better Auth (AD-07 compatible) | approved (POL-07, 2026-12-04) |
| API style | REST/JSON vs GraphQL | Plain REST/JSON resource endpoints under the `/api/v1` prefix | approved 2026-12-04 (openapi.yaml canonical) |
| Availability freshness | WebSockets vs on-demand query | On-demand query; p95 ≤ 1.5 s at 50 users | proposed (NFR-08) |
| Search | Database query vs search engine | Database query on synthetic dataset | proposed |
| PDF generation | Client-side vs server-side | Server-side (matches ticket fidelity) | approved 2026-12-04 (server-side; library choice remains open) |
| Hold cleanup | Lazy-only vs sweeper-only vs both | Lazy-only (expiry checked on every access); sweeper deferred as optional optimization | approved 2026-12-04 (POL-03) |
| Test datastore | In-memory MongoDB vs real instance | Real local transaction-capable MongoDB (replica set) — multi-document atomicity cannot be tested against standalone or in-memory builds | approved 2026-12-04 (test strategy: Vitest + real replica set) |

## 8. Decisions and Policy Defaults (status per row; approvals dated 2026-12-04)

| Decision | Recommended default | Blocks | Status |
| --- | --- | --- | --- |
| Architecture baseline approval (module boundaries, deployment) | Adopt AD-01–AD-12 as stated; 05-architecture.md canonical | — | approved 2026-12-04 (modular monolith; transaction-capable MongoDB) |
| Auth mechanism (POL-07) | Better Auth with database-backed sessions (AD-07) | — | approved 2026-12-04 |
| API contract and shared types | REST/JSON under `/api/v1`; openapi.yaml canonical; separate client/server types aligned to the contract | Client/server integration | approved 2026-12-04 (Zod at the API boundary) |
| Repository layout and package manager | `client/`, `server/`, `docs/`; npm with separate package.json files (AD-10) | Scaffolding | approved 2026-12-04 |
| PDF library | Any server-side PDF library meeting NFR-06 | Ticketing build | criteria approved 2026-12-04; concrete choice recorded when selected |
| Test strategy and local MongoDB | Vitest; real local transaction-capable MongoDB replica set; tests per phase | Verification | approved 2026-12-04 |
| Seat-hold duration and cleanup (POL-03) | 10-minute hold; lazy expiry check on access, sweeper deferred (§5) | Inventory build | approved 2026-12-04 |
| Post-departure confirmation gate (POL-06) | Reject verification after departure (BR-31) | Payment verification | approved 2026-12-04 |
| Canonical architecture specification | This file (05-architecture.md) is canonical for detailed design; architecture.md keeps the baseline summary and change process — pointers aligned in Stage 06 | Doc consistency | resolved (doc-only; baseline approved 2026-12-04) |
