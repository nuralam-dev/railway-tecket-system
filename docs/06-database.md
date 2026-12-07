# Data Model — Railway Ticket Booking System

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status       | Draft — proposed; architecture baseline approved 2026-12-04; open policies and decisions Open items approved 2026-12-04 (rows below carry the approval per item)                                                                    |
| Date         | 2026-12-03                                                                                                                                                                                                                         |
| Derived from | [05-architecture.md](05-architecture.md) (AD-01–AD-12), [04-business-rules.md](04-business-rules.md), [02-requirements.md](02-requirements.md), [decisions.md](decisions.md), [architecture.md](architecture.md) consistency rules |
| Related      | [03-user-flows.md](03-user-flows.md), [Security](security.md), [Roadmap](roadmap.md)                                                                                                                                               |

Scope: data-model design — collections, fields, BSON types, relationships,
validation, indexes and unique constraints, transaction boundaries, and
integrity invariants. Requirement text lives in [02-requirements.md](02-requirements.md),
rules in [04-business-rules.md](04-business-rules.md), module boundaries and
flows in [05-architecture.md](05-architecture.md); none is restated here —
only cited. 05 explicitly excluded data schemas; this document fills that
gap and does not override 05 (05 remains the canonical architecture
specification). Excluded: queries, migrations, ORM/schema code, and any
application code.

ID scheme: **DM** = data-model decision, **INV** = integrity invariant,
**T** = transaction boundary. Status: **baseline** (approved stack),
**approved derivation** (follows from an accepted decision), **proposed**
(design choice awaiting its build). Policy values (POL-01–POL-06, POL-08,
BR-04, BR-07) were approved 2026-12-04 in [decisions.md](decisions.md);
remaining open items are listed in §13.

## 1. Conventions

| Item                     | Convention                                                                                                                             | Status / Trace                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Identifiers              | BSON `ObjectId` for `_id`; cross-collection references store `ObjectId`                                                                | baseline (MongoDB stack, Brief §8)                                                     |
| Public booking reference | Human-readable `String` on bookings, unique index, allocated at creation; shown on the PDF                                             | proposed — format still open (openapi marks it [OPEN]); FR-14, S7                                    |
| Money                    | `Int32` whole BDT plus `currency` enum `"BDT"`                                                                                         | approved derivation (BDT decision); whole-BDT granularity approved (POL-02, 2026-12-04); FR-31, BR-08 |
| Time                     | BSON `Date` instants stored in UTC; all rendering in Asia/Dhaka; calendar dates (`serviceDate`) are `String` `YYYY-MM-DD` (Asia/Dhaka day, not an instant)                                                                        | values approved (Currency/timezone decision, FR-32); UTC-storage detail proposed       |
| Text                     | Trimmed `String` with `maxLength` validation; phone stored as `String` (preserves `+880`/leading zeros)                                | proposed; field list approved with POL-05 2026-12-04 (name, age, phone)                                                    |
| Validation               | Per-collection JSON Schema validators (required fields, enums, lengths) as defense-in-depth; API-boundary validation remains mandatory | baseline ([security.md](security.md) Input and Output)                                 |
| Deletion                 | Hard delete via retention purge; no soft-delete requirement is approved                                                                | proposed; retention approved 2026-12-04 (1 year, POL-05/POL-08)                                             |

## 2. Collections Overview

| Collection         | Purpose                                                 | Module (AD-02)        | Trace                                                       |
| ------------------ | ------------------------------------------------------- | --------------------- | ----------------------------------------------------------- |
| `user`            | Accounts and roles                                      | Identity              | FR-02, FR-03                                                |
| `session`         | Server-side session records                             | Identity              | approved POL-07 (Better Auth)                                      |
| `account`         | Login credentials per provider (Better Auth native: `credential` + password hash) | Identity              | DM-14; AD-07                                                |
| `verification`    | Better Auth verification tokens (reserved; unused until reset flows land) | Identity              | AD-07                                                        |
| `login_throttles` | Hybrid account/client and aggregate failure counters; HMAC keys, atomic leases, expiry | Identity | SEC-06; hybrid login policy approved 2026-12-08 |
| `operators`        | Simulated operators                                     | Catalog               | FR-05, FR-23                                                |
| `stations`         | Station registry                                        | Catalog               | FR-05, FR-24                                                |
| `routes`           | Origin/destination plus ordered stops                   | Catalog               | FR-24, BR-02                                                |
| `trains`           | Trains per operator                                     | Catalog               | FR-05, FR-25                                                |
| `schedules`        | Train × route × service date; unit of journey inventory | Catalog               | FR-04, FR-08                                                |
| `coaches`          | Coaches per train with seat class                       | Catalog               | FR-25, FR-26                                                |
| `seats`            | Seat instances per coach                                | Catalog               | FR-06, FR-07, FR-26                                         |
| `fares`            | Per-trip class fares                                    | Catalog               | FR-11, BR-06, BR-08 (POL-02 approved 2026-12-04)                        |
| `seat_inventory`   | Per-schedule, per-seat occupancy intervals              | Inventory             | FR-08, FR-09, BR-13                                         |
| `holds`            | Reservation holds with explicit expiry                  | Inventory             | BR-14, BR-15, BR-18                                         |
| `bookings`         | Lifecycle, passengers, fare snapshot                    | Booking               | FR-10, FR-14, FR-28                                         |
| `payment_attempts` | Mock attempts plus refund record                        | Payment               | FR-12, FR-29, BR-29                                         |
| `audit_events`     | Append-only audit trail                                 | Audit (cross-cutting) | FR-21, BR-27                                                |
| `idempotency_keys` | Request dedup records                                   | cross-cutting         | FR-13, NFR-02 (storage approved 2026-12-04 — DM-13 `idempotency_keys`) |

