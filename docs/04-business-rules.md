# Business Rules — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Draft — pending final approval |
| Date | 2026-12-03 (revised) |
| Derived from | [02-requirements.md](02-requirements.md), [03-user-flows.md](03-user-flows.md), [decisions.md](decisions.md) |
| Related | [01-brief.md](01-brief.md), [Architecture](architecture.md), [Security](security.md), [Roadmap](roadmap.md) |

Scope: domain rules — segments, eligibility and limits, fares and pricing
snapshots, seat allocation, reservations and holds, state transitions,
cancellation and refunds, and data/ownership/audit policies. Requirement text
lives in [02-requirements.md](02-requirements.md); journeys and permissions in
[03-user-flows.md](03-user-flows.md); approved decisions in
[decisions.md](decisions.md) — none is restated here. No implementation.

ID scheme: BR = business rule, BC = boundary case. Status per rule:
**approved** — derived from accepted decisions and approved requirements;
**recommended** — a default that was proposed for an open policy. All open
policies (POL-01–POL-06, POL-08) and the untracked defaults were approved
with their recommended values on 2026-12-04 ([decisions.md](decisions.md)),
so affected rows now read **approved 2026-12-04**; G-02 was resolved
2026-12-04. Approved decisions and existing policy IDs are preserved
unchanged.

## 1. Route Segments, Booking Eligibility, and Limits

| ID | Rule | Status | Trace |
| --- | --- | --- | --- |
| BR-01 | A booking covers one journey: one train, one boarding stop to one alighting stop; no connections or cross-operator itineraries | approved | Decisions: Unified search; FR-04 |
| BR-02 | Stops are ordered; each segment is the half-open interval [stopᵢ, stopᵢ₊₁) between consecutive stops. A journey occupies the half-open stop interval [boarding, alighting): the seat is unavailable from boarding inclusive up to but excluding alighting, and the alighting stop itself is free for reuse | approved | FR-08; Decisions: Segment inventory; S2 |
| BR-03 | To book: the user is a signed-in Passenger; the route serves origin before destination; the trip operates on the requested date | approved | FR-02, FR-04, FR-24 |
| BR-04 | Default sales window: open when the schedule is published, close at departure (Asia/Dhaka) | approved 2026-12-04 (untracked default adopted with the policy batch) | FR-04, FR-32 |
| BR-05 | Default booking limits: at most 6 passengers per booking; at most one active (pending or confirmed) booking per passenger per train-date; duplicates allowed only after cancellation or completion | approved 2026-12-04 (POL-04; figures adopted by approval — previously flagged as unsourced) | FR-30; Brief §9 P4 |

## 2. Fare Calculation and Pricing Snapshots

| ID | Rule | Status | Trace |
| --- | --- | --- | --- |
| BR-06 | Fare is computed server-side from stored route, class, and seat data and displayed in BDT before payment | approved | FR-11, FR-31; Brief §1 |
| BR-07 | Pricing snapshot: the fare captured when a booking is created is frozen for that booking; the amount displayed at payment equals the captured amount; later catalog or fare edits never change existing bookings; mock refunds are computed from the snapshot | approved 2026-12-04 (snapshot semantics adopted by approval) | FR-11, FR-14; S7 |
| BR-08 | Default pricing: one flat rate per seat class per trip — no distance tiers, concessions, or child/group pricing in the MVP; every passenger pays the class fare; amounts in whole BDT | approved 2026-12-04 (POL-02) | FR-11; Brief §9 P2 |

## 3. Manual and Automatic Seat Allocation

| ID | Rule | Status | Trace |
| --- | --- | --- | --- |
| BR-09 | Manual: the passenger picks seats from the chosen class's coach layout; each seat must be free on every segment of the journey | approved | FR-06, FR-08, FR-26; NFR-05 |
| BR-10 | Automatic: the system assigns a seat free for the entire journey, chosen deterministically in coach order (lowest coach, lowest row, window before aisle) | approved 2026-12-04 (allocation strategy adopted by approval) | FR-07; NFR-05, S6 |
| BR-11 | Multi-passenger: attempt adjacent seats in one coach; fall back to any valid seats in one coach, then any valid seats; allocation never partially succeeds | approved (all-or-nothing) with recommended fallback order; counts approved with POL-04 (≤6) 2026-12-04 | FR-30, NFR-15; US-13 |

## 4. Atomic Multi-Passenger Reservations and Hold Expiry

| ID | Rule | Status | Trace |
| --- | --- | --- | --- |
| BR-12 | A reservation is all-or-nothing across all requested seats; a conflict on any seat reserves none. Reservation success (holds acquired) is distinct from payment confirmation (BR-17): concurrency tests measure reservation success only; confirmation is measured separately | approved | FR-09, FR-30; NFR-15, S1 |
| BR-13 | Overlap rule (half-open): two bookings conflict for the same seat iff their stop intervals intersect — they share at least one segment. Intervals that only touch (one journey alights exactly where the next boards) do not intersect; both may sell the seat. Any intersection rejects the later request | approved | FR-08; S2; BR-02 |
| BR-14 | Every reservation carries an explicit hold with a fixed expiry; expiry releases all held seats exactly once, safely, back to availability | approved (mechanism) | FR-09; NFR-03 |
| BR-15 | Default hold duration: 10 minutes from creation; a payment result verified after expiry cannot confirm — the booking cancels and seats release | approved 2026-12-04 (POL-03; interacts with the resolved G-02) | FR-09; Brief §9 P3 |

