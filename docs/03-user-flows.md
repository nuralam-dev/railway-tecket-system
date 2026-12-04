# User Flows — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Draft — pending final approval; all business policies resolved 2026-12-04 |
| Date | 2026-12-03 |
| Derived from | [01-brief.md](01-brief.md) §2 flow, [02-requirements.md](02-requirements.md), [decisions.md](decisions.md) |
| Related | [Architecture](architecture.md), [Security](security.md), [Roadmap](roadmap.md) |

Scope: journeys, use cases, permissions, ownership, and diagrams for the MVP.
Requirement text lives in [02-requirements.md](02-requirements.md) and is
referenced by ID, not restated. Implementation details are excluded.
Business policies POL-01–POL-08 were flagged from brief §9 P1–P8 and were
approved with their recommended values on 2026-12-04
([decisions.md](decisions.md)); policy IDs below are kept as traces and
"gated/blocked" notes now read as approved unless stated otherwise. Gaps
are flagged G-01–G-03 (G-01 and G-03 resolved 2026-12-03).

## 1. Role Journeys

### JG-1 Guest — browse and search (FR-01, FR-04, US-01)

1. Arrive with no account; search by origin, destination, and date.
2. Browse unified results across all simulated operators; filter by class,
   operator, and departure window; compare departure, arrival, class, fare.
3. Select a trip to inspect its details (FR-34).
4. To book, register (UC-12) or sign in (FR-02) and continue as Passenger.
5. Guest cannot hold seats or view bookings (FR-03).

### JG-2 Passenger — book and manage (US-02–US-07, US-11, US-13)

1. Sign in; sign out ends access (FR-02, FR-22).
2. Search and compare as a guest would (FR-04, FR-27); select a trip (FR-34).
3. Choose seats manually or automatically; availability checked per segment;
   multi-passenger bookings reserve all seats or none (FR-06–FR-09, FR-30).
4. Enter passenger details (FR-10, POL-05); fare is server-computed in BDT
   (FR-11, FR-31); all times Asia/Dhaka (FR-32).
5. Mock payment (FR-12); a verified result confirms the booking exactly once
   (FR-13); failure or abandonment confirms nothing (NFR-03).
6. Receive the PDF ticket (FR-14); track status and payment history and
   download tickets from the dashboard (FR-15, FR-28, FR-29).
7. Cancel from the dashboard when allowed (FR-17; POL-01 approved
   2026-12-04 — tiers in 04 §9).

### JG-3 Admin — operate and support (US-08–US-10, US-12)

1. Sign in with the Admin role (FR-02, FR-03).
2. Publish catalog: operators, routes, trains, schedules, fares, coaches,
   seat layouts (FR-18, FR-23–FR-26).
3. Manage seat inventory for simulated operators (FR-19).
4. Find any booking; view its status and the booking's payment history
   (FR-20, FR-28, FR-29); explain its state and apply an approved
   cancellation (FR-33; POL-01 approved 2026-12-04).
5. Cannot create bookings or download passenger ticket PDFs (FR-37).
6. Every action is recorded with actor and timestamp; retention per POL-08
   (FR-21).

## 2. Use Cases

### UC-01 Guest searches and compares

- Traces: FR-01, FR-04, FR-27, FR-34, US-01; NFR-08. Actor: Guest.
- Preconditions: synthetic catalog seeded (NFR-10); user signed out.
- Success: enter origin, destination, date → unified results (FR-04) →
  filter (FR-27) → compare options → select a trip to inspect (FR-34);
  p95 ≤ 1.5 s at 50 concurrent users.
- Failure: no matching trips → empty result, no error state change;
  invalid input → request rejected, no results.

### UC-02 Sign in and sign out

- Traces: FR-02, FR-03, FR-22, US-02. Actor: Guest → Passenger/Admin.
- Preconditions: account exists (register via UC-12; FR-02).
- Success: valid credentials → role applied; logout ends access (FR-22).
- Failure: invalid credentials → access denied, no role granted. Account
  recovery and login throttling follow the selected library (POL-07
  resolved 2026-12-04: Better Auth, database-backed sessions).