## 3. Entity-Relationship Diagram

```mermaid
erDiagram
    user ||--o{ bookings : owns
    user ||--o{ session : "has (database-backed)"
    user ||--o{ audit_events : "acts as actor"
    bookings |o--|| holds : "each booking has exactly one hold"
    bookings ||--o{ payment_attempts : "has attempts"
    bookings }o--|| schedules : "books on"
    bookings ||--o{ audit_events : "is target of"
    schedules }o--|| trains : "runs"
    trains }o--|| operators : "belongs to"
    trains }o--|| routes : "follows"
    trains ||--o{ coaches : "contains"
    coaches ||--o{ seats : "has"
    trains ||--o{ fares : "prices (POL-02 approved 2026-12-04)"
    routes ||--o{ fares : "prices (POL-02 approved 2026-12-04)"
    routes }o--o{ stations : "ordered stops (seq)"
    schedules ||--o{ seat_inventory : "per-seat occupancy"
    seats ||--o{ seat_inventory : "per-schedule"
    holds }o--|| schedules : "reserves on"
```

Relationships only; fields, validation, and approved policy values follow.
Refunds embed inside `payment_attempts`; audit targets are polymorphic
(`targetType` + `targetId`), so every auditable collection also relates to
`audit_events`.

## 4. Catalog: Multi-Operator, Ordered Stops, Journey Inventory

The catalog is multi-operator: every train references an operator and
search spans operators in one result set (Product-scope and Unified-search
decisions; FR-04, FR-05). A route owns an ordered stop list; sequence
numbers define segments, and a journey is the half-open interval
`[boardSeq, alightSeq)` (BR-02, BR-13). A schedule — train × route ×
service date — is the unit of journey inventory: all occupancy and holds
key off `scheduleId` (Segment-inventory decision). Search and filters are
ordinary indexed queries; no search engine (05 §7).

| DM    | Decision                                                                                                                                                  | Status                                  | Trace                                                         |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| DM-01 | Catalog split into `operators`, `stations`, `routes`, `trains`, `schedules`, `coaches`, `seats`, `fares`, each referencing `ObjectId`s across collections | approved derivation                     | FR-05, FR-23–FR-26; Decisions: Product scope, Scope additions |
| DM-02 | Ordered stops embedded in `routes` as `stops[]` with distinct `seq`; segments derived from `seq`, never stored twice                                      | proposed (shape)                        | FR-24; BR-02                                                  |
| DM-03 | `schedules` is the inventory scope; occupancy, holds, and bookings all reference `scheduleId`; `stopTimes[]` ({`seq`, `arrivalAt`, `departureAt`}) carries per-stop times for search display and the `journey.departureAt` snapshot                                                             | approved derivation                     | FR-04, FR-08; Decisions: Segment inventory                    |
| DM-04 | `fares` as a separate collection, flat amount per class per trip                                                                                          | proposed — scope and key per POL-02 (approved 2026-12-04) | FR-11, BR-06, BR-08                                           |

Required fields, validation, and key indexes:

| Collection  | Required fields (BSON type)                                                                                  | Validation / notes                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `operators` | `code` (String), `name` (String)                                                                             | `code` unique, `maxLength`                                                                                            |
| `stations`  | `code` (String), `name` (String)                                                                             | `code` unique, `maxLength`                                                                                            |
| `routes`    | `operatorId` (ObjectId), `code` (String), `stops[]` ({`seq` Int32, `stationId` ObjectId})                    | `stops` min 2 items; `seq` strictly increasing and distinct                                                           |
| `trains`    | `operatorId` (ObjectId), `number` (String), `name` (String)                                                  | unique (`operatorId`, `number`)                                                                                       |
| `schedules` | `trainId` (ObjectId), `routeId` (ObjectId), `serviceDate` (String `YYYY-MM-DD`), `departureAt` (Date), `publishedAt` (Date), `stopTimes[]` ({`seq` Int32, `arrivalAt` Date, `departureAt` Date}) | unique (`trainId`, `routeId`, `serviceDate`); `stopTimes` min 2 items, `seq` distinct and aligned to the route's stops; sales window app-enforced from `departureAt` (BR-04 approved 2026-12-04) |
| `coaches`   | `trainId` (ObjectId), `code` (String), `seatClass` (String)                                                  | unique (`trainId`, `code`)                                                                                            |
| `seats`     | `coachId` (ObjectId), `label` (String), `row` (Int32), `position` (`window`\|`aisle`\|`middle`)              | unique (`coachId`, `label`); layout managed per FR-26                                                                 |
| `fares`     | `trainId` (ObjectId), `routeId` (ObjectId), `seatClass` (String), `amountBdt` (Int32)                        | unique (`trainId`, `routeId`, `seatClass`); POL-02 approved 2026-12-04                                                            |

Published-catalog protection: a `publishedAt` schedule pins its `trainId`,
`routeId`, `serviceDate`, and `stopTimes`; catalog documents referenced by a
published schedule or by existing bookings (routes, trains, coaches, seats)
are never hard-deleted or rewritten in ways that break those references —
enforced in application logic (MongoDB has no foreign keys). Fare edits never
affect existing bookings because they hold a `fareSnapshot` (BR-07, BC-16,
BC-17).

## 5. Inventory: Segment Conflicts, Atomic Reservations, Hold Expiry