## 5. Booking and Mock Payment State Transitions

| ID | Rule | Status | Trace |
| --- | --- | --- | --- |
| BR-16 | States: pending payment → confirmed → cancelled, plus pending → cancelled; all transitions are server-controlled and visible to the owner and Admin. Journey-completed exit from confirmed (03-user-flows D3): no additional status — completion is tracked outside the three-state machine | approved (three-state machine); journey edge resolved with POL-06 2026-12-04 | FR-28; 03-user-flows D3 |
| BR-17 | Confirmation happens only on a server-side verified mock success, at most once; duplicate submissions and replays are no-ops | approved | FR-13; NFR-02, S3 |
| BR-18 | Mock failure or abandonment never confirms a booking. An explicit failure result keeps the hold and the pending booking intact so a retry can run while the hold is unexpired (BR-19); the hold is released only at expiry (abandonment, no result), on cancellation, or never after a confirmation. Every release is safe and happens at most once; reservation-conflict release is BR-12 | approved (amended 2026-12-04 to align with BR-19 retry) | FR-09, FR-12; NFR-03, S4 |
| BR-19 | Retry after a failed mock payment is allowed while the original hold is unexpired (new payment attempt, same booking, same expiry — no extension); an explicit failure leaves the hold and pending booking intact; a pending booking whose hold expires becomes cancelled, seats release, and the passenger rebooks | approved 2026-12-04 (G-02 resolved) | FR-13, FR-28; NFR-03 |
| BR-20 | A PDF ticket exists only for a confirmed booking and matches database records | approved | FR-14; NFR-06, S7 |
| BR-29 | A payment attempt is one mock payment operation against one pending booking; attempts may repeat while the hold is valid; each attempt yields exactly one result — success, failure, or abandonment — recorded in the booking's payment history | approved | FR-12, FR-29; BR-17 |
| BR-30 | Expiry/payment and cancellation/payment race outcomes: a result verified after hold expiry or after cancellation is ineffective — it cannot confirm; the booking stays cancelled (expiry cancels it per BR-19), seats are already released, and the result is recorded with no duplicate effect | approved (derivation of FR-28 server-controlled transitions) | FR-13, FR-28; NFR-03; BC-06, BC-18 |
| BR-31 | A payment result verified after scheduled departure cannot confirm; no ticket is issued for a departed journey | approved 2026-12-04 (POL-06) | FR-28; BC-19 |

## 6. Cancellation, Mock Refunds, and Idempotency

| ID | Rule | Status | Trace |
| --- | --- | --- | --- |
| BR-21 | The owner may cancel a pending or confirmed booking; Admin may apply an approved cancellation; effect: status → cancelled, seats released, action recorded with actor and timestamp; a duplicate cancellation request is a no-op | approved (mechanism) | FR-17, FR-33, FR-35 |
| BR-22 | Default refund tiers, measured from the server-recorded cancellation timestamp (Asia/Dhaka) to scheduled departure, half-open with no gaps or overlaps: ≥24 h → 100%; ≥3 h and <24 h → 50%; <3 h → 0%. Amount computed from the pricing snapshot (BR-07); refunds are mock — a refund amount recorded against the mock payment record, no money moves | approved 2026-12-04 (POL-01; edges and reference instants adopted by approval) | FR-17, FR-32, FR-35; Brief §9 P1 |
| BR-23 | Default: cancellation after departure is denied; no un-cancel (cancellation is final) | approved 2026-12-04 (POL-01, POL-06) | FR-28; Brief §9 P1, P6 |
| BR-32 | Unpaid cancellation: cancelling a pending-payment (unpaid) booking moves it to cancelled and releases seats, recorded with actor and timestamp; no refund is recorded because no successful payment exists; prior failed or abandoned attempt records remain unchanged in payment history; idempotent per BR-21 | approved | FR-17, FR-28, FR-29, FR-35 |

## 7. Passenger Data, Ownership, and Audit Policies

| ID | Rule | Status | Trace |
| --- | --- | --- | --- |
| BR-24 | Each booking has exactly one owning account — the creator; listed co-passengers are data with no access to the booking, tickets, or payment records | approved | FR-36; NFR-04, S5 |
| BR-25 | Owner views and cancels only own records; Admin views all booking and payment records and cancels per approved policy; Admin cannot create bookings or download ticket PDFs; Guests hold nothing | approved | FR-15, FR-20, FR-29, FR-37; 03-user-flows matrix |
| BR-26 | Default passenger data at booking: full name, age, contact phone — no identity documents in the MVP; booking and payment records retained 1 year after the journey, then deleted; logs carry record IDs only | approved 2026-12-04 (POL-05; retention aligns with POL-08) | FR-10; NFR-12; Brief §9 P5 |
| BR-27 | Audit events: every Admin action (catalog, inventory, cancellation) and every passenger cancellation is logged with actor, timestamp, action, and target record | approved | FR-21, FR-35; S8 |
| BR-28 | Default audit retention: 1 year; single-tier Admin — no second-approver requirement for catalog, inventory, or cancellation actions in the MVP | approved 2026-12-04 (POL-08; figures adopted by approval) | FR-21; Brief §9 P8 |

