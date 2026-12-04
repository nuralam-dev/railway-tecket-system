# Product Brief — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Revised — approved product scope, architecture, auth, and open policies (2026-12-04) |
| Date | 2026-12-04 (approvals noted in [decisions.md](decisions.md)) |
| Related | [Architecture](architecture.md), [Security](security.md), [Decisions](decisions.md), [Roadmap](roadmap.md) |

> Product scope below is approved and recorded in [decisions.md](decisions.md);
> the architecture baseline, auth mechanism, repository layout, API contract,
> test strategy, and all open policies (P1–P8) were approved 2026-12-04, and
> payments are mock only — no payment provider will be selected.

## 1. Problem

Booking a train ticket is a trust problem, not a search problem. Seats, fares,
and payment state must stay consistent under concurrency, and every change must
be attributable. Bangladesh passengers already expect login-gated booking,
coach-level seat choice, and a downloadable e-ticket. The gap to close is
transaction integrity: no oversold seats, server-authoritative fares, idempotent
retries, and clear after-sales rules — proven with simulated operators.

## 2. Approved Scope

**Market and data:** Bangladesh; multiple simulated railway operators; realistic
synthetic data (stations, trains, schedules, fares, seat layouts); English UI.

**Roles:** Guest (search and view only), Passenger (login required to book,
pay, manage bookings), Admin (catalog, inventory, bookings, audit).

**Booking flow:** search → compare → select trip → choose seats manually or
automatically → enter passenger details → mock payment → confirmed booking →
downloadable PDF ticket → view or cancel from the passenger dashboard.

**Inventory:** segment-based. Availability is evaluated per route segment
(boarding to alighting): overlapping trips cannot double-sell a seat;
non-overlapping segments may reuse it. Reservation stays an atomic
conditional write.

**Payments:** mock only — simulated success, failure, and abandonment; no
real provider, webhook, or credential. Confirmation still requires a
server-side verified payment result and idempotent processing.

**Dashboards:** passenger (bookings, tickets, profile) and admin (catalog,
inventory, bookings, audit). Out of scope: real payments, real operator
integration, native apps, loyalty or dynamic pricing, non-English UI, production guarantees.

## 3. Target Users

| Role | Needs | Priority |
| --- | --- | --- |
| Guest visitor | Search trains and fares without an account | P0 |
| Passenger | Login, manual/automatic seat selection, mock pay, PDF ticket, manage booking | P0 |
| Family or group booker | Multiple passengers, adjacent seats, one payment | P1 |
| Admin staff | Manage synthetic catalog, inventory, bookings, audit changes; support: find a booking, explain state, apply approved cancellation | P0 |

## 4. Objectives

1. Complete the guest-to-ticket journey end to end in the web app.
2. Never oversell a seat, including overlapping segments and expired holds.
3. Keep authorization, fares, and payment state server-authoritative.
4. Make idempotency real: retries and duplicate submits yield one booking.
5. Deliver dashboards and a valid PDF ticket for every confirmation.
6. Make every admin change attributable through an audit trail.

## 5. MVP Success Criteria

| # | Criterion | Test |
| --- | --- | --- |
| S1 | Zero oversells: N concurrent requests for the last seat of a segment produce exactly 1 confirmation | Automated concurrency test |
| S2 | A seat sold on one segment cannot be sold on any overlapping segment; non-overlapping segments pass | Inventory test matrix |
| S3 | Replaying the same idempotency key creates one booking and one mock charge | Replay test |
| S4 | Failed or abandoned mock payment leaves no confirmed booking; expired holds release the seat | Payment-path tests |
| S5 | Cross-user access to another passenger's booking is denied server-side (403/404) | Authorization negative tests |
| S6 | Manual seat choice is honored; automatic choice always picks a valid free seat; both leave identical inventory state | Seat-selection tests |
| S7 | Every confirmed booking produces a PDF with reference, trip, seat, passenger, and fare matching the database | PDF integrity check |
| S8 | Passenger dashboard shows only the owner's bookings; admin actions log actor and timestamp | Dashboard and audit tests |
| S9 | p95 search response ≤ 1.5 s on the synthetic dataset at agreed load | Load test |
| S10 | Core flows completable by keyboard alone; automated scan reports no critical issues | Keyboard pass and scan |

## 6. Existing Platforms — Bangladesh Research

Reviewed 2026-12-02; official pages and reputable reports only. No claim is
made about any real system's internal architecture.