| DM    | Decision                                                                                                                                                                                                                                                                                                                                           | Status                                                                                | Trace                                                                                |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| DM-05 | `seat_inventory`: one document per (`scheduleId`, `seatId`) with denormalized `coachId` (ObjectId, copied from `seats`) holding an embedded `occupancy[]` of intervals ({`holdId`, `bookingId`\|null, `board` Int32, `alight` Int32, `state` `held`\|`booked`, `expiresAt`?}); one conditional update on that document (a) purges expired `held` intervals, (b) rejects if any remaining live interval overlaps the request under the half-open rule, (c) appends — never read-then-write. A live interval is `booked`, or `held` with `expiresAt` in the future; occupancy stays `held` from hold creation through pending payment and becomes `booked` only in the confirming transaction (T3) | approved derivation for the atomic conditional write; document shape proposed         | FR-08, FR-09; BR-13, BR-14, BR-17; Decisions: Segment inventory; architecture.md Consistency Rules |
| DM-06 | `holds`: one document per hold (`scheduleId`, `ownerId`, `seats[]` ({`seatId`, `coachId`, `board`, `alight`}), `status` `active`\|`bound`\|`released`, `expiresAt`, `bookingId`\|null, `createdAt` Date); lazy expiry checks `expiresAt` on access; release is a conditional status transition, exactly once. On confirmation (T3) the hold stays `bound` as the booking's historical binding; `released` always means seats were freed (T4/T5/T6). Hold expiry is never a TTL index — TTL deletes whole documents, bypassing the exactly-once status transition and orphaning the binding record; `expiresAt` is a data value only                                                                                                    | approved derivation (expiry mechanism); lazy-only cleanup approved 2026-12-04 (POL-03) | BR-14, BR-15, BR-18; 05 §5                                                           |
| DM-07 | Multi-passenger reservation updates N `seat_inventory` documents in one transaction (T1): all-or-nothing                                                                                                                                                                                                                                           | approved derivation                                                                   | BR-11, BR-12; NFR-15, BC-04; Decisions: Atomic multi-passenger; AD-11                |
| DM-08 | Binding a hold to a booking is one transaction (T2): booking insert + hold `active→bound`; occupancy stays `held` — never `booked` — until a server-verified success confirms the booking (T3 books charge, booking, and inventory together)                                                                                                                                                                                                                                | proposed — follows 05 §5; baseline approved 2026-12-04                                            | 05 §5; AD-11                                                                         |

Notes:

- A unique index cannot express interval overlap; uniqueness of
  (`scheduleId`, `seatId`) gives one document per seat-schedule, while
  overlap rejection is enforced by the conditional write inside T1
  (INV-01). Architecture allows "unique index or transaction"; this model
  uses both — unique key for identity, transaction for multi-seat atomicity
  on transaction-capable MongoDB (AD-11, AD-12).
- Orphan holds (selection never bound to a booking) are released by the
  lazy expiry check on next access; the booking-side disposition of an
  expired pending booking is G-02: `cancelled` (resolved 2026-12-04).
- Availability for a seat-schedule is "no live interval overlaps the
  request": expired `held` intervals are purged by the same conditional
  write (DM-05), so they never block a seat (lazy expiry, POL-03 approved 2026-12-04).
- Explicit failure closes the attempt with `failure` but keeps the hold and
  the pending booking (BR-18 amended 2026-12-04); a retry opens a new
  attempt against the same booking while the original hold is unexpired
  (BR-19, BC-08 approved); the hold releases at expiry in T4 (booking →
  `cancelled`, BR-30) or on cancellation in T5 — never on failure alone.
- Hold duration is a data value (`expiresAt`), not schema shape: default
  10 minutes (POL-03 approved 2026-12-04).

## 6. Bookings, Fare Snapshots, Payments, Refunds, Audit

