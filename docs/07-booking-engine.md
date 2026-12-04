# Booking Engine — Algorithms and Transaction Design

| Field | Value |
| --- | --- |
| Status | Draft — derived design; no implementation |
| Date | 2026-12-04 |
| Derived from | [04-business-rules.md](04-business-rules.md), [06-database.md](06-database.md), [decisions.md](decisions.md) (accepted) |
| Related | [02-requirements.md](02-requirements.md), [03-user-flows.md](03-user-flows.md), [05-architecture.md](05-architecture.md), [Roadmap](roadmap.md) |

Scope: how the engine executes approved rules — segment availability,
manual and automatic allocation, atomic multi-seat holds, payment
confirmation, retries, expiry, cancellation, concurrency control,
idempotency, and failure recovery. Rule (BR/BC), data-model (DM/INV),
transaction (T1–T6), requirement (FR/NFR), and scenario (S) IDs are
reused; rule text is not restated beyond what the algorithms need.
No API, schema, or implementation is defined here. Open policies and
conflicts and remaining open items are listed in §9 and flagged, not decided.

## 1. Invariants the engine upholds

| Guarantee | Source |
| --- | --- |
| No overlapping live occupancy per (`scheduleId`, `seatId`); expired `held` intervals purged first and never block availability | INV-01, INV-09, DM-05, BR-13 |
| Multi-seat hold is all-or-nothing; a conflict on any seat reserves none | INV-02, T1, BR-11, BR-12 |
| A pending booking references exactly one `bound` hold until T3/T4/T5 | INV-03, DM-08 |
| At most one confirmation and one accepted charge per booking, only from a verified `success` | INV-04, BR-17, DM-11 |
| Transitions are server-set only: `pending→confirmed`, `pending→cancelled`, `confirmed→cancelled` | INV-05, BR-16, FR-28 |
| `fareSnapshot` is immutable once captured | INV-06, BR-07 (approved 2026-12-04) |
| One `ownerId` per booking; co-passengers are data with no access | INV-07, BR-24, FR-36 |
| Each attempt closes to exactly one `result`; refunds exist only on `success` | INV-08, BR-29, BR-32 |
| Seat releases happen at most once | INV-09, BR-14, BR-18 |
| Audit events are append-only; only retention purge deletes | INV-10, BR-27 |
| An Admin account never appears as `bookings.ownerId` | INV-11, BR-25, FR-37 |
| Retention deletes only after `purgeAt`/`expiresAt`; hold expiry is never a TTL | INV-12, DM-06 |

## 2. Segment availability

A journey occupies the half-open stop interval `[board, alight)`
(BR-02). Two intervals conflict iff they share at least one segment;
intervals that only touch are both sellable (BR-13, BC-02). A seat
document's `occupancy[]` holds embedded intervals; a **live** interval is
`booked`, or `held` with `expiresAt` in the future (DM-05).

Two paths use the same predicate:

- **Read path** (search/availability display, AD-03 read-only): compute
  from live intervals; expired `held` intervals are ignored. Advisory
  only — it never reserves.
- **Write path** (reservation): one conditional update per
  `seat_inventory` document that (a) purges expired `held` intervals,
  (b) rejects if any remaining live interval overlaps the request, and
  (c) appends — never read-then-write (DM-05, INV-01).

```pseudocode
function overlaps(iv, board, alight):            # half-open (BR-13, S2)
    return iv.board < alight AND board < iv.alight

function isLive(iv, now):                        # DM-05
    return iv.state = booked OR (iv.state = held AND iv.expiresAt > now)

function seatFree(occupancy, board, alight, now):# read path
    for iv in occupancy where isLive(iv, now):
        if overlaps(iv, board, alight): return false
    return true
```

## 3. Manual and automatic allocation

- **Manual (BR-09, FR-06):** the passenger picks seats from the chosen
  class's coach layout (FR-26); every chosen seat must pass §2 for the
  whole journey; then all seats are reserved in one T1.
- **Automatic (BR-10, FR-07):** deterministic order — lowest coach,
  lowest row, window before aisle — first seat free for the entire
  journey. None free → no assignment, no hold (BC-05). *BR-10 approved
  2026-12-04.*
- **Multi-passenger (BR-11, FR-30):** try adjacent seats in one coach,
  then any valid seats in one coach, then any valid seats; allocation
  never partially succeeds (BR-12, INV-02, NFR-15, S1). Passenger counts
  and the one-active-booking limit follow POL-04 (approved 2026-12-04;
  BR-05, BC-11, BC-12) — enforced by server-side eligibility checks plus
  the partial unique indexes as backstop (06 §8).

