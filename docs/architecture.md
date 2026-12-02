# Architecture

**Status:** proposed. No application code exists yet. Confirm open decisions
before scaffolding.

## Shape

A modular monolith: one Express API deployment with explicit internal modules,
one Next.js client, and one MongoDB database. The client renders UI and calls
the API; it is never authoritative for identity, ownership, fares, inventory,
or payment state.

## Planned Modules

| Module        | Responsibility                                                        |
| ------------- | --------------------------------------------------------------------- |
| Auth          | Registration, login, sessions/tokens, roles, ownership checks          |
| Catalog       | Stations, trains, routes, schedules, seat classes                      |
| Inventory     | Seat availability, holds, atomic reservation and release               |
| Bookings      | Booking lifecycle, passenger details, fare calculation, cancellation   |
| Payments      | Payment intent, provider verification, webhook handling, refunds       |

Modules may share contracts and infrastructure, but must not import another
module's internals. Cross-module effects go through a module's public service
interface.

## Consistency Rules

- Seat reservation must be a single atomic conditional write (unique index or
  transaction), never a read-then-write check.
- A seat hold has an explicit expiry and is released safely on failure.
- Booking and payment operations accept idempotency keys; retries and duplicate
  requests must not create duplicate bookings or charges.
- Fare is recomputed server-side from persisted trip and seat data.
- Payment confirmation requires server-side verification of amount, currency,
  reference, and provider status.

## Open Decisions

Resolve and record these before implementation:

- Repository layout (single package vs. workspace packages) and package manager.
- API contract style and shared type strategy.
- Auth mechanism and session/token storage.
- Payment provider and webhook verification approach.
- Seat-hold duration and cleanup strategy.
- Test strategy and required local services (for example, MongoDB).

## Change Process

Architecture changes require an entry in [decisions.md](decisions.md) and an
update to this file before code is written.