| Platform | Verified observations | Lesson for this MVP |
| --- | --- | --- |
| Bangladesh Railway e-Ticketing [1] | Official portal: "search, select and pay" in three steps; tickets issued by CCSRTS; published terms define cancellation deductions by notice period | Login-gated booking and explicit refund tiers are the local baseline; refund policy must be decided, not improvised |
| Rail Sheba / Shohoz-operated channel [2] | Registration with ID details; coach seat-layout selection; card and MFS payment; PDF e-ticket emailed and downloadable | Manual seat choice from a coach layout and PDF download are expected features |
| Booking walkthrough (TBS) [3] | Registration with mobile verification; search by date, station, and class; manual or automatic seat selection; full payment before confirmation | Manual plus automatic selection matches local practice |
| Bangladesh Railway portal [4] | Official train and station information; east and west zone schedules | Synthetic catalog should mirror real station, train, and class structures |

## 7. Feasibility

- **Technical:** the approved stack fits; main risks are segment-based
  concurrency, payment-state simulation, and PDF generation, not the UI.
- **Data:** synthetic data removes the external-data dependency but must
  exercise segments, classes, and peak demand realistically.
- **Operational:** cancellation, refund, and no-show rules (§9) must be written before the booking flow is built.
- **Delivery:** Phase 0 is complete; no application code exists. The MVP is
  feasible now with simulated payments and operators; real integration is a
  later, separately approved phase.

## 8. Constraints

- Stack: Next.js, TypeScript, Tailwind CSS, ShadCN UI; Express.js,
  TypeScript; MongoDB; modular monolith baseline.
- Repository layout, package manager, API contract, and test strategy are
  approved in [decisions.md](decisions.md) (2026-12-04, alongside the
  architecture baseline and auth mechanism). Application code still starts
  only from the roadmap Phase 2 scaffold task; no commands or dependencies
  may be assumed before that task's approval.
- Server-side authentication, authorization, ownership, and validation are
  non-negotiable ([security.md](security.md)); permissions are guardrails,
  not a sandbox.

## 9. Assumptions and Open Policies

Assumptions: synthetic data stands in for operator data across the MVP;
simulated operators need no commercial settlement; modest load suits a single
modular deployment (S9); English-only UI is acceptable. Policies
(P1–P8; all resolved 2026-12-04 — P7 via Better Auth, the rest approved with
the recommended defaults recorded in 04 §9 and
[decisions.md](decisions.md)):

| ID | Policy | Needed by |
| --- | --- | --- |
| P1 | Cancellation and refund tiers (the real portal publishes notice-based deductions) | Before cancellation flow |
| P2 | Fare rules: classes, concessions, child and group pricing | Before fare calculation |
| P3 | Seat-hold duration and expiry behavior | Before inventory build |
| P4 | Booking limits per passenger and duplicate-booking rules | Before booking flow |
| P5 | Passenger identity data required at booking, and its retention | Before auth design |
| P6 | No-show and late-arrival handling | Before ticket design |
| P7 | Auth mechanism: session vs token, password storage, recovery — resolved: Better Auth, database-backed sessions | Resolved 2026-12-04 |
| P8 | Admin approval limits and audit retention | Before admin build |

## 10. Next Steps

1. Write requirements: a functional list traced to S1–S10 and P1–P8.
2. Define user flows: guest search, passenger booking (manual and automatic seat selection), mock payment, PDF ticket, cancellation, admin.
3. Define business rules: segment inventory, fare calculation, hold expiry, idempotency, authorization matrix, refund tiers.
4. Design architecture: module boundaries, API contract, data model, auth mechanism, recorded in [decisions.md](decisions.md) before scaffold.
5. Add these tasks to the roadmap and verify each with evidence.

## Sources (accessed 2026-12-02)

1. Bangladesh Railway E-Ticketing Service — <https://eticket.railway.gov.bd/> and <https://eticket.railway.gov.bd/terms-and-conditions>:
   "search, select and pay" portal description, CCSRTS tickets, cancellation deductions.
2. The Daily Star — "Railway launches app to provide online ticketing services": <https://thedailystar.net/news/bangladesh/transport/news/railway-launches-app-provide-online-ticketing-services-3053571>:
   coach seat-layout selection, card and MFS payment, downloadable PDF ticket.
3. The Business Standard — "Step-by-step guide to book train tickets online": <https://www.tbsnews.net/bangladesh/step-step-guide-book-train-tickets-online-391406>:
   mobile-verified registration, manual or automatic seat selection, pay in full.
4. Bangladesh Railway — <https://railway.gov.bd/>: official train and station
   information and east and west zone schedules.