```pseudocode
function allocate(scheduleId, seatClass, count, board, alight):
    candidates = seats(scheduleId, seatClass)
                 sorted by (coachCode, row, position: window > aisle > middle)   # BR-10 order
    for tier in [adjacent-in-one-coach, any-in-one-coach, any]:                  # BR-11 fallback
        pick = first `count` candidates in tier with seatFree(...)               # §2 read path
        if |pick| = count: return pick
    return none                                   # BC-05: no hold created

function reserve(ownerId, scheduleId, seatIds, board, alight):
    require signed-in Passenger; origin before destination; trip operates       # BR-03, FR-02
    require sales window open (BR-04 approved 2026-12-04) and booking limits (POL-04 approved 2026-12-04)
    expiresAt = now + holdDuration                # POL-03 approved (10 min, BR-15, 2026-12-04)
    txn:                                           # T1; requires transaction-capable MongoDB (AD-11, AD-12)
        insert holds(status=active, expiresAt, seats[])                          # one active hold per owner/schedule (POL-04 approved 2026-12-04)
        for seatId in sort(seatIds):               # deterministic order — design note, not a rule
            if not conditionalUpdate(seat_inventory[scheduleId, seatId]):
                abort                              # BR-12, INV-02, BC-04: zero seats reserved
    return hold                                    # reservation success ≠ confirmation (BR-12, BC-03)

function bind(holdId, bookingDraft):               # T2; booking holds fareSnapshot + passengers (DM-09, DM-10)
    txn:
        if not conditionalUpdate(holds: active → bound where _id = holdId and status = active):
            abort                              # zero match (expired/already bound) → no booking (INV-03, 06 §9 T2)
        insert bookings(status=pending_payment, holdId, fareSnapshot, passengers[])   # FR-10, FR-11
        # occupancy stays `held` — booked only in T3 (DM-08)
```

Manual allocation is `reserve()` with passenger-chosen seats after the
per-seat §2 check (BR-09). Orphan holds (selection never bound) release
via lazy expiry on next access (DM-06).

## 4. Payment confirmation, retries, expiry, cancellation

Attempt lifecycle (DM-11, BR-29): an attempt is inserted with
`result: null` (open) when the mock operation starts and is closed
exactly once — `success` by T3, `failure` by T6, `abandonment` by T4 when
expiry finds it open. A further outcome for a closed attempt is stored as
`lateResult`; an outcome arriving when the booking is no longer
`pending_payment` records as the single `result` but cannot confirm
(BR-30, BC-06, BC-18). Results are server-owned (AD-09).

```pseudocode
function recordSuccess(bookingId):                 # T3 — charge, booking, inventory atomically (06 §9)
    txn:
        if attempt.result ≠ null: storeLateResult(success); return        # BR-30: recorded, no effect
        attempt.result = success                                         # exactly one result (BR-29)
        if booking.status ≠ pending OR hold.status ≠ bound OR hold.expiresAt ≤ now:
            commit attempt only; return                                  # cannot confirm (BR-15, BR-30; BC-06)
        booking.status = confirmed                                       # conditional; replay = zero match, no-op (BR-17, INV-04)
        for iv in occupancy where holdId = hold: iv.state = booked       # DM-08; partial unique blocks a second charge (INV-04)
        commit                                                           # one accepted charge per booking (FR-13, S3)

function recordFailure(bookingId):                 # T6 (BR-18 amended 2026-12-04)
    txn: close attempt null → failure if open, else storeLateResult; commit
    # hold and pending booking unchanged — no release, no cancellation (BR-19)

function retryPayment(bookingId):                  # BR-19, BC-08 — approved 2026-12-04
    expiryCheck(holdId)                            # lazy guard runs first
    require booking pending AND hold bound AND now < hold.expiresAt
    attemptSeq = next unused for booking          # unique (bookingId, attemptSeq); same booking, same expiry, no extension

function expiryCheck(holdId):                      # lazy, on every access (05 §5; POL-03 approved 2026-12-04)
    if now < hold.expiresAt: return live
    txn:                                           # T4
        if hold.status = bound:                    # bound hold — cancel its booking first (INV-03)
            if not conditionalUpdate(bookings: pending → cancelled where _id = hold.bookingId):   # BR-19, G-02 resolved
                abort                              # T3 confirmed or T5 cancelled: zero writes; hold stays bound (BR-30, 06 §9)
        close any open attempt → abandonment (BR-18, BR-29)
        hold active|bound → released              # exactly once (INV-09)
        pull this hold's `held` intervals from seat_inventory
        commit                                     # competes with T3 — loser matches zero documents (BR-30)

function cancelBooking(bookingId, actor):          # T5 (BR-21, FR-35)
    require actor is owner (BR-24) or Admin applying approved cancellation (BR-25, FR-33, POL-01)
    expiryCheck(holdId)                            # lazy first; already cancelled → no-op (BC-09)
    deny at/after departure (BR-23, BC-10 — POL-01/POL-06 approved 2026-12-04)
    txn:
        booking pending|confirmed → cancelled      # conditional; duplicate request matches zero documents
        hold bound → released; remove this booking's held/booked intervals
        if a `success` attempt exists and POL-01 approved:
            record refund on that attempt from fareSnapshot (BR-22; BC-16, BC-17)
        # unpaid cancellation: no refund, prior attempts unchanged (BR-32)
        insert audit_events (BR-27)
```