| DM    | Decision                                                                                                                                                                                                                                                           | Status                                                                    | Trace                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| DM-09 | `bookings`: ({`reference` String, `ownerId`, `scheduleId`, `trainId`, `routeId`, `journey` {`board` Int32, `alight` Int32, `serviceDate` String `YYYY-MM-DD`, `departureAt` Date snapshot}, `passengers[]`, `status` enum `pending_payment`\|`confirmed`\|`cancelled`, `holdId`, `cancellation` {\|null `actorId`, `actorRole`, `at`}, `createdAt` Date, `purgeAt`\|null)                         | approved derivation                                                       | FR-10, FR-14, FR-28, FR-35; BR-16; Decisions: Scope additions, Multi-passenger |
| DM-10 | `fareSnapshot` embedded in the booking ({`currency`, `seatClass`, `perPassengerBdt`, `totalBdt`, `capturedAt`, `sourceFareId`}); immutable once created                                                                                                            | proposed — snapshot semantics approved 2026-12-04 (BR-07)   | FR-11; BR-06, BR-07; BC-16, BC-17                                       |
| DM-11 | `payment_attempts` separate collection: ({`bookingId`, `attemptSeq` Int32, `result` `null`\|`success`\|`failure`\|`abandonment` (`null` = open), `amountBdt`, `currency`, `mockReference`, `createdAt`, `recordedAt`, `verifiedAt`\|null, `refund`\|null, `lateResult` {\|null `outcome`, `recordedAt`}, `purgeAt`}); write paths — inserted with `result: null` when the mock operation starts; closed exactly once (`success` by T3, `failure` by T6, `abandonment` by T4 when expiry finds it open); a further outcome for a closed attempt is stored in `lateResult`; an outcome arriving when the booking is no longer `pending_payment` records as the single `result` but cannot confirm; server-owned results | approved derivation (mock-payments decision); refund tiers POL-01 approved 2026-12-04; late-result shape proposed | FR-12, FR-13, FR-29; BR-22, BR-29, BR-30, BR-32; AD-09                  |
| DM-12 | `audit_events` append-only: ({`actorId`, `actorRole`, `action`, `targetType`, `targetId`, `at`, `recordIds[]`}); record IDs only, no passenger PII                                                                                                                 | approved derivation (append-only); retention POL-08 approved 2026-12-04               | FR-21; BR-26, BR-27, BR-28                                              |
| DM-13 | `idempotency_keys`: ({`scope` String — one value per idempotent mutating operation, `key` String — client-supplied idempotency key, `ownerId`\|null, `requestFingerprint` String — hash of the normalized request, `response` {\|null `httpStatus` Int32, `recordId` ObjectId\|null, `at` Date}, `createdAt`, `expiresAt`}), unique (`scope`, `key`), TTL `expiresAt`; same key + matching fingerprint replays the stored `response` without re-executing; same key + different fingerprint is rejected, never executed                                                                                                                                                          | approved 2026-12-04 — storage in `idempotency_keys` (MongoDB, API contract decided) | FR-13; NFR-02, NFR-04; S3                                                       |

Shape notes:

- `passengers[]`: min 1 item; max 6 (POL-04 approved 2026-12-04, BR-05);
  each entry carries `seatId` plus fields per POL-05 (approved: `name`,
  `age` Int32, `phone` String). Co-passengers are data, never accounts
  (BR-24).
- Bookings top level: `reference` (unique; format still open — openapi
  marks it [OPEN]), `ownerId`, `scheduleId`, `trainId`, `routeId` (denormalized for
  dashboard and history reads), `createdAt`, `purgeAt` (`null` until
  journey end, then journey end + 1 year, per POL-05 approved 2026-12-04).
- `journey.departureAt` snapshots the scheduled departure at creation so
  refund-tier and post-departure checks have a stable reference
  (BR-22 and BR-31 approved with POL-01/POL-06, 2026-12-04).
- `refund` subdoc ({`amountBdt`, `percent` Int32, `refundAt`,
  `basisCancellationAt`}) is written only against a `success` attempt
  (BR-22, POL-01 approved 2026-12-04); unpaid cancellation records no refund and
  leaves prior attempts unchanged (BR-32).
- Status transitions are server-set only (FR-28); the confirm/expiry race
  resolves to exactly one winner through conditional state transitions
  (T3 vs T4), with T6 competing only on the attempt's `result`: the loser
  matches zero documents and writes nothing (BR-30, AD-09), and any outcome
  that still arrives is recorded per DM-11 (`result` or `lateResult`) with
  no effect (BC-06, BC-18).
- Retries: each new attempt takes the next `attemptSeq`; duplicate
  submissions replay through `idempotency_keys` (stored response, no
  re-execution); a failed attempt may retry while the original hold is
  unexpired — same booking, same expiry, no extension (BR-19, BC-08
  approved 2026-12-04).

## 7. Authentication Data, Ownership, and Retention

| DM    | Decision                                                                                                                                                                                                                 | Status                                                          | Trace                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| DM-14 | Better Auth native split: `user` ({`email` String unique, `name`, `emailVerified` Boolean, `role` `passenger`\|`admin`, `status` `active`\|`disabled`, `createdAt`, `updatedAt`}) holds identity and role; the password hash lives in `account` ({`providerId: "credential"`, `password` String, `userId`, `accountId`}) via the library's memory-hard KDF — no `passwordHash` on `user`. `role`/`status` are server-set defaults only (registration always creates `passenger`/`active`; the auth API cannot update them). No `guest` role — Guest is unauthenticated: no `user` document and no session until registration (BR-25). Synced to the running schema 2026-12-07 | approved (roles decision; POL-07 resolved 2026-12-04: Better Auth; native schema approved 2026-12-07) | FR-02, FR-03; AD-07                                                                           |
| DM-15 | `session` holds database-backed session records per POL-07 (Better Auth native): ({`userId`, `token` unique, `expiresAt`, `createdAt`, `updatedAt`, `ipAddress`, `userAgent`} + TTL `expireAfterSeconds: 0` on `expiresAt`, verified 2026-12-07); guests never receive a session (BR-25)                                                                    | approved (POL-07: Better Auth, database-backed sessions)                          | FR-22; AD-07; decisions: Better Auth with database-backed sessions                                               |
| DM-16 | Ownership: `bookings.ownerId` references exactly one account; co-passengers are embedded data with no user records and no references from `user`; Admin read-all is application-enforced, not encoded in the data model | approved derivation                                             | FR-36, FR-37; BR-24, BR-25; Decisions: Single booking owner, Admin permission boundary; AD-08 |

Retention:

| Data                           | Retention                                | Mechanism                  | Status                          |
| ------------------------------ | ---------------------------------------- | -------------------------- | ------------------------------- |
| `bookings`, `payment_attempts` | 1 year after journey end                 | `purgeAt` Date + TTL index | approved 2026-12-04 (POL-05, BR-26)          |
| `audit_events`                 | 1 year (default)                         | `purgeAt` Date + TTL index | approved 2026-12-04 (POL-08, BR-28)          |
| `session`                     | Session lifetime                         | TTL `expiresAt`            | approved (POL-07: Better Auth)                  |
| `login_throttles`              | Failure window/cooldown plus 60-second lease cleanup margin | TTL `purgeAt`; access-time expiry is authoritative | approved 2026-12-08 hybrid policy |
| `idempotency_keys`             | Retry window; must exceed hold duration  | TTL `expiresAt`            | proposed; window ≥ hold duration (POL-03 approved 2026-12-04) |
| `user`                        | Not specified by any requirement or rule | —                          | unresolved — see §13            |
| `holds`                         | Not specified; released holds kept until a retention rule exists  | — (lazy release; never TTL, DM-06) | deferred — purge deferred (decisions.md)            |

Guests own no account/business records: browsing creates no `user` document
until registration (BR-25). Failed anonymous login can create pseudonymous
security counters, without revealing whether an account exists.
Logs and audit records carry record IDs only, never
passwords, tokens, or passenger fields (BR-26; security.md Logging).

Identity security counters (`login_throttles`, approved 2026-12-08): `_id`
is a domain-separated HMAC of normalized email, or account key plus the
verified server-issued client nonce; `accountKey` links only opaque keys.
`kind` is `account`/`pair`; `failures` is numeric; `windowEndsAt`,
`cooldownUntil` and `purgeAt` are BSON Dates. `leases` is a bounded array
of up to five `{id, expiresAt}` verification reservations. There are no
plaintext identifiers or passwords. Unique `_id` gates admission; native
Mongo transactions update pair/aggregate completion once. Expired leases,
windows and cooldowns are checked on access; TTL is storage cleanup only.

TTL discipline: the TTL indexes above delete only retention-expired
documents (`purgeAt` or `expiresAt`); hold expiry is never a TTL index
(DM-06), and `purgeAt: null` (journey not ended) is ignored by TTL.

## 8. Indexes and Unique Constraints

| Collection              | Index / constraint                                                      | Type                                                             | Trace / status                        |
| ----------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------- |
| `user`                 | `email`                                                                 | unique                                                           | approved (POL-07: Better Auth)             |
| `session`              | `expiresAt`                                                             | TTL                                                              | approved (POL-07: Better Auth)                        |
| `login_throttles`      | `_id` (implicit unique); `purgeAt` | unique key admission; TTL `expireAfterSeconds: 0` | approved hybrid policy 2026-12-08 |
| `operators`, `stations` | `code`                                                                  | unique                                                           | FR-05                                 |
| `routes`                | (`operatorId`, `code`)                                                  | unique                                                           | FR-23, FR-24                          |
| `routes`                | (`_id`, `stops.seq`)                                                | unique multikey — distinct `seq` within a route (`_id` is the route identity; schema has no `routeId` field)                         | FR-24, BR-02                          |
| `routes`                | `stops.stationId`                                                       | multikey index — station-to-route lookup for search              | FR-04, FR-24                          |
| `trains`                | (`operatorId`, `number`)                                                | unique                                                           | FR-05                                 |
| `schedules`             | (`trainId`, `routeId`, `serviceDate`)                                   | unique                                                           | FR-04                                 |
| `schedules`             | (`routeId`, `serviceDate`)                                              | index — search                                                   | FR-04, FR-27                          |
| `coaches`               | (`trainId`, `code`)                                                     | unique                                                           | FR-25                                 |
| `seats`                 | (`coachId`, `label`)                                                    | unique                                                           | FR-06, FR-26                          |
| `fares`                 | (`trainId`, `routeId`, `seatClass`)                                     | unique                                                           | POL-02 approved 2026-12-04                        |
| `seat_inventory`        | (`scheduleId`, `seatId`)                                                | unique — one doc per seat-schedule                               | FR-08, NFR-01                         |
| `seat_inventory`        | `scheduleId`                                                            | index — availability reads                                       | FR-08                                 |
| `holds`                 | (`status`, `expiresAt`)                                                 | index — expiry checks                                            | BR-14, BR-18                          |
| `holds`                 | (`ownerId`, `scheduleId`) where `status=active`                         | partial unique — one active hold per owner per schedule          | POL-04 approved 2026-12-04 (BR-05)                |
| `bookings`              | `reference`                                                             | unique                                                           | FR-14, S7                             |
| `bookings`              | (`ownerId`, `createdAt`)                                                | index — dashboard                                                | FR-15                                 |
| `bookings`              | (`scheduleId`, `status`)                                                | index — inventory/admin views                                    | FR-19, FR-20                          |
| `bookings`              | (`ownerId`, `scheduleId`) where `status ∈ {pending_payment, confirmed}` | partial unique — one active booking per owner per schedule (BR-05 per-passenger-per-train-date at schedule granularity) | POL-04 approved 2026-12-04 (BR-05)                |
| `bookings`              | `purgeAt`                                                               | TTL                                                              | POL-05 approved 2026-12-04                        |
| `payment_attempts`      | (`bookingId`, `attemptSeq`)                                             | unique — one record per attempt                                  | BR-29, NFR-02                         |
| `payment_attempts`      | `bookingId`                                                             | index — payment history                                          | FR-29                                 |
| `payment_attempts`      | `purgeAt`                                                               | TTL                                                              | POL-05 approved 2026-12-04                        |
| `payment_attempts`      | (`bookingId`) where `result=success`                                    | partial unique — one accepted charge per booking                 | BR-17, BR-30; INV-04                  |
| `audit_events`          | (`targetType`, `targetId`), (`actorId`, `at`)                           | index                                                            | FR-21, FR-35                          |
| `audit_events`          | `purgeAt`                                                               | TTL                                                              | POL-08 approved 2026-12-04                        |
| `idempotency_keys`      | (`scope`, `key`)                                                        | unique                                                           | FR-13; storage approved 2026-12-04 (`idempotency_keys`) |
| `idempotency_keys`      | `expiresAt`                                                             | TTL                                                              | FR-13                                 |

Interval overlap cannot be a unique index; it is enforced by the
conditional write inside T1 (INV-01). Uniqueness and TTL values above are
design targets; policy rows were approved 2026-12-04 (§13).
TTL indexes ignore `null`/missing values, so `purgeAt: null` documents are
retained until retention sets the date, and no TTL is ever placed on
`holds.expiresAt` (DM-06).

## 9. Transaction Boundaries

All multi-document transactions require transaction-capable MongoDB
(AD-11, AD-12); single-document conditional updates cover idempotent state
flips without a transaction.

| ID  | Transaction (documents touched)                                                                                                          | Guarantee                                                                | Trace                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------- |
| T1  | Hold creation: `holds` insert + N `seat_inventory` conditional updates                                                                   | All-or-nothing multi-passenger hold; conflict on any seat reserves none  | BR-11, BR-12; NFR-15, BC-04; AD-11        |
| T2  | Hold→booking binding: `bookings` insert + `holds` `active→bound` (occupancy unchanged — stays `held`)                                               | A pending booking never exists without held seats; seats stay `held` through payment                        | 05 §5; BR-14, BR-17; DM-08                              |
| T3  | Confirmation on verified success: `payment_attempts` `result` null→`success` + `bookings` conditional `pending→confirmed` + occupancy `held`→`booked`, guarded by an open attempt and an unexpired hold — charge, booking, and inventory commit together                                               | Exactly-once confirm and one accepted charge; replay is a no-op                                  | BR-17, FR-13, BC-07; AD-09; DM-08, DM-11                |
| T4  | Expiry/abandonment release: close any open attempt as `abandonment` + `holds` conditional `→released` + `bookings` conditional `pending→cancelled` + pull that hold's `held` intervals                 | Release exactly once; conditional on `pending_payment` — competes with T3/T6, the loser matches zero documents                | BR-14, BR-18, BR-19, BR-30; AD-09; 05 §5; cancelled disposition per BR-19  |
| T5  | Cancellation: `bookings` conditional `→cancelled` (idempotent) + `holds` `bound→released` + occupancy release + `refund` on success attempt + `audit_events` insert | Duplicate cancellation = no-op; unpaid cancellation records no refund    | BR-14, BR-21, BR-32, FR-35; BR-22 approved (POL-01, 2026-12-04) |
| T6  | Attempt failure: `payment_attempts` `result` null→`failure`; hold and booking unchanged — retry allowed while the hold is unexpired                                             | One result per attempt; failure neither confirms nor releases — seats stay held until expiry or cancellation (BR-19) | BR-18, BR-19, BR-29; BC-08; AD-09                              |

T3 and T4 mutual exclusion rests on both conditionally transitioning the
same `bookings.status` from `pending_payment`; whichever commits first
wins and the loser matches zero documents and writes nothing (BR-30). T6
competes only with T3 on the attempt's `result` (`null`→`failure` vs
`null`→`success`); T3 additionally requires the attempt still open and the
hold unexpired, and a further outcome for an already-closed attempt is
stored as `lateResult` with no effect (BC-06, BC-18). Safe retries: replays
go through `idempotency_keys` (stored response, no re-execution), each new
attempt takes the next `attemptSeq`, and a failed attempt may retry while
the original hold is unexpired (BR-19/BC-08 approved 2026-12-04) — same
booking, same expiry, no extension.

