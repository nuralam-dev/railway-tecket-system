# Requirements — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Draft — pending final approval |
| Date | 2026-12-03 (revised) |
| Derived from | [01-brief.md](01-brief.md) (approved scope, S1–S10, §9 policies), [decisions.md](decisions.md) |
| Related | [Architecture](architecture.md), [Security](security.md), [Roadmap](roadmap.md) |

Scope: business requirements for the MVP — functional, non-functional, user
stories, exclusions. Rationale, research, and success criteria live in
[01-brief.md](01-brief.md); decisions in [decisions.md](decisions.md); neither
is restated. Implementation details (session vs token, PDF library,
repository layout, API contract, test strategy) are deliberately excluded
here and tracked in [architecture.md](architecture.md) and
[decisions.md](decisions.md).

ID conventions: FR = functional, NFR = non-functional, US = user story,
U = unresolved (historical, resolved — see §5). Two ID namespaces:
**priority** is P0 (required for MVP acceptance) or P1 (in MVP scope,
sequenced after the core flow); **open policies** are POL-01–POL-08, mapping
to P1–P8 in [01-brief.md](01-brief.md) §9. Never cite a policy as a bare
"P1" in this document.

## 1. Functional Requirements

| ID | Requirement | Priority | Trace |
| --- | --- | --- | --- |
| FR-01 | Guests can search and view schedules and fares without an account | P0 | Brief §2–§3 |
| FR-02 | Booking requires Passenger login; registration and login are provided | P0 | Decisions: Roles and login |
| FR-03 | Roles Guest/Passenger/Admin are enforced server-side on every protected operation | P0 | Decisions: Roles and login |
| FR-04 | Unified search by origin, destination, and date across all simulated operators; results support comparison of departure, arrival, class, and fare | P0 | Brief §2 flow; Decisions: Unified search |
| FR-05 | Synthetic catalog (stations, trains, schedules, fares, seat layouts) represents multiple simulated operators | P0 | Decisions: Product scope |
| FR-06 | Passenger can select seats manually from a coach layout | P0 | Decisions: Seat selection |
| FR-07 | Passenger can request automatic seat selection; the system assigns a valid free seat | P0 | Decisions: Seat selection |
| FR-08 | Availability is computed per route segment; overlapping occupancy is rejected, non-overlapping reuse allowed | P0 | Decisions: Segment inventory; S2 |
| FR-09 | A reservation is all-or-nothing: seats are held only when genuinely available, with an explicit expiry and safe release on failure | P0 | Brief §2; POL-03 |
| FR-10 | Passenger enters passenger details before payment | P0 | Brief §2 flow; POL-05 |
| FR-11 | Fare is calculated server-side from stored trip and seat data | P0 | Brief §1; POL-02 |
| FR-12 | Mock payment offers success, failure, and abandonment paths; no real provider | P0 | Decisions: Mock payments |
| FR-13 | One verified payment result confirms at most one booking; retries and duplicate submissions never create a second booking or charge | P0 | Decisions: Mock payments; S3, S4 |
| FR-14 | Confirmed booking produces a downloadable PDF ticket with reference, trip, seat, passenger, and fare | P0 | Decisions: Dashboards and PDF; S7 |
| FR-15 | Passenger dashboard lists only the owner's bookings, with ticket download | P0 | Decisions: Dashboards; S8 |
| FR-16 | Passenger can view booking details | P0 | Brief §2 flow |
| FR-17 | Passenger can cancel a booking from the dashboard | P1 | Brief §2 flow; POL-01 approved 2026-12-04 (tiers in 04 §9) |
| FR-18 | Admin dashboard manages catalog: operators, routes, trains, schedules, fares, coaches, and seat layouts | P0 | Decisions: Dashboards; Scope additions |
| FR-19 | Admin manages seat inventory for simulated operators | P0 | Decisions: Dashboards |
| FR-20 | Admin can find and view any booking | P0 | Decisions: Dashboards; Support by Admin |
| FR-21 | Every admin action is logged with actor and timestamp | P0 | Brief §4; S8; POL-08 |
| FR-22 | Any signed-in user can log out; access ends after logout | P0 | Decisions: Scope additions |
| FR-23 | Catalog models an operator entity; admin manages operators; results show the operating operator | P0 | Decisions: Scope additions |
| FR-24 | Catalog models routes (origin, destination, intermediate stops); admin manages routes; search matches routes | P0 | Decisions: Scope additions |
| FR-25 | Catalog models coaches per train; admin manages coach composition | P0 | Decisions: Scope additions |
| FR-26 | Each coach and seat class has a seat layout used by manual and automatic selection; admin manages layouts | P0 | Decisions: Scope additions; Seat selection |
| FR-27 | Search results can be filtered by seat class, operator, and departure window | P0 | Decisions: Scope additions |
| FR-28 | Every booking has a status (pending payment, confirmed, cancelled) shown to passenger and admin; transitions are server-controlled | P0 | Decisions: Scope additions; POL-06 |
| FR-29 | Passenger sees own mock payment history; admin sees payment history for all bookings | P0 | Decisions: Scope additions; Mock payments |
| FR-30 | A booking may cover multiple passengers; seats for all passengers are reserved in one all-or-nothing operation | P1 | Decisions: Multi-passenger |
| FR-31 | All fares and charges are denominated and displayed in BDT | P0 | Decisions: Currency and timezone |
| FR-32 | All dates and times (search, schedules, hold expiry, bookings, audit) use Asia/Dhaka | P0 | Decisions: Currency and timezone |
| FR-33 | Admin can explain booking and payment state and apply an approved cancellation, recorded in the audit trail | P1 | Decisions: Support by Admin; POL-01 approved 2026-12-04 |
| FR-34 | Guests and Passengers can select a search result to view trip details before booking | P0 | Brief §2 flow; Decisions: Trip selection and registration |
| FR-35 | Passenger cancellation is recorded with actor and timestamp; duplicate cancellation requests produce no additional effect | P1 | Brief §2 flow; Decisions: Cancellation attribution and idempotency; POL-01 |
| FR-36 | Each booking has exactly one owning account — the account that created it; listed co-passengers have no independent access to the booking, tickets, or payment records | P0 | Decisions: Single booking owner; FR-15 |
| FR-37 | Admin can view all booking and payment records but cannot create bookings or download passenger ticket PDFs | P0 | Decisions: Admin permission boundary; FR-20, FR-29 |