### UC-12 Registration

- Traces: FR-02, US-02. Actor: Guest → Passenger.
- Preconditions: no account yet; user signed out.
- Success: submit registration details → account created with the Passenger
  role → sign in (UC-02) and continue the booking flow.
- Failure: invalid or duplicate registration details → rejected, no account
  created; registration fields follow Better Auth (POL-07 resolved
  2026-12-04: database-backed sessions).

### UC-03 Manual seat selection

- Traces: FR-06, FR-08, FR-26, US-03; NFR-05. Actor: Passenger.
- Preconditions: trip selected (FR-34); seat layout available (FR-26).
- Success: pick seats on the coach layout → every seat free on every
  segment of the journey (FR-08) → selection accepted.
- Failure: a seat is taken on any overlapping segment → selection rejected,
  availability refreshed (NFR-05, S2); unauthenticated attempt → denied
  (FR-03).

### UC-04 Automatic seat selection

- Traces: FR-07, US-04; NFR-05. Actor: Passenger.
- Preconditions: trip selected (FR-34).
- Success: request automatic choice → system assigns a valid free seat;
  same inventory outcome as manual (NFR-05, S6).
- Failure: no seat free for the whole journey → no assignment; passenger
  returns to results (no waitlist — not in scope).

### UC-05 Multi-passenger booking

- Traces: FR-10, FR-30, US-13; NFR-15. Actor: Passenger.
- Preconditions: seats selected for all passengers; booking limits per
  passenger (≤6, POL-04); required identity fields (name, age, phone,
  POL-05) — both approved 2026-12-04.
- Success: enter passenger details → all requested seats reserved in one
  all-or-nothing operation (FR-30, NFR-15).
- Failure: any seat unavailable → zero seats reserved, no partial booking;
  missing required details → rejected before payment (POL-05).

### UC-06 Mock payment and confirmation

- Traces: FR-11, FR-12, FR-13, FR-28, US-05; NFR-02, NFR-03. Actor: Passenger.
- Preconditions: seats held with expiry (FR-09, POL-03); fare displayed in
  BDT (FR-11, FR-31; fare rules POL-02 approved 2026-12-04).
- Success: choose a mock path → result verified server-side → booking
  confirmed exactly once; status pending payment → confirmed (FR-28);
  duplicate submissions change nothing (NFR-02, S3).
- Failure: mock failure or abandonment → no confirmed booking (NFR-03,
  FR-09). Retry after failure is allowed while the original hold is
  unexpired; an expired pending booking becomes cancelled (G-02 resolved
  2026-12-04; BR-19, BR-30).

### UC-07 Ticket issue and dashboard

- Traces: FR-14, FR-15, FR-16, FR-29, US-06, US-11; NFR-06, NFR-07.
  Actor: Passenger.
- Preconditions: booking confirmed (UC-06).
- Success: PDF ticket available with reference, trip, seat, passenger, fare
  matching the database (NFR-06); dashboard shows only the owner's bookings,
  status, and payment history (NFR-07, S8).
- Failure: unconfirmed booking → no ticket issued; access to another
  passenger's booking or payments → denied (NFR-04, S5).

### UC-08 Passenger cancels a booking

- Traces: FR-17, FR-35, US-07. Actor: Passenger. **POL-01 approved
  2026-12-04.**
- Preconditions: booking exists and is visible in the dashboard (FR-16);
  POL-01 approved 2026-12-04 (cancellation tiers and refund behavior).
- Success: request cancellation → booking leaves the active state per the
  approved policy; the action is recorded with actor and timestamp (FR-35).
- Failure: policy not yet approved → flow unavailable; duplicate
  cancellation request → no additional effect (FR-35).

### UC-09 Admin publishes catalog and inventory