## 10. Integrity Invariants

| ID     | Invariant                                                                                                             | Enforcement                                                   | Trace                              |
| ------ | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------- |
| INV-01 | For any (`scheduleId`, `seatId`), live occupancy intervals never overlap under the half-open rule; expired `held` intervals are purged first and never block availability                          | Conditional write in T1 (index cannot express overlap)        | BR-02, BR-13; NFR-01; BC-03        |
| INV-02 | A multi-passenger hold covers all requested seats or none                                                             | T1                                                            | BR-11, BR-12; NFR-15; BC-04        |
| INV-03 | A pending booking references exactly one hold, and that hold is `bound` with unexpired seats; T3 keeps it `bound` as the historical binding, T4 releases it and cancels a pending booking at expiry, T5 releases it on cancellation (failure alone changes nothing — BR-19) | T2 + conditional T3/T4/T5                                           | 05 §5; BR-14                       |
| INV-04 | At most one confirmation per booking and at most one accepted charge, only from a verified `success` on an open attempt                                     | Conditional T3 + unique (`bookingId`, `attemptSeq`) + partial unique (`bookingId`) where `result=success`           | BR-17, FR-13; NFR-02; BC-07        |
| INV-05 | Status transitions only `pending→confirmed`, `pending→cancelled`, `confirmed→cancelled`, set solely by the server     | Conditional updates (application-enforced)                    | BR-16, FR-28                       |
| INV-06 | `fareSnapshot` is never modified after booking creation                                                               | No update path (application-enforced)                         | BR-07 pending; BC-16, BC-17        |
| INV-07 | Every booking has exactly one `ownerId`; co-passengers never appear in `user`                                        | Schema (single field) + application                           | BR-24, FR-36; S5                   |
| INV-08 | Each attempt closes to exactly one `result` (`null` only while open); outcomes after closure are recorded in `lateResult` with no effect; `refund` exists only on a `success` attempt                                      | Unique (`bookingId`, `attemptSeq`) + single-writer conditional close (T3/T4/T6) | BR-29, BR-32; BR-22 approved (POL-01, 2026-12-04) |
| INV-09 | Seat releases happen at most once                                                                                     | Conditional `holds.status` transition                         | BR-14, BR-18; NFR-03               |
| INV-10 | `audit_events` are append-only; only retention purge deletes                                                          | No update path (application-enforced)                         | BR-27, FR-21                       |
| INV-11 | An Admin account never appears as `bookings.ownerId`                                                                  | Application-enforced at creation                              | FR-37; AD-08                       |
| INV-12 | Retention deletes only after its retention value: `purgeAt` TTL (bookings, payment_attempts, audit_events) or `expiresAt` TTL (session, idempotency_keys); hold expiry never uses a TTL index                                                                          | TTL indexes (values approved 2026-12-04 — POL-05/POL-08; sessions per POL-07); never on `holds.expiresAt` (DM-06)                    | BR-26, BR-28                       |

