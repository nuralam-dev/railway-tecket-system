# Stitch Prompt Library — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Draft — prompt library for UI design tooling (Google Stitch); derived from the UI/UX specification; no application code |
| Date | 2026-12-04 |
| Derived from | [10-ui-ux.md](10-ui-ux.md) (**source of truth for presentation**), [11-design-system.md](11-design-system.md) (design tokens), [03-user-flows.md](03-user-flows.md) (JG/UC, permission matrix §3, ownership §4), [01-brief.md](01-brief.md) (approved scope, §8 stack), [02-requirements.md](02-requirements.md) (FR, NFR-09/NFR-13), [openapi.yaml](openapi.yaml) (operations, enums, `Problem` shape) |
| Related | [09-quality.md](09-quality.md) (AC acceptance criteria), [security.md](security.md), [Roadmap](roadmap.md) |

Scope: reusable text prompts that render [10-ui-ux.md](10-ui-ux.md) as
Stitch screens — visual direction, responsive rules, accessibility,
component styles, and one prompt block per page group. Prompts preserve
approved features, roles, and permissions by ID; requirement, flow, and
spec text is reused, never restated. Excluded: application code, route or
type implementation (repository layout and API contract are decisions
Open), real payments, and anything the spec defers to §12.

Rule: where a prompt and [10-ui-ux.md](10-ui-ux.md) differ, the spec wins;
the difference is flagged in §10, not silently reconciled.

ID scheme: **UI-xx** = reusable prompt block (matches a page in 10 §2 and
a wizard step in 10 §5 where one exists). Status: **proposed** (visual
choice, not an approved decision), **approved** (feature/permission
preserved from an accepted decision).

## 1. How to Use

1. Send `UI-00` (base prompt, §2) to Stitch first — it establishes the
   design system, shell, responsive, state, and accessibility rules.
2. For each screen, resend `UI-00` followed by the page block (UI-01…UI-16).
   Stitch has no memory between runs — always prepend.
3. Each block lists its wizard step (10 §5), required states (10 §7), and
   permission rules; request all variants as follow-ups on the same canvas.
4. Prompts describe design only. They never generate production data,
   credentials, or real card inputs — mock methods only (security.md,
   brief §2).

## 2. UI-00 — Base Prompt (prepend to every run) — proposed

```text
Design a screen for the "Railway Ticket Booking System" web app: a
Bangladesh railway booking simulation with synthetic demo data only,
English UI, whole-integer BDT amounts labelled "BDT", Asia/Dhaka times
with a zone label on departure, arrival, and hold expiry.

DESIGN SYSTEM: shadcn/ui theme over Tailwind CSS variables — color,
radius, spacing, and font come from tokens only; no one-off hex values
in the design (canonical tokens: docs/11-design-system.md). Light theme
(required); dark theme is optional and not shown. Surfaces: deep navy
headers and bands, blue interaction accents, white cards on a light
slate page, thin borders, flat, minimal shadows, 4 px spacing grid.
Status palette: pending = amber, confirmed = green, cancelled =
neutral/red — always paired with the status text plus an icon, never
color alone. Density: comfortable tables on dashboards; compact stepper
and summary cards during booking; consistent primary / secondary /
destructive button hierarchy. No gradients, no decorative animation, no
visual clutter.

SHELL (role-aware from the session; no client-side role switcher):
Guest — product mark linking to search, auth area with "Sign in" and
"Register"; search is the only primary destination, no dashboard or
booking nav while signed out. Passenger — "Dashboard" + "Sign out";
the booking wizard is reached from search results, never from a
persistent "Book" nav item. Admin — "Admin console" + "Sign out", with
console sections Catalog, Inventory, Bookings, Payments, Audit; admin
views never offer booking creation or ticket-PDF download.

RESPONSIVE: design at 360×640 (mobile) and 1366×768 (desktop);
breakpoints sm 640 / md 768 / lg 1024 — single column below md, two-pane
from md; admin sidebar from lg, top tabs below lg. Zero page-level
horizontal scroll at 360 px; interactive targets at least 24×24 CSS px.

STATES (every data view ships all three): loading = skeletons for lists
and the seat map, no full-page spinners for partial updates; mutations =
busy buttons with action labels ("Processing payment…") kept disabled to
prevent double submits; empty = friendly message plus one next action.
Errors render the API problem shape (`code`, `detail`, `errors[]`):
400/422 inline field errors with focus on the first invalid field; 401
redirect to sign-in with return URL; 403 denial panel; 404 not-found
page that never reveals whether a resource exists elsewhere; 409
contextual message (hold expired → back to trip results; idempotency
conflict → reload the stored result; state conflict → refresh); 429
"try again later" banner; 5xx generic retry banner, no internals. A
payment `failure` is an in-flow state with a retry CTA, not a system
error.

ACCESSIBILITY (WCAG 2.2 AA): full booking flow keyboard-only; visible
focus rings; every input has a visible label with errors linked via
`aria-describedby` and announced (`aria-live`); dialogs trap focus and
return it to the trigger; status by text + icon; contrast AA; respect
`prefers-reduced-motion`.

CONTENT: realistic synthetic data only — stations Dhaka, Chattogram,
Sylhet, Rajshahi; invented operator and train names; seat labels A1, B4;
passenger names like "A. Rahman"; phones +8801…. Show default,
loading, empty, and error states. Payment is a simulation: no real
branding, no card fields. UI design only — no code.
```