- Traces: FR-18, FR-19, FR-23–FR-26, US-08. Actor: Admin.
- Preconditions: Admin signed in (FR-03).
- Success: create or update operators, routes, trains, schedules, fares,
  coaches, seat layouts, and inventory; change recorded (FR-21).
- Failure: invalid or incomplete data → rejected, no change; non-Admin
  attempt → denied (FR-03).

### UC-10 Admin looks up a booking and supports the passenger

- Traces: FR-20, FR-28, FR-29, FR-33, US-09, US-12. Actor: Admin.
  **POL-01 approved 2026-12-04 — cancellation available.**
- Preconditions: booking exists; Admin signed in (FR-03).
- Success: find any booking by reference, passenger, or trip → view state,
  seats, fare, status, and payment history (FR-28, FR-29) → explain to the
  passenger; apply an approved cancellation, recorded with actor and
  timestamp (FR-21); cannot download the ticket PDF (FR-37).
- Failure: no matching booking → empty result; cancellation denied where
  BR-23 refuses it (at or after departure, POL-06).

### UC-11 Admin reviews the audit trail

- Traces: FR-21, US-10. Actor: Admin. **POL-08 approved 2026-12-04
  (1-year retention, single-tier Admin).**
- Preconditions: prior admin actions exist.
- Success: view catalog, inventory, booking, and cancellation actions with
  actor and timestamp (S8).
- Failure: no actions yet → empty view; retention window is 1 year
  (POL-08, approved 2026-12-04).

## 3. Role-Permission Matrix

Legend: action allowed with trace; `—` denied (FR-03, NFR-04); `n/a` not
available to the role (FR-37); `*` was gated by POL-01 — the policy was
approved 2026-12-04, so gated cells now behave per the approved rules
(04 §9).

| Resource / action | Guest | Passenger | Admin |
| --- | --- | --- | --- |
| Trip search, results, availability | view (FR-01, FR-04) | view (FR-04) | view (FR-04) |
| Create booking | denied (FR-02) | allowed (FR-02, FR-30) | denied (FR-37) |
| Own account: sign out | — | allowed (FR-22) | allowed (FR-22) |
| Own bookings: view, cancel* | — | view (FR-16), cancel* (FR-17, FR-35) | n/a — cannot book (FR-37) |
| Any booking: view, cancel* | — | — (NFR-04) | view (FR-20, FR-28), cancel* (FR-33) |
| Own tickets: view, download | — | allowed (FR-14, FR-15) | n/a — cannot book (FR-37) |
| Any ticket PDF download | — | — (NFR-04) | denied (FR-37) |
| Payment history | — | own (FR-29) | all (FR-29) |
| Catalog changes (FR-18, FR-23–FR-26) | — | — | manage |
| Inventory changes | — | — | manage (FR-19) |
| Audit log | — | — | view (FR-21, POL-08) |

## 4. Resource Ownership

- **Passenger account** owns the bookings it created (FR-15), the tickets
  issued for them (FR-14), and its payment-history rows (FR-29). Any other
  account's records are denied server-side (NFR-04, S5).
- **A booking has exactly one owning account** — the account that created
  it (FR-36). Passengers listed on a multi-passenger booking are data on
  that booking: they have no independent access to the booking, its
  tickets, or its payment records (FR-36, NFR-04).
- **Catalog and inventory** belong to the operator/Admin side; passengers
  read availability only through search (FR-04, FR-08, FR-19).
- **Audit entries** belong to no user; Admin may view them, each carries
  actor and timestamp, retention per POL-08 (FR-21).
- **Guest** owns nothing persistent — no account, no bookings (FR-01, FR-03).

## 5. Diagrams (critical flows)

### D1 — Passenger booking journey