## 11. Embedding vs Reference Trade-offs

| Relationship             | Choice                          | Alternatives                                   | Why                                                                                                                                | Status                    |
| ------------------------ | ------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Passengers in booking    | Embedded                        | Separate `passengers` collection               | Bounded (≤6, POL-04 approved 2026-12-04), read with the booking, no independent access (BR-24)                                                  | approved derivation       |
| Fare snapshot in booking | Embedded copy                   | Reference into `fares`                         | A reference breaks when fares are edited (BC-16, BC-17)                                                                            | proposed (BR-07 approved 2026-12-04)  |
| Stops in route           | Embedded ordered array          | Separate `stops` collection                    | Ordered and read together; distinct `seq` via unique multikey index                                                                | proposed                  |
| Occupancy intervals      | Embedded in `seat_inventory`    | Per-segment documents with unique segment keys | Single-document conditional update per seat; per-segment rows inflate document count and still require T1 for multi-seat atomicity | proposed                  |
| Holds                    | Separate collection             | Embed in `bookings`                            | Holds exist before bookings (orphan release) and carry their own expiry                                                            | proposed (05 §5)          |
| Payment attempts         | Separate collection             | Embed in `bookings`                            | Retries accumulate (BR-19); indexed history for FR-29                                                                              | approved derivation       |
| Refund                   | Embedded in the success attempt | Separate `refunds` collection                  | BR-22 records the refund against the mock payment record; one cancellation, no un-cancel                                           | proposed (POL-01 approved 2026-12-04) |
| Audit                    | Separate append-only collection | Embed in target documents                      | Independent retention (POL-08) and append-only invariant                                                                           | approved derivation       |
| Seats                    | Separate collection             | Embed in coach layout                          | Stable `seatId` references from inventory and holds                                                                                | proposed                  |
| Sessions                 | Separate collection             | Embed in `user`                               | Expiry lifecycle and TTL independent of the account                                                                                | approved (POL-07: Better Auth) |