## 3. Visual Direction and Component Styles (authority: 10 §9–§10) — proposed

| Concern | Direction to repeat in prompts | Source |
| --- | --- | --- |
| Tokens | shadcn/ui theme is the single source; deep navy + blue accent on white surfaces per 11-design-system.md; the mock may approximate but tokens govern implementation | 10 §9, 11 §4 |
| Status | chips `pending_payment` / `confirmed` / `cancelled` rendered from server enums only, text + icon | FR-28, 10 §1, §9 |
| Money | API integers with grouping and an explicit `BDT` label; emphasized on review and payment steps; never client-computed | FR-11, FR-31, AD-04 |
| Time | `Asia/Dhaka` on hover or as a persistent label in detail views | FR-32 |
| Seat map | legend with shape/pattern cues plus color; states `available` / `held` / `booked` from the API only | DM-05, 10 §9 |
| Forms → | `form`, `input`, `select`, `checkbox`, `radio-group`, `label`, `calendar` | 10 §10 |
| Data → | `table`, `badge`, `skeleton`, `pagination`, `accordion` | 10 §10 |
| Overlays → | `sheet` (mobile filters), `dialog`, `dropdown-menu`, `tooltip` | 10 §10 |
| Feedback → | `alert`, `sonner` toasts, busy `button` | 10 §10 |
| Navigation → | `tabs`, stepper from `badge`/`button` primitives | 10 §10 |

## 4. Public Pages and Authentication

### UI-01 — Search home `/` (step 1) — approved (FR-01, FR-04, UC-01, JG-1)

2026-12-07 implementation extension: the user explicitly requested hero,
benefits, how-it-works, FAQ and footer sections. That request supersedes
the original no-marketing-hero instruction below. The current homepage
uses synthetic route inspiration without fare/availability claims and
validates the planner locally until search APIs exist; see decisions.md
and 10-ui-ux.md §3. Original API-backed states remain future M4 work.

```text
Search home screen: a prominent search card with origin select,
destination select, departure date picker, and a primary "Search
trains" button; inline client-side validation that origin is not
destination and a date is present (the server re-validates). Below: a
"Popular routes (synthetic)" strip of route cards with from-fares in
BDT. Guest shell: only search is primary; no dashboard or booking links.
Include loading skeletons for the popular-routes strip, an empty state
("No trips found — try a different date"), and an error state. Hint
copy under fields; no marketing hero — an operational booking tool.
```

States: default, field validation, loading, empty (BC-13), error (UI-00
mapping). Permission: Guest view-only, no booking CTA (FR-03).

### UI-02 — Sign in `/sign-in` and Register `/register` (step 4 auth gate) — approved (FR-02, FR-22, UC-02, UC-12; POL-07 resolved)

```text
Auth screens as a centered card matching the shell. Sign in: email,
password, primary "Sign in", "Create account" link, secondary "Forgot
password" link. Register: email, password with hint "at least 8
characters", primary "Create account", "Back to search". Inline states:
generic "Invalid email or password" (no account enumeration), "An
account with this email already exists" (409), field-level errors from
the API `errors[]`. When opened from the booking flow, show a banner
"Sign in to continue your booking" and return the user to the wizard
step afterwards. Fine print: "Signed in on this device until you sign
out."
```

### UI-03 — Error pages: 403 / 404 / sign-in required (step 4) — approved (NFR-04, 10 §2, §7)

```text
Three minimal full-page states using the same shell and an
illustration: 403 "You don't have access to this page" with a "Back to
search" button (role or ownership refused — never say who owns the
resource); 404 "Page not found" with the same button (never reveal
whether a resource exists elsewhere); sign-in-required "Sign in to
continue" with the return URL preserved after login. Keep copy safe and
non-technical, matching problem `code` values only in a small details
line.
```

