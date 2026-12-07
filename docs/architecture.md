# Architecture

> [05-architecture.md](05-architecture.md) is the canonical detailed
> architecture specification (boundaries, AD decisions, diagrams). This
> file keeps the approved baseline summary, consistency rules, and change
> process; it does not duplicate the detailed design. Baseline and auth
> approvals are recorded in [decisions.md](decisions.md).

**Status:** approved 2026-12-04 (modular monolith; transaction-capable
MongoDB). No application code exists yet. Detailed architecture decisions
take effect when recorded as `accepted` in [decisions.md](decisions.md);
the auth mechanism is Better Auth with database-backed sessions (POL-07
resolved). Payments are mock-only for the MVP per the approved product
scope.

## Shape

A modular monolith is the stack baseline. The detailed architecture below is
proposed: one Express API deployment with explicit internal modules, one
Next.js client, and one MongoDB database. The client renders UI and calls the
API; it is never authoritative for identity, ownership, fares, inventory, or
payment state.

## Planned Modules

| Module        | Responsibility                                                        |
| ------------- | --------------------------------------------------------------------- |
| Identity      | Registration, login, sessions/tokens, roles, ownership checks          |
| Catalog       | Stations, trains, routes, schedules, seat classes                      |
| Inventory     | Seat availability, holds, atomic reservation and release               |
| Booking       | Booking lifecycle, passenger details, fare calculation, cancellation, PDF ticketing |
| Payment       | Mock payment flow, server-side verification, idempotency, failure paths |
| Audit log     | Cross-cutting: written by every module, read by Admin                  |

Modules may share contracts and infrastructure, but must not import another
module's internals. Cross-module effects go through a module's public service
interface.

## Consistency Rules

- Seat reservation must be a single atomic conditional write (unique index or
  transaction), never a read-then-write check; multi-document steps (for
  example binding a hold to a booking) use a transaction-capable MongoDB
  (replica set).
- A seat hold has an explicit expiry and is released safely on failure.
- Booking and payment operations accept idempotency keys; retries and duplicate
  requests must not create duplicate bookings or charges.
- Fare is recomputed server-side from persisted trip and seat data.
- Payment confirmation requires server-side verification of amount, currency,
  reference, and payment status; no real provider is involved in the MVP.

## Approval Status

| Decision              | Status              | Notes                                                     |
| --------------------- | ------------------- | --------------------------------------------------------- |
| Architecture baseline | Approved 2026-12-04 | Modular monolith; module boundaries; API contract canonical |
| Auth mechanism        | Approved 2026-12-04 | Better Auth, database-backed sessions (POL-07)            |
| Mock payment design   | Approved 2026-12-04 | Mock-only flow; retry within hold; refund tiers per POL-01 |

## Open Decisions

Approved 2026-12-04 (see [decisions.md](decisions.md)): repository layout
(`client/`, `server/`, `docs/` + npm), API contract (`/api/v1`,
`openapi.yaml` canonical, separate types + Zod), seat-hold duration
(10 minutes, lazy cleanup), and test strategy (Vitest + real local
replica-set MongoDB). Still open:

- Rate-limit thresholds — no NFR value exists (08-security.md §6).
- Booking-reference format — openapi marks it [OPEN].
- Product name and brand assets; concrete PDF library selection.

Resolved 2026-12-07: collection naming — Better Auth native
`user`/`session`/`account`/`verification` (decisions.md).

## Change Process

Architecture changes require an entry in [decisions.md](decisions.md) and an
update to this file before code is written. Auth and payment changes require
explicit approval recorded in the decisions log.