## 12. Example Documents

Illustrative values in JSON notation for BSON types (`ObjectId(...)`,
`Date` as ISO-8601 instant).

Route with ordered stops (a journey on this route is `[0,2)`):

```json
{
  "_id": ObjectId("6730a100000000000000a1"),
  "operatorId": ObjectId("6730a100000000000000b2"),
  "code": "DN-CHT",
  "name": "Dhaka-Chattogram Express",
  "stops": [
    { "seq": 0, "stationId": ObjectId("6730a100000000000000c3") },
    { "seq": 1, "stationId": ObjectId("6730a100000000000000d4") },
    { "seq": 2, "stationId": ObjectId("6730a100000000000000e5") },
    { "seq": 3, "stationId": ObjectId("6730a100000000000000f7") }
  ]
}
```

Seat inventory for one seat: a held interval plus an adjacent booked
interval — no overlap, because `board < other.alight && other.board <
alight` fails at the shared stop (2 < 2 is false); an expired `held`
interval is purged by the next conditional write (DM-05):

```json
{
  "_id": ObjectId("6730a100000000000000f6"),
  "scheduleId": ObjectId("6730a10000000000000011"),
  "seatId": ObjectId("6730a10000000000000022"),
  "coachId": ObjectId("6730a10000000000000033"),
  "occupancy": [
    { "holdId": ObjectId("6730a10000000000000044"), "bookingId": null,
      "board": 0, "alight": 2, "state": "held",
      "expiresAt": "2026-12-03T10:10:00Z" },
    { "holdId": null, "bookingId": ObjectId("6730a10000000000000055"),
      "board": 2, "alight": 3, "state": "booked" }
  ]
}
```

Hold covering two passengers (orphan until bound in T2):

```json
{
  "_id": ObjectId("6730a10000000000000044"),
  "scheduleId": ObjectId("6730a10000000000000011"),
  "ownerId": ObjectId("6730a10000000000000066"),
  "seats": [
    { "seatId": ObjectId("6730a10000000000000022"), "coachId": ObjectId("6730a10000000000000033"), "board": 0, "alight": 2 },
    { "seatId": ObjectId("6730a10000000000000077"), "coachId": ObjectId("6730a10000000000000033"), "board": 0, "alight": 2 }
  ],
  "status": "active",
  "expiresAt": "2026-12-03T10:10:00Z",
  "bookingId": null,
  "createdAt": "2026-12-03T10:00:00Z"
}
```

Booking in pending state with embedded passengers and immutable fare
snapshot (`departureAt` stored UTC, rendered 22:30 Asia/Dhaka):