## 2. Non-Functional Requirements (measurable)

| ID | Requirement | Metric | Verified by |
| --- | --- | --- | --- |
| NFR-01 | No seat is oversold under conflicting requests; one confirmation per seat-segment | 0 oversells, exactly 1 confirmation across 100 conflicting reservation requests | S1, S2; Decisions: Load-test targets |
| NFR-02 | Duplicate submissions and replays never multiply bookings or charges | 0 duplicate bookings or mock charges across replay tests | S3 |
| NFR-03 | Failed or abandoned payment never yields a confirmed booking; expired holds release seats | 0 confirmed bookings on failure paths | S4 |
| NFR-04 | Ownership is enforced server-side | 100% of cross-user negative tests denied (403/404) | S5 |
| NFR-05 | Seat selection correctness | manual choice honored; automatic choice 100% valid; identical inventory state either way | S6 |
| NFR-06 | Ticket fidelity | 100% of confirmations produce a PDF matching database records | S7 |
| NFR-07 | Dashboard isolation and auditability | passenger sees only own bookings; 100% of admin actions logged with actor and timestamp | S8 |
| NFR-08 | Search latency | p95 ≤ 1.5 s with 50 concurrent search users | S9; Decisions: Load-test targets |
| NFR-09 | Accessibility of core flows | keyboard-only completion of booking; 0 critical automated scan issues | S10 |
| NFR-10 | Synthetic data sufficiency | seeded data exercises multi-operator catalog, multi-segment routes, fare classes, and peak demand for S1–S9 | Brief §7 |
| NFR-11 | Security posture | 0 critical or high findings in security review; 100% of unauthorized-access tests on protected endpoints denied; secret scan clean | [security.md](security.md); auth negative tests |
| NFR-12 | Privacy of passenger data and logs | automated log scan finds 0 passwords, credentials, or personal details beyond record IDs; passenger fields limited to the POL-05 list once approved | Log scan; POL-05 |
| NFR-13 | Responsiveness of core flows | booking completable at 360×640 and 1366×768; 0 horizontal scroll at 360 px; interactive targets ≥ 24×24 CSS px | Viewport tests (WCAG 2.2 AA 2.5.8) |
| NFR-14 | Maintainability | 0 lint and type errors; 0 cross-module internal imports (enforced); test suite green | Lint, type check, boundary check |
| NFR-15 | Multi-passenger reservation atomicity | 0 partial reservations: all requested seats or none, including under 100 conflicting requests | Conflict tests; Decisions: Multi-passenger |