## 5. Train Search and Seat Selection

### UI-04 — Search results `/search` (step 2) — approved (FR-04, FR-27, UC-01)

```text
Results screen: filter bar with seat class, operator, and departure
window (departFrom/departTo) controls — on desktop a side rail, below md
collapsed into a shadcn Sheet opened by a "Filters" button. Main list of
trip cards showing operator, train, departure and arrival times with
Asia/Dhaka label, duration, intermediate stop count, seat class, fare in
BDT, and an availability indicator (seats available / limited / none);
sort by departure and fare; result count summary. Desktop from md shows
table rows, at 360 px cards stack. States: loading skeletons, empty
("No trips match your filters — relax the date or filters"), filtered-
empty with a "Clear filters" action, and error with retry.
```

### UI-05 — Trip details `/trips/[scheduleId]` (step 3) — approved (FR-34, FR-05, FR-08, UC-01)

```text
Trip detail screen: ordered-stop route diagram with per-stop
arrival/departure times (Asia/Dhaka), operator and train facts,
seat-class fare table in BDT, and a per-segment availability summary
("Dhaka → Chattogram: available; Chattogram → Sylhet: none"). Primary
CTA "Continue to seat selection": for Guests it opens a sign-in panel
(auth gate, step 4) instead of entering the wizard; for signed-in
Passengers it enters step 5. Disabled CTA with "No seats free for this
journey" when availability is none. Secondary "Back to results".
```

### UI-06 — Seat selection, wizard step 5 — approved (FR-06, FR-07, FR-30, UC-03, UC-04)

```text
Seat selection step of the booking wizard (visible stepper, Back
button). Header summary: train, route, service date, journey segment
boarding → alighting. Main: coach tabs (coach code + seat class); seat
map in its own horizontal-overflow container with a sticky legend; the
page itself never scrolls horizontally at 360 px. Seat buttons are at
least 24 px with accessible names like "Coach A, seat 12, available /
held / booked"; states available (surface), selected (blue accent fill
with white label plus visible ring), held (amber, labeled "held"),
booked (neutral, `aria-disabled` but still
focusable); roving tabindex with arrow-key movement across the grid;
shape or pattern cue in the legend in addition to color. Automatic
option panel: "Automatic seat assignment — we'll pick a valid free seat
(window preferred)" with an "Assign my seat" button and the server-
assigned seat chips shown afterwards plus "Change seats manually".
Selection counter and sticky footer CTA "Continue" enabled only when
every held seat is chosen. Right rail: per-passenger fare preview in
BDT and a hold note "Seats are held for a limited time after you
continue (duration set by the server)". Mobile: coach tabs scroll, one
step visible, compact progress indicator.
```