```mermaid
flowchart TD
    A["Search: origin, destination, date (FR-04)"] --> B["Unified results; filter, compare (FR-27, US-01)"]
    B --> C["Select trip (FR-34)"]
    C --> D{"Seat selection mode"}
    D -->|Manual| E["Pick seats on coach layout (FR-06)"]
    D -->|Automatic| F["System assigns a free seat (FR-07)"]
    E --> G{"Free on every segment? (FR-08)"}
    F --> G
    G -->|No| D
    G -->|Yes| H["Passenger details; multi-passenger all-or-nothing (FR-10, FR-30)"]
    H --> I["Fare in BDT, computed server-side (FR-11, FR-31)"]
    I --> J["Mock payment (FR-12)"]
    J -->|Success, verified| K["Confirmed exactly once (FR-13)"]
    J -->|Failure or abandonment| L["No confirmed booking; hold released (NFR-03, FR-09)"]
    K --> M["PDF ticket issued (FR-14)"]
    M --> N["Dashboard: status, history, download, cancel (FR-15, FR-17, FR-28, FR-29)"]
```

### D2 — Seat selection and segment inventory

```mermaid
flowchart TD
    A["Seat selection starts (US-03, US-04)"] --> B{"Mode"}
    B -->|Manual| C["Passenger chooses seats (FR-06)"]
    B -->|Automatic| D["System chooses a valid free seat (FR-07)"]
    C --> E["Check each segment, boarding to alighting (FR-08)"]
    D --> E
    E --> F{"All seats free on all segments?"}
    F -->|No| G["Selection rejected; availability refreshed (NFR-05)"]
    G --> A
    F -->|Yes| H{"Passengers on booking"}
    H -->|One| I["Reserve the seat (FR-09)"]
    H -->|Many| J["Reserve all seats or none (FR-30, NFR-15)"]
    I --> K["Hold with explicit expiry (FR-09, POL-03)"]
    J --> K
```

### D3 — Booking and ticket lifecycle

```mermaid
stateDiagram-v2
    state "Pending payment (seats held)" as PP
    state "Confirmed (PDF ticket issued, FR-14)" as CF
    state "Cancelled" as CX
    [*] --> PP: booking created (FR-28, FR-09)
    PP --> CF: mock payment verified (FR-13)
    PP --> CX: cancellation (FR-17, POL-01)
    CF --> CX: cancellation (FR-17 or FR-33, POL-01)
    PP --> [*]: hold expiry releases seat (FR-09, POL-03), booking disposition: cancelled (G-02 resolved)
    CF --> [*]: journey completed (POL-06)
    CX --> [*]
    note right of CX : ticket validity after cancellation = POL-01 tiers (approved 2026-12-04)
```

## 6. Unresolved and Flagged

### Business policies blocking flows (no policy assumed)

| Policy | Blocks |
| --- | --- |
| POL-01 cancellation and refund tiers | UC-08, UC-10, D3 cancel transitions |
| POL-02 fare rules | UC-06 fare presentation (FR-11) |
| POL-03 seat-hold duration | UC-03–UC-06, D2, D3 expiry edge |
| POL-04 booking limits | UC-05 passenger counts |
| POL-05 identity data at booking | UC-05 details, NFR-12 fields |
| POL-06 no-show and late arrival | D3 post-departure edge, UC-07 |
| POL-08 admin approval limits and audit retention | UC-11, FR-21 retention |
| POL-07 auth mechanism | Resolved 2026-12-04 (Better Auth, database-backed sessions) — no longer blocks; UC-02 mechanics follow the library |

### Gaps with no policy yet (flagged)

- **G-01 (resolved 2026-12-03):** select-trip step now traced by FR-34.
- **G-02 (resolved 2026-12-04):** retry after a failed mock payment is
  allowed while the original hold is unexpired; an expired pending booking
  becomes cancelled and seats release (BR-19, BR-30; affects FR-13, FR-28,
  NFR-03; hold duration still relates to POL-03).
- **G-03 (resolved 2026-12-03):** Admin may view all booking and payment
  records but cannot create bookings or download passenger ticket PDFs
  (FR-37; decisions: Admin permission boundary).