Retry after expiry: the hold is gone, the pending booking is cancelled —
the passenger rebooks (BR-19); no attempt may open against it.

## 5. Concurrency control

| Race | Competing operations | Guard | Outcome |
| --- | --- | --- | --- |
| Last seat-segment (BC-03, S1) | T1 vs T1 | per-seat conditional update inside each transaction | exactly one hold, zero oversells, no partial reserve (INV-01, INV-02) |
| Multi-seat contested (BC-04) | T1 vs T1 | abort on first conflicting seat | zero seats reserved (BR-12) |
| Confirm vs expiry (BC-06) | T3 vs T4 | both conditionally transition `bookings.status` from `pending_payment`; T3 also requires attempt open and hold unexpired | first committer wins; loser matches zero documents and writes nothing (BR-30, 06 §9) |
| Success vs failure close | T3 vs T6 | both condition `attempt.result` from `null` | one writer closes the attempt; the other stores `lateResult` (DM-11) |
| Result after cancellation (BC-18) | T5 vs result callback | booking conditional + `lateResult` | recorded, ineffective; booking stays cancelled (BR-30) |
| Double cancellation (BC-09) | T5 vs T5 | conditional transition | second is a no-op (FR-35) |
| Duplicate payment submission (BC-07) | app vs app | idempotency (§6) + BR-17 conditional confirm | one booking, one mock charge (S3) |

No step anywhere is read-then-write: reads inform the UI, writes enforce
(DM-05). Transactions run only on transaction-capable MongoDB (AD-11,
AD-12); deterministic resource ordering (sorted `seatId`, then holds,
bookings, attempts) is deadlock-avoidance guidance for implementation,
not a rule.

## 6. Idempotency and failure recovery

**Request layer (DM-13, FR-13, NFR-02, S3/S4):** each mutating operation
carries a client idempotency key scoped to one operation (`scope`,
`key`), bound to `ownerId`, with a `requestFingerprint` of the normalized
request. Same key + matching fingerprint → the stored `response` replays
without re-executing; same key + different fingerprint → rejected, never
executed; unique (`scope`, `key`), TTL ≥ hold duration. Storage location
is `idempotency_keys` (approved 2026-12-04 with the API contract).

**Operation layer:** conditional transitions make T2–T6 naturally
idempotent — a replayed transaction matches zero documents and commits
nothing (BR-17, BR-21). `attemptSeq` is unique per booking (BR-29) and
the success partial unique index blocks a second accepted charge
(INV-04).

**Failure recovery (AD-11: all state in the database, no in-memory-only
state):**

| Crash/failure point | Resulting state | Recovery |
| --- | --- | --- |
| during T1 | transaction aborts | no hold, no occupancy change (INV-02); client retries (S1) |
| after T1, before T2 | orphan hold | lazy expiry releases it on next access (DM-06) |
| during T2 | transaction aborts | hold still `active`; rebind or expiry (INV-03) |
| during T3 | transaction aborts | booking still pending, attempt still open; result replayed or expiry closes it (BR-17, DM-11) |
| after T3, before response | confirmed | idempotent replay returns the stored response; no second charge (BC-07) |
| during T4/T5/T6 | transaction aborts | nothing partial; the lazy check re-runs on next access |
| provider result lost | attempt stays open | expiry closes it as `abandonment`; a late arrival records as `result`/`lateResult`, never effective (BR-30) |

Restart resumes idempotent confirmation and lazy expiry without warm-up
(AD-11).

## 7. Pseudocode summary of the state machine