```json
{
  "_id": ObjectId("6730a10000000000000088"),
  "reference": "RT-7K2Q9F",
  "ownerId": ObjectId("6730a10000000000000066"),
  "scheduleId": ObjectId("6730a10000000000000011"),
  "trainId": ObjectId("6730a10000000000000099"),
  "routeId": ObjectId("6730a100000000000000a1"),
  "journey": { "board": 0, "alight": 2,
               "serviceDate": "2026-12-10",
               "departureAt": "2026-12-10T16:30:00Z" },
  "status": "pending_payment",
  "holdId": ObjectId("6730a10000000000000044"),
  "passengers": [
    { "seatId": ObjectId("6730a10000000000000022"), "name": "A. Rahman", "age": 34, "phone": "+8801700001234" },
    { "seatId": ObjectId("6730a10000000000000077"), "name": "S. Rahman", "age": 30, "phone": "+8801700001234" }
  ],
  "fareSnapshot": { "currency": "BDT", "seatClass": "AC_B",
                    "perPassengerBdt": 850, "totalBdt": 1700,
                    "capturedAt": "2026-12-03T10:02:00Z",
                    "sourceFareId": ObjectId("6730a100000000000000bb") },
  "cancellation": null,
  "createdAt": "2026-12-03T10:02:00Z",
  "purgeAt": null
}
```

Successful mock attempt with a refund record (refund written only at
cancellation; absent for unpaid attempts per BR-32):

```json
{
  "_id": ObjectId("6730a100000000000000cc"),
  "bookingId": ObjectId("6730a10000000000000088"),
  "attemptSeq": 1,
  "result": "success",
  "amountBdt": 1700,
  "currency": "BDT",
  "mockReference": "MOCK-9F2K",
  "createdAt": "2026-12-03T10:03:30Z",
  "recordedAt": "2026-12-03T10:04:00Z",
  "verifiedAt": "2026-12-03T10:04:01Z",
  "lateResult": null,
  "purgeAt": "2027-12-10T00:00:00Z",
  "refund": { "amountBdt": 850, "percent": 50,
              "refundAt": "2026-12-09T08:00:00Z",
              "basisCancellationAt": "2026-12-09T08:00:00Z" }
}
```

Audit event (record IDs only, no passenger data):

```json
{
  "_id": ObjectId("6730a100000000000000dd"),
  "actorId": ObjectId("6730a100000000000000ee"),
  "actorRole": "admin",
  "action": "booking.cancel",
  "targetType": "booking",
  "targetId": ObjectId("6730a10000000000000088"),
  "at": "2026-12-09T08:00:00Z",
  "recordIds": [ObjectId("6730a10000000000000088"), ObjectId("6730a100000000000000cc")]
}
```

## 13. Data-Model Choices (approved 2026-12-04 unless flagged)

| Choice                                         | Recommended default                                                        | Blocks                     | Status                         |
| ---------------------------------------------- | -------------------------------------------------------------------------- | -------------------------- | ------------------------------ |
| Auth collections and user fields (POL-07)      | `user` (email, name, role, status) + `account` (credential password hash) + `session` with TTL `expiresAt` | —             | approved 2026-12-04 (Better Auth, database-backed sessions); native schema synced 2026-12-07                 |
| Refund fields and tiers (POL-01)               | `refund` subdoc on the success attempt; percent from notice tiers          | Cancellation build         | POL-01 approved 2026-12-04                 |
| Fare collection scope (POL-02)                 | Unique (`trainId`, `routeId`, `seatClass`), flat `Int32` amount            | Fare seeding               | POL-02 approved 2026-12-04                 |
| Hold duration (POL-03)                         | `expiresAt` = `createdAt` + 10 minutes                                     | Inventory build            | POL-03 approved 2026-12-04                 |
| Active-booking partial indexes (POL-04)        | Partial unique (`ownerId`, `scheduleId`) on active/pending + active hold   | Booking flow               | POL-04 approved 2026-12-04                 |
| Passenger fields and record retention (POL-05) | `name`/`age`/`phone`; `purgeAt` = journey end + 1 year                     | Booking schema             | POL-05 approved 2026-12-04                 |
| Journey-completed edge (POL-06)                | No extra status; completion tracked outside the three-state machine        | Ticket validity            | POL-06 approved 2026-12-04                 |
| Audit retention TTL (POL-08)                   | `purgeAt` = event time + 1 year                                            | Admin build                | POL-08 approved 2026-12-04                 |
| Expired pending-booking disposition (G-02)     | `status=cancelled` with expiry reason                                      | —           | approved 2026-12-04 (BR-19)                   |
| Failed-payment release vs retry (BR-18 vs BR-19) | Retry within the original hold expiry: failure keeps hold + booking pending; expiry cancels (BR-19/BC-08 approved, BR-18 amended) | — | resolved 2026-12-04 (decisions.md) |
| Idempotency key storage                        | `idempotency_keys` with scope, fingerprint, stored response; TTL ≥ hold duration                         | Duplicate-request tests    | approved 2026-12-04 (contract decided; DM-13) |
| Booking reference format                       | Unique `String` allocated at creation                                      | PDF/ticket build           | open — format not fixed in openapi [OPEN] |
| User-account retention after record purge      | Unspecified in 02/04 — needs a decision                                    | Retention build            | unresolved (no policy exists)  |
| Released-hold retention                          | Unspecified — holds release exactly once but are never purged | Retention build            | deferred 2026-12-04 (decisions.md)    |
| Sales-window enforcement (BR-04)               | App-enforced from `departureAt`; no DB constraint                          | Search/booking eligibility | approved 2026-12-04 (BR-04) |
| Date storage timezone                          | UTC instants rendered Asia/Dhaka                                           | Any date logic             | accepted — Decisions: Currency and timezone |