## 3. User Stories

| ID | Story | Priority | FRs |
| --- | --- | --- | --- |
| US-01 | As a guest, I can search trains across all operators in one view without registering so that I can compare options | P0 | FR-01, FR-04 |
| US-02 | As a passenger, I can register, log in, and log out so that my account is only accessible to me | P0 | FR-02, FR-03, FR-22 |
| US-03 | As a passenger, I can pick my seat from the coach layout so that I sit where I want | P0 | FR-06 |
| US-04 | As a passenger, I can let the system assign a seat so that I can book quickly | P0 | FR-07 |
| US-05 | As a passenger, I can complete a mock payment and receive a PDF ticket | P0 | FR-12, FR-13, FR-14 |
| US-06 | As a passenger, I can view my bookings and their status, and download tickets, from my dashboard | P0 | FR-15, FR-16, FR-28, FR-36 |
| US-07 | As a passenger, I can cancel a booking | P1 | FR-17, FR-35 (POL-01 approved 2026-12-04) |
| US-08 | As Admin staff, I can publish the catalog (operators, routes, trains, schedules, fares, coaches, seat layouts) and inventory | P0 | FR-18, FR-19 |
| US-09 | As Admin staff, I can find any booking and view its details | P0 | FR-20 |
| US-10 | As Admin staff, every change I make is recorded with my identity and time | P0 | FR-21 |
| US-11 | As a passenger, I can see my booking status and payment history so that I can track what happened | P0 | FR-28, FR-29 |
| US-12 | As Admin staff, I handle support: find a booking, explain its state, and apply an approved cancellation | P1 | FR-20, FR-33 (POL-01) |
| US-13 | As a passenger, I can book for my family in one reservation with seats reserved together | P1 | FR-30, FR-06, FR-07 |

## 4. Exclusions (approved out of scope)

From [01-brief.md](01-brief.md) §2 and [decisions.md](decisions.md):

- Real payments, payment providers, webhooks, or credentials.
- Real operator integration or live operator data.
- Native mobile applications.
- Loyalty, subscriptions, or dynamic pricing.
- Non-English UI; currencies other than BDT; timezones other than Asia/Dhaka.
- Production guarantees: no uptime SLO, high-availability, or multi-region
  deployment in the MVP.
- A dedicated support role — Admin handles support (Decisions: Support by Admin).
- Connecting or multi-leg journeys and cross-operator itineraries — one
  journey per booking (Decisions: Unified search).

## 5. Unresolved and Flagged

U-01, U-02, U-03, and U-04 were resolved on 2026-12-03; each resolution is
recorded in [decisions.md](decisions.md) and reflected above. IDs are
preserved for traceability.

### Business policies (resolved 2026-12-04; values in 04 §9)

| Requirement | Policy (approved 2026-12-04) |
| --- | --- |
| FR-17, FR-33, FR-35 cancellation and refund behavior under mock payments | POL-01 (brief §9 P1) |
| FR-11 fare detail (classes, concessions, child and group pricing) | POL-02 (brief §9 P2) |
| FR-09 hold duration and expiry parameters | POL-03 (brief §9 P3) |
| Booking limits per passenger (affects FR-30) | POL-04 (brief §9 P4) |
| FR-10, NFR-12 passenger data fields and retention | POL-05 (brief §9 P5) |
| FR-28 booking state after departure (no-show, late arrival) | POL-06 (brief §9 P6) |
| FR-21 audit retention; admin approval limits | POL-08 (brief §9 P8) |

All policies above were approved with their recommended defaults on
2026-12-04 in [decisions.md](decisions.md); the values live in
[04-business-rules.md](04-business-rules.md) §9.

### Implementation decisions (not business policies)

Tracked in [decisions.md](decisions.md) and [architecture.md](architecture.md),
not here: auth mechanism (POL-07, brief §9 P7 — session vs token, password
storage, recovery), PDF library, repository layout, package manager, API
contract, and test strategy.