## 8. Boundary Cases

| # | Case | Rule | Expected outcome |
| --- | --- | --- | --- |
| BC-01 | Origin equals destination, or destination before origin | BR-03 | Ineligible; empty results |
| BC-02 | Same seat, two journeys meeting at a station — half-open intervals touch but do not intersect (BR-02) | BR-13 | Both allowed |
| BC-03 | 100 concurrent requests for the last seat-segment | BR-12 | Exactly 1 reservation success (hold), 0 oversells — reservation only; payment confirmation counted separately (BR-17, BC-07, S3) |
| BC-04 | Multi-passenger request, one seat contested | BR-12 | Zero seats reserved; no partial booking |
| BC-05 | Automatic selection with no seat free for the whole journey | BR-10 | No assignment; no hold created |
| BC-06 | Hold expires while a mock payment is still open | BR-15, BR-19, BR-30 | Confirmation rejected; seats released; expired pending booking → cancelled (POL-03 approved 2026-12-04; G-02 resolved) |
| BC-07 | Duplicate payment submission or replayed request | BR-17 | One booking, one mock charge (S3) |
| BC-08 | Retry after failed mock payment, hold still valid | BR-19 | New attempt against the same booking while the original hold is unexpired (G-02 resolved) |
| BC-09 | Cancellation of an already-cancelled booking | BR-21 | No additional effect (FR-35) |
| BC-10 | Cancellation attempt at or after departure | BR-23 | Denied (POL-06 approved 2026-12-04) |
| BC-11 | Seventh passenger added to one booking | BR-05 | Rejected before payment (POL-04 approved 2026-12-04) |
| BC-12 | Second active booking, same passenger, same train-date | BR-05 | Rejected while the first is active (POL-04 approved 2026-12-04) |
| BC-13 | Search on a non-operating date or before publication | BR-03, BR-04 | Empty results, no error |
| BC-14 | Co-passenger opens the booking link | BR-24 | Denied server-side (S5) |
| BC-15 | Admin requests a ticket PDF download | BR-25 | Denied (FR-37) |
| BC-16 | Catalog fare edited after a booking is confirmed | BR-07 | Snapshot: existing booking fare and any refund basis unchanged |
| BC-17 | Refund calculated after a fare edit | BR-07, BR-22 | Refund derived from the original snapshot, not the new fare (POL-01 approved 2026-12-04) |
| BC-18 | Payment result verified after the passenger cancelled the booking | BR-30 | Ineffective: no confirmation, no duplicate effect; booking stays cancelled |
| BC-19 | Payment result verified after scheduled departure | BR-31 | Rejected — no ticket for a departed journey (POL-06 approved 2026-12-04) |

## 9. Open Policies — Approved Defaults (approved 2026-12-04)

Every value below was approved as written in [decisions.md](decisions.md)
on 2026-12-04 (the POL-07 row was resolved earlier the same day). These
values were previously flagged as assumptions unsupported by an approved
requirement; the flags are now closed and the IDs remain as traces.

| Policy / gap | Approved default | Rules | Status |
| --- | --- | --- | --- |
| POL-01 cancellation and refund tiers | 100% / 50% / 0% by ≥24 h / 3–24 h / <3 h notice, off the pricing snapshot; mock refund recorded only | BR-22, BR-23 | approved 2026-12-04 |
| POL-02 fare rules | Flat per-class fare; no concessions or child pricing | BR-08 | approved 2026-12-04 |
| POL-03 seat-hold duration | 10-minute hold; post-expiry payment cannot confirm | BR-15 | approved 2026-12-04 |
| POL-04 booking limits | ≤6 passengers per booking; one active booking per passenger per train-date | BR-05, BR-11 | approved 2026-12-04 |
| POL-05 passenger identity data | Name, age, phone; retain 1 year after journey | BR-26 | approved 2026-12-04 |
| POL-06 no-show and late arrival | No cancellation after departure; journey completes; no no-show penalty in MVP | BR-16, BR-23, BR-31 | approved 2026-12-04 |
| POL-07 auth mechanism | Implementation decision, not a business rule — see decisions.md | — | resolved 2026-12-04 (Better Auth, database-backed sessions) |
| POL-08 admin limits and audit retention | 1-year audit retention; single-tier Admin, no second approval | BR-28 | approved 2026-12-04 |
| G-02 (03-user-flows §6) | Retry within hold; expired pending booking → cancelled, rebook | BR-19 | approved 2026-12-04 |
| Untracked: sales window | Close at departure (Asia/Dhaka) | BR-04 | approved 2026-12-04 (adopted with the batch) |
| Untracked: cancellation finality | No un-cancel in MVP | BR-23 | approved 2026-12-04 |