States: seat-taken conflict toast ("That seat was just taken —
availability refreshed", NFR-05) with map refresh; none-free empty state
("No seat is free for the whole journey — try automatic assignment or
another date") with nearby-date suggestion (10 §7); loading skeleton map;
guest auth-gate panel.

## 6. Passenger Details, Mock Checkout, Confirmation

### UI-07 — Passengers, wizard step 6 — approved (FR-10, FR-30, UC-05; POL-05 fields approved 2026-12-04)

```text
Passenger details step: one card per held seat with the approved fields
(full name, age, phone with +880 format hint). An "Add passenger" action
is shown only while the seat count allows — cap the count at 6 per
booking (POL-04 approved 2026-12-04). Copy: "All passengers
book together — all seats or none". Sticky right rail: fare per
passenger × count and total in BDT from the server. Primary "Continue
to review". Inline API field errors with focus on the first invalid
field; summary banner when required fields are missing; server seat
conflict returns the user to step 5 with an explanation.
```

### UI-08 — Review + hold, wizard step 7 — approved (FR-09, FR-11, DM-13; POL-03 approved 2026-12-04 — 10 min)

```text
Review step before payment: order summary card — public booking
reference placeholder, trip with stops, seats, passenger list, and the
server-computed fare breakdown in BDT (per passenger, total) visually
emphasized. Beside it a hold card: "Seats held until <expiry time>
Asia/Dhaka" with a live countdown sourced from the server-returned
expiry (never a fixed duration, never extended client-side), and a
secondary note "Hold refreshes from the server on any action". Primary
CTA "Continue to payment". Include states: hold-expired (expiry
message, CTA disabled, action "Find another trip" back to results),
loading, and API error with retry.
```

### UI-09 — Mock payment, wizard step 8 — approved (FR-12, FR-13, BR-19, UC-06; mock-only decision)

```text
Payment step with a persistent banner "Simulation only — no real
payment is taken". Left: compact order summary with the BDT total and
the hold countdown. Right: "Mock payment" panel — method selector as
three simulated cards: "Mock card", "Mock bKash", "Mock Nagad" (labels
must read as simulations; no real branding or card fields), primary
"Pay <amount> BDT" button that becomes "Processing payment…" and stays
disabled while in flight; a note "Duplicate submits are safely
ignored". After the server settles: success → advance to confirmation;
failure → distinct in-flow failure state "Payment failed — your seats
are still held" with a primary "Retry payment" that reuses the same
idempotency key; abandonment/timeout → hold expiry screen "Time ran out
— your seats were released" with "Back to search". Keep a small legend
of the three simulation outcomes for demo purposes.
```

States: idle, busy, success, failure-with-retry (BR-19, retry allowed
only while the hold is unexpired), abandonment/expired, 409 idempotency
conflict (reload stored result), 429 banner.

### UI-10 — Confirmation and ticket, wizard step 9 — approved (FR-13, FR-14, FR-28, UC-07; S7)

```text
Confirmation screen: large "Booking confirmed" status chip (green,
text + icon) with the public reference, then a ticket card rendering
exactly what the ticket shows — operator/train, journey with boarding
and alighting stops, service date, departure time with Asia/Dhaka
label, coach and seat labels, passenger names, fare breakdown and total
in BDT. Primary "Download PDF ticket"; secondary "View my bookings".
Ticket is HTML-first with a PDF download link for confirmed bookings
only. Include states: PDF generating (busy), download error (retry),
and a "What's next" strip linking bookings and payment history.
```

## 7. Passenger Dashboard

### UI-11 — Dashboard `/dashboard` (bookings, payments, profile) — approved (FR-15, FR-28, FR-29, FR-22, US-06, US-11)

```text
Passenger dashboard with tabs. Bookings: status filter chips
(pending payment / confirmed / cancelled) and a list — reference,
journey date, route, passenger count, total in BDT, status chip (text +
icon), actions "View", "Download ticket" (confirmed only), "Retry
payment" (pending only), and "Cancel booking" — active, opening the
approved cancellation flow (POL-01 approved 2026-12-04; the server
denies at/after departure per BR-23). Table from md,
stacked cards below md. Empty: "No bookings yet" with a "Search trains"
CTA. Payments: read-only table of the owner's mock attempts (date,
reference, amount BDT, result chip success / failure / abandonment),
empty "No payment attempts yet". Profile: account basics from the
session, password change entry, "Sign out" button; note "No payment
credentials are stored (simulation only)". Strictly owner-scoped: no
other passengers' references anywhere.
```

### UI-12 — Booking detail and ticket `/dashboard/bookings/[id]` — approved (FR-16, FR-29, FR-14, NFR-06, UC-07)

```text
Booking detail for the owner: status banner with plain-language next
steps per status (pending: hold countdown from server expiry; confirmed:
ticket available; cancelled: explanation), public reference, status
timeline with Asia/Dhaka timestamps (created, payment result,
confirmed/cancelled), trip and seat details, immutable fare snapshot in
BDT, passenger list (data only — co-passengers are not accounts),
payment history for this booking with empty state, and the ticket
section: HTML ticket view plus "Download PDF ticket" for confirmed
bookings only; the button is absent for non-confirmed bookings and for
Admin. Cancel entry active (POL-01 approved 2026-12-04). Detail
sections use Accordion on mobile; non-owned deep links land on the 403
page instead.
```

## 8. Admin Dashboard

Permission frame for UI-13…UI-16 (10 §3, §6; 03 §3; FR-37, FR-18–FR-21):
role `admin` only — others get the 403 page; console sections are
Catalog, Inventory, Bookings, Payments, Audit (sidebar from lg, top tabs
below lg); never show "Create booking" or "Download ticket" anywhere;
every mutating screen notes "Recorded in the audit log with your identity
and time".

### UI-13 — Admin catalog `/admin` (Catalog section) — approved (FR-18, FR-23–FR-26, UC-09)

```text
Catalog section as tabs: Operators, Routes, Trains, Schedules, Fares,
Coaches, Seat layouts. Each tab: search field, sortable table with edit
and delete icon actions, and a primary "Add" button opening a side-drawer
form with inline validation (required fields, unique codes, ordered
stops list with drag reordering for routes, seat layout grid editor with
labels and window/aisle/middle positions). Delete opens a confirmation
dialog explaining "Published schedules and existing bookings keep their
references". States: loading skeletons, empty per tab, validation errors,
success toast, and a note "Changes appear in passenger search after
publishing".
```

### UI-14 — Admin inventory `/admin` (Inventory section) — DEFERRED placeholder (FR-19 deferral, 10 §6, §12)

```text
Inventory section as a deliberate placeholder only: the section appears
in the console navigation and renders an empty-state panel "Seat
inventory management is not available yet" with a short note "Operations
are pending an endpoint decision" and NO invented controls — no seat
grid actions, no publish toggles, no bulk edits. Same shell, tabs, and
403 behavior as the rest of the console.
```

### UI-15 — Admin bookings `/admin` (Bookings section) — approved (FR-20, FR-28, FR-33, UC-10, US-09, US-12)

```text
Bookings section: "Find a booking" search by reference, passenger, or
trip; results table (reference, owner email, route, date, status chip,
total in BDT); selecting a row opens a detail panel with trip, seats,
passengers, fare snapshot, hold countdown while pending, payment history
for the booking, a plain-language state explanation for support
conversations, and a status timeline. Actions: "Apply cancellation" —
active per POL-01 (approved 2026-12-04), available only where the rules
allow it (denied at/after departure, BR-23). There is NO ticket download action in the admin console.
Empty state "No matching booking"; deep links to missing bookings show
404 without existence hints.
```

### UI-16 — Admin payments and audit `/admin` (Payments + Audit sections) — approved (FR-29, FR-21, UC-11; POL-08 approved 2026-12-04)

```text
Two console sections in one screen with tabs. Payments: read-only table
of all mock payment attempts — date, booking reference, method (mock
card / mock bKash / mock Nagad), amount in BDT, result chip
(success / failure / abandonment), and a read-only detail drawer; empty
"No payments yet"; a note "Read-only — Admin cannot create bookings or
refunds here". Audit: append-only event list — timestamp in Asia/Dhaka,
actor email and role, action, target record ID; filters by action type
and actor; note "Entries cannot be edited or deleted" and "Entries are retained for
1 year" (POL-08); empty "No audit events yet". Table from md,
stacked cards on mobile.
```

## 9. Preserved Features and Permissions (check every generated screen)

| Role | Must show | Must never show | Trace |
| --- | --- | --- | --- |
| Guest | Search, results, trip details, sign-in/register entry | Booking wizard past the auth gate; dashboards; payment screens | FR-01, FR-02, FR-03 |
| Passenger | Own bookings/tickets/payments only; wizard steps 5–9; PDF download for own confirmed bookings; sign-out | Any other account's data; admin console nav | FR-15, FR-36, NFR-07 |
| Admin | Catalog management; bookings lookup; payments view; audit log; sign-out | Booking creation; ticket-PDF download; inventory operations (deferred) | FR-37, INV-11, BC-15, 10 §12 |
| All | Server-set status chips; BDT integers with label; Asia/Dhaka times; mock methods only | Client-computed fares or statuses; real payment inputs | FR-11, FR-28, AD-04 |

Deferred or disabled elements (never design as active): admin inventory
operations (FR-19 deferral), PDF internals (PDF library choice open —
ticket is HTML-first), rate-limit-dependent copy (thresholds open).
Everything else above is approved 2026-12-04: cancellation (POL-01),
passenger fields (POL-05: name, age, phone), passenger-count cap (POL-04:
≤6), hold duration (POL-03: 10 min), post-departure rules (POL-06),
audit retention (POL-08: 1 year), sales-window greying (BR-04).

## 10. Flagged Gaps and Self-Check

Gaps (no decisions invented; mirrors 10 §12): route paths are proposed
only (repository layout accepted 2026-12-04 — `client/` paths still
proposed until scaffold); typed client aligns to the accepted
openapi.yaml contract; visual direction and status palette are
**proposed**, not approved decisions; no product name or brand assets are
approved (placeholder used); dark theme optional; PDF generation detail
deferred (library choice open); rate-limit thresholds open. No prompt
presents an open item as approved behavior.

Self-check (2026-12-04, once): every block maps to a 10 §2 page and, where
applicable, a §5 wizard step; navigation, responsive rules, state/error
mapping, accessibility, and component choices match 10 §3–§10; admin
inventory rendered as a placeholder per the FR-19 deferral; mock methods
match the contract enum (mock card / mock bKash / mock Nagad) and status
chips match server enums; permission table matches 03 §3 including the
Admin booking and PDF denials; only synthetic data specified; no code,
CSS, or implementation included; previous draft's missing-file flag and
the fixed 10-minute hold copy were removed on reconciliation with
10-ui-ux.md.