```pseudocode
# booking states (BR-16, FR-28): pending_payment → confirmed → cancelled; pending_payment → cancelled
reserve()   → T1  hold active                 (seats held, expiresAt fixed — no extension ever)
bind()      → T2  booking pending, hold bound (occupancy stays held — DM-08)
success()   → T3  confirmed + booked           (only on verified success, guarded, atomic)
failure()   → T6  attempt closed only          (hold + booking stand — BR-19)
expiry()    → T4  cancelled + released         (lazy; closes open attempt as abandonment)
cancel()    → T5  cancelled + released (+refund per POL-01 approved 2026-12-04; no refund if unpaid — BR-32)
# every arrow is a conditional update: zero match ⇒ no-op ⇒ safe to replay
```

## 8. Critical edge cases

| Case | Engine handling | IDs |
| --- | --- | --- |
| Origin = destination / reversed | rejected before reserve | BC-01, BR-03 |
| Touching intervals (alight = next board) | both allowed — half-open rule | BC-02, BR-13 |
| 100 concurrent requests, last seat | one conditional-update winner, zero oversells | BC-03, S1 |
| Multi-passenger, one seat contested | abort whole T1 — zero reserved | BC-04, BR-12 |
| Automatic selection, none free | no assignment, no hold | BC-05, BR-10 |
| Hold expires while payment open | T4 wins; late success recorded, cannot confirm | BC-06, BR-30 |
| Duplicate payment submission | stored response replay; one booking, one charge | BC-07, FR-13 |
| Retry after failure, hold valid | new `attemptSeq`, same booking, same expiry | BC-08, BR-19 |
| Cancel an already-cancelled booking | conditional zero match — no effect | BC-09, FR-35 |
| Cancel at/after departure | denied — POL-01/POL-06 approved 2026-12-04 | BC-10, BR-23 |
| Seventh passenger / second active booking | rejected (eligibility + partial-unique backstop) — POL-04 approved 2026-12-04 | BC-11, BC-12, BR-05 |
| Search on non-operating date | empty results; engine not invoked | BC-13, AD-03 |
| Co-passenger opens booking link / Admin requests PDF | denied server-side | BC-14, BC-15, NFR-04 |
| Fare edited after confirmation | snapshot unchanged; refund basis unchanged | BC-16, BC-17, INV-06 |
| Result verified after cancellation | recorded, ineffective; booking stays cancelled | BC-18, BR-30 |
| Result verified after departure | must reject — BR-31 departure gate approved with POL-06 2026-12-04 (see §9) | BC-19, BR-31 |
| Crash mid-T1/T3 | transaction aborts; no partial state | INV-02, AD-11 |
| Expired `held` interval on read | purged/ignored — never blocks availability | DM-05, INV-01 |
| Retry after expiry | rejected; hold gone, booking cancelled, rebook | BR-19, G-02 |

## 9. Flagged conflicts and open items (no decisions invented)

Resolved earlier and implemented here as approved: BR-18 amended ↔
BR-19/BC-08 approved, G-02 resolved (decisions: *Payment retry within
hold*, 2026-12-04). POL-01–POL-06 and the untracked defaults (BR-04,
BR-07, BR-10) were approved 2026-12-04 in
[decisions.md](decisions.md); the booking-reference format is the one
row that stays open.

| Open item | Gates in this design | Status |
| --- | --- | --- |
| POL-03 hold duration | `holdDuration`, T4 timing | approved 2026-12-04 (10 min) |
| POL-04 limits + active hold/booking partial indexes | reserve eligibility, BC-11/12 backstop (06 §8) | approved 2026-12-04 |
| POL-01 refund tiers | T5 refund branch; Admin cancellation (FR-33) | approved 2026-12-04 |
| POL-02 + BR-07 fare snapshot | `fareSnapshot` content at T2 | approved 2026-12-04 |
| POL-05 passenger fields | booking insert payload | approved 2026-12-04 (name, age, phone) |
| POL-06 (BR-16 journey edge, BR-31 post-departure confirm, BR-23 cancel-after-departure) | T3/T5 gates | approved 2026-12-04 — **build requirement:** the T3 guard must add the BR-31 departure gate (BC-19); today it checks hold expiry only |
| BR-04 sales window (untracked) | reserve eligibility | approved 2026-12-04 |
| BR-10 allocation order | `allocate()` candidate order | approved 2026-12-04 |
| Idempotency storage, API contract, test strategy | DM-13 layer, T1–T6 endpoint mapping, replica-set test setup (AD-11/AD-12) | approved 2026-12-04 |
| Booking reference format | PDF/reference rendering | open — format not fixed in openapi [OPEN] |

If any rule text appears to disagree with this design,
[04-business-rules.md](04-business-rules.md) and
[06-database.md](06-database.md) are authoritative — flag the conflict
before implementation rather than resolving it here.
