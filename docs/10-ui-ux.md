# UI/UX Specification

Authority: [02-requirements.md](02-requirements.md) (FR/NFR/US),
[03-user-flows.md](03-user-flows.md) (JG/UC, role matrix, ownership),
accepted entries in [decisions.md](decisions.md), AD-04/AD-07 in
[05-architecture.md](05-architecture.md), and the REST contract in
[openapi.yaml](openapi.yaml). This document specifies what the client
presents; the server remains authoritative for identity, ownership, fares,
inventory, and payment state (AD-04). Requirement text is not restated here —
each row links its trace.

## 1. Stack and presentation constraints

| Constraint | Source |
| --- | --- |
| Next.js + TypeScript + Tailwind CSS + shadcn/ui | stack baseline (AGENTS.md; roadmap Phase 2); route/file layout per decisions 2026-12-04 (`client/`, `server/`, npm) |
| UI copy in English only; no localization beyond English/BDT | Decisions: *Bangladesh simulation*; *Currency and timezone* |
| Money displayed as server-computed whole BDT; no client-side fare math or edits | FR-11, FR-31, AD-04, BR-06 |
| Times displayed in Asia/Dhaka, zone labelled on departure, arrival, and hold expiry | FR-32; Decisions: *Currency and timezone* |
| All data fetched via [openapi.yaml](openapi.yaml) operations; typed client aligns to the contract (API contract accepted 2026-12-04) | decisions.md; AD-04 |
| Status chips and transitions rendered from server enums only (`pending_payment`, `confirmed`, `cancelled`) | FR-28, DM-09 |
| Session via Better Auth cookie; UI reflects the session role, never trusts it | POL-07 (accepted 2026-12-04), AD-07, FR-03 |

## 2. Page inventory

Routes are proposed presentation paths (repository layout **[OPEN]**); they
are not an approved contract.

| Page | Route (proposed) | Role | Traces |
| --- | --- | --- | --- |
| Search home | `/` | Guest | FR-01, FR-04, US-01, UC-01, JG-1 |
| Search results (compare) | `/search` | Guest | FR-04, FR-27, UC-01 |
| Trip details | `/trips/[scheduleId]` | Guest | FR-34, FR-05, UC-01 |
| Sign in / Register | `/sign-in`, `/register` | Guest | FR-02, UC-02, UC-12 |
| Booking wizard (steps in §5) | `/book/...` | Passenger (login-gated) | FR-02, FR-09, UC-03–UC-06, D1 |
| Passenger dashboard | `/dashboard` | Passenger | FR-15, FR-28, US-06, JG-2 |
| Booking detail | `/dashboard/bookings/[id]` | Passenger (owner) | FR-16, FR-29, US-11, FR-36 |
| Ticket view + PDF download | `/dashboard/bookings/[id]/ticket` | Passenger (owner) | FR-14, FR-15, NFR-06, UC-07 |
| Profile | `/dashboard/profile` | Passenger | Decisions: *Dashboards and PDF tickets* |
| Admin console (§6) | `/admin/...` | Admin | FR-18–FR-21, UC-09–UC-11 |

M3 frontend auth (2026-12-07): `/sign-in`, `/register`, and protected
`/dashboard`/`/admin` auth-only shells are implemented. Role navigation,
sign-out, loading/retry/denial, and safe local return URLs use cookie
sessions; business screens remain future milestones. OpenAPI takes
precedence over Stitch UI-02 for required registration name and duplicate
email status 422. Password recovery is not linked until its flow is
implemented. Verification evidence is in [roadmap.md](roadmap.md) M3.
| Error pages (§7) | `404`, `403`, sign-in required | All | NFR-04, openapi error shape |

Still deferred (blockers open): admin inventory UI (FR-19 deferral, see
openapi admin tag), PDF internals (library choice), rate-limit-dependent
copy — §12. Cancellation UI and passenger identity fields (POL-01,
POL-05) were approved 2026-12-04 and are no longer blocked.

## 3. Navigation

Homepage extension approved by explicit user request (2026-12-07): a hero,
synthetic popular routes, benefits, how-it-works, FAQ and footer accompany
the search form. In-page section navigation stays public for all roles.
Search validates inputs and explains the pending API integration; it does
not present invented live results or booking controls. This supersedes
Stitch UI-01's no-marketing-hero direction. See decisions.md.

- **Header (all roles):** product mark linking to search; auth area —
  Guest: *Sign in* / *Register*; Passenger: *Dashboard* + *Sign out*
  (FR-22, UC-02); Admin: *Admin console* + *Sign out*. Role links derive
  from the session; no client role-switching (FR-03, 03 §3).
- **Guest:** search is the only primary destination (03 §3: Guests view
  search only); no dashboard or booking links while signed out.
- **Passenger:** dashboard is the signed-in home; booking wizard is
  reached from search results, never from a persistent "Book" nav item.
- **Admin:** console uses tab/sidebar sections — Catalog, Inventory,
  Bookings, Payments, Audit. Admin views never offer booking creation or
  ticket-PDF download (FR-37, decision *Admin permission boundary*).
- **Booking wizard:** visible stepper with Back; Back is safe until the
  payment step starts; after that the UI re-syncs server state instead of
  trusting local history (AD-04, §5).
- Ownership: navigation never lists another user's resources; deep links
  to non-owned resources render 403/404 handling (FR-36, NFR-04, 03 §4).

## 4. Responsive layout rules

SiteFooter refinement (user-requested 2026-12-08): CMP-30 includes a public
planner invitation above responsive brand, explore navigation and simulation
information columns. Keep non-affiliation/no-real-payments notices and image
credits; include a back-to-main anchor. No invented support contacts, social
accounts, legal pages or role-specific booking actions. Stack on mobile.

PopularRoutes refinement (user-requested 2026-12-08): CMP-26 uses a
1/2/3-column card grid at mobile/`sm`/`lg`, destination image/location chips,
explicit origin/destination labels, example-train metadata and accessible
planner anchors. Keep six synthetic routes and the non-live disclosure;
do not invent fares, availability, ratings or schedules. Other sections stay
unchanged; local Next.js images use responsive sizes and lazy loading.

HomeFaq refinement (user-requested 2026-12-08): CMP-29 uses a stacked mobile
layout and a desktop introduction/accordion split. Keep all five factual
answers in native `details`/`summary` disclosures, numbered rounded cards,
visible keyboard focus and accent open states. A public `#search` link
returns to the planner; no support-service or live-booking claims are added.

HomeBenefits refinement (user-requested 2026-12-08): CMP-27 presents an
illustrative train-interior photo on the left and heading, description and
Easy Booking, Secure Reservations, Seat Selection, Digital Tickets on the
right. Stack image above copy on mobile; use a two-column feature grid from
`sm` and a split layout from `lg`. Upcoming features are explicitly labelled;
imagery does not represent an offered train service. Preserve other sections.

Homepage refinement (2026-12-07): fixed top navigation with an 80px
reserved content offset, visible anchor/focus clearance, subtle shadow
and a scrollable mobile navigation panel. Local licensed Bangladesh
train/destination photographs use Next.js Image with responsive sizes;
only the hero preloads, while below-fold photographs load lazily.

HowItWorks refinement (user-requested 2026-12-08): CMP-28 uses a full-width
cinematic local train background, dark navy overlay, centered white heading
and subtitle, and four static steps: Search Trains, Select Seats, Book Ticket,
Download Ticket. Keep the upcoming-feature disclosure; these are explanatory
cards, not booking controls. Stack on mobile, use two columns on tablet and
four on desktop with decorative dashed connectors. Glass surfaces and subtle
hover transitions are approved for this section only.

| Rule | Source |
| --- | --- |
| Target viewports 360×640 (mobile) and 1366×768 (desktop); layouts verified at both | NFR-13 |
| Zero page-level horizontal scroll at 360 px | NFR-13 |
| Interactive targets ≥ 24×24 CSS px | NFR-13 (WCAG 2.2 AA 2.5.8) |
| Tailwind breakpoints: `sm` 640, `md` 768, `lg` 1024 — single column below `md`, two-pane from `md` | presentation convention |

Per-page:

- **Search/results:** filter bar collapses into a shadcn `Sheet` below
  `md`; result cards stack vertically at 360 px, table rows from `md`.
- **Seat map:** the coach grid scrolls inside its own overflow container
  with a sticky legend; the page itself never scrolls horizontally
  (FR-06, NFR-13). Seats keep ≥ 24 px hit areas at 360 px.
- **Booking wizard:** stepper collapses to a compact progress indicator
  below `md`; one step visible at a time on mobile.
- **Dashboards:** `Table` from `md`; stacked cards below `md`; detail
  sections use `Accordion` rather than nested scroll areas.
- **Admin console:** sidebar from `lg`, top tabs below `lg`.

## 5. Booking steps (wizard)

Single journey per booking (decision *Unified search, one journey per
booking*); all server calls follow [openapi.yaml](openapi.yaml).

| # | Step | Behavior | Traces |
| --- | --- | --- | --- |
| 1 | Search | Guest allowed; validate origin ≠ destination and date present client-side, server re-validates | FR-01, BC-01, AD-06 |
| 2 | Results | Compare departure, arrival, class, fare; sort; filters: seat class, operator, departure window (`departFrom`/`departTo`); empty state §7 | FR-04, FR-27, UC-01 |
| 3 | Trip details | Stops, classes, per-segment availability before choosing | FR-34, FR-05, FR-08 |
| 4 | Auth gate | Booking requires login; redirect to sign-in and return to the wizard step | FR-02, UC-02, JG-1 |
| 5 | Seats | Manual: pick from coach layout; automatic: request assignment, display the server-assigned seat (FR-07). Multi-passenger: N seats in one hold, server enforces limits | FR-06, FR-07, FR-30, NFR-05, UC-03, UC-04 |
| 6 | Passengers | One entry per held seat; format hints only — server validates and owns fields | FR-10, AD-06, POL-05 **[OPEN]** |
| 7 | Review + hold | Server-computed fare breakdown in BDT; creating the hold returns `expiresAt` — show a countdown in Asia/Dhaka; never extend client-side | FR-09, FR-11, DM-13, POL-03 **[OPEN]** |
| 8 | Mock payment | Offer the contract's mock methods; outcomes success/failure; on failure keep the booking and allow retry while the hold is unexpired; reuse the same `Idempotency-Key` on retry and disable repeat submits | FR-12, FR-13, BR-19, NFR-02, UC-06 |
| 9 | Confirmation | Status, public reference, PDF download link, dashboard link | FR-14, FR-28, UC-07 |

Mid-flow rules: refresh restores state from GET endpoints; an expired hold
shows the expiry message and returns to step 3 (BR-19, G-02); abandoning
the tab is safe — expiry is server-side (T4). Duplicate submits are guarded
by the idempotency key plus disabled busy buttons (NFR-02, DM-13).

## 6. Dashboard structure

**Passenger** (`/dashboard`, owner-scoped — server enforces, UI only
renders; FR-36, NFR-07):

- Bookings list: status chips (`pending_payment` / `confirmed` /
  `cancelled`), reference, journey date, filters by status; empty state §7.
- Booking detail: journey, passengers, immutable fare snapshot, hold
  countdown while pending, payment history (FR-29), status timeline.
- Ticket: view + PDF download for confirmed bookings only (FR-14, NFR-06);
  PDF button absent for non-confirmed and for Admin (FR-37).
- Cancel entry: active — opens the approved flow; the server still
  enforces the rules (BR-23 no cancellation at/after departure; FR-17,
  POL-01 approved 2026-12-04, 02 §5).
- Profile: account basics from the session; no payment credentials exist
  (mock-only scope).

**Admin** (`/admin`, role `admin` only — 403 otherwise, FR-03):

- Catalog: tabs for operators, routes, trains, schedules, fares, coaches,
  seat layouts — create/update forms with inline validation; published
  catalog is protected server-side (UC-09, FR-18, FR-23–FR-26).
- Inventory: section present, content deferred with the FR-19 endpoint
  decision (see openapi admin tag **[OPEN]**).
- Bookings: search by reference, passenger, or trip; full detail for
  support; state explanation; cancellation action available per POL-01
  (approved 2026-12-04; UC-10, FR-20, FR-33, US-09, US-12).
- Payments: all mock attempts, read-only (FR-29 admin side, G-03, FR-37).
- Audit: append-only event list with actor and timestamp; retention note
  (FR-21, UC-11, POL-08 approved 2026-12-04 — 1-year retention).

## 7. Loading, error, and empty states

Every data view defines all three states.

**Loading**

- Skeletons for search results, dashboard lists, and the seat map; no
  full-page spinners for partial updates.
- Search shows a pending state within the NFR-08 target (p95 ≤ 1.5 s);
  mutations show busy buttons with action labels ("Processing
  payment…") and stay disabled to prevent double submits.

**Error** — render the API's `application/problem+json` (openapi `Problem`:
`code`, `detail`, `errors[]`):

| HTTP | UI handling |
| --- | --- |
| 400 / 422 | inline field errors from `errors[]`, focus the first invalid field |
| 401 | redirect to sign-in with return URL (UC-02) |
| 403 | denial panel — role or ownership refused (FR-36, FR-37, NFR-04) |
| 404 | not-found page; never leak whether a resource exists elsewhere |
| 409 | contextual message: hold expired → rebook (step 3); idempotency fingerprint conflict → reload stored result; state conflict → refresh detail (DM-13, BR-19) |
| 429 | "try again later" banner (NFR-08-adjacent throttling) |
| 5xx | generic retry banner; no stack traces or internals (security.md) |
| payment `failure` | distinct in-flow failure state with retry CTA — not a system error (FR-12, BR-19) |

**Empty**

- "No trips found" + relaxed-date/filter guidance (search results).
- "No bookings yet" + search CTA (dashboard).
- "No payment attempts yet" (booking detail); "No audit events yet"
  (admin audit); "No matches" for admin searches.
- Empty seat map (all taken): explain segment occupancy, offer nearby
  dates (FR-05).

## 8. Accessibility

- WCAG 2.2 AA; the entire booking flow completable keyboard-only
  (NFR-09) — wizard steps, seat grid (roving tabindex, arrow-key
  movement), dialogs (`Sheet`/`Dialog` focus trap and return), and PDF
  download link are keyboard operable.
- Seat states announced, not just colored: accessible names like "Coach A,
  seat 12, available / held / booked" (FR-05, NFR-05); disabled seats use
  `aria-disabled`, not removed focus.
- Every input has a visible label; errors linked via `aria-describedby`
  and announced (`aria-live`) — matches the 400/422 mapping in §7.
- Status conveyed by text + icon, never color alone (FR-28 chips).
- Contrast meets AA for text and UI components; targets ≥ 24×24 px
  (NFR-13); respect `prefers-reduced-motion` for stepper/skeleton
  transitions (presentation convention).
- Automated accessibility scan reports 0 critical issues (NFR-09).

## 9. Visual direction

- **Tokens:** canonical values in [11-design-system.md](11-design-system.md)
  (shadcn/ui theme over Tailwind CSS variables) — the single source for
  all components; no one-off hex values in pages.
- **Status palette (proposed, not an approved decision):** pending =
  amber, confirmed = green, cancelled = neutral/red — always paired with
  the status text (§8); exact chip values in
  [11-design-system.md](11-design-system.md) §4.
- **Money:** BDT integers from the API rendered with grouping and an
  explicit `BDT` label; fares visually emphasized on review and payment
  steps (FR-11, FR-31).
- **Time:** departure/arrival/hold-expiry show `Asia/Dhaka` on hover or
  as a persistent label on detail views (FR-32).
- **Seat map:** legend with shape/pattern cues plus color; states map to
  `available` / `held` / `booked` from the API only (DM-05).
- **Density:** comfortable tables on dashboards; compact stepper and
  summary cards during booking; consistent primary/secondary/destructive
  button hierarchy from shadcn/ui.
- Light theme required; dark theme optional (not required by any
  requirement).

## 10. shadcn/ui component mapping

| Need | shadcn/ui component |
| --- | --- |
| Forms (search, passengers, admin CRUD) | `form`, `input`, `select`, `checkbox`, `radio-group`, `label`, `calendar` |
| Lists and data (results, dashboards, audit) | `table`, `badge`, `skeleton`, `pagination`, `accordion` |
| Overlays (filters on mobile, dialogs, menus) | `sheet`, `dialog`, `dropdown-menu`, `tooltip` |
| Feedback | `alert`, `sonner` (toasts), `button` busy state |
| Navigation (wizard, admin sections) | `tabs`, stepper built from `badge`/`button` primitives |

Final component set lands with the scaffold (repository layout **[OPEN]**).

## 11. Verification viewports and acceptance

- 360×640 and 1366×768 walkthrough of JG-1/JG-2/JG-3; keyboard-only
  completion of UC-05/UC-06 (NFR-09, NFR-13).
- Ticket PDF matches database records (NFR-06) — verified against
  booking detail.
- Cross-user negative checks: non-owned deep links denied (NFR-04,
  FR-36); Admin never sees Book/PDF actions (FR-37).

## 12. Open items and deferrals (no decisions invented)

| Item | Status | Effect on UI |
| --- | --- | --- |
| Repository layout / route structure | accepted 2026-12-04 (`client/`, `server/`, npm) | §2 routes are proposed paths under `client/app` |
| API contract and shared types | accepted 2026-12-04 (`openapi.yaml` canonical, `/api/v1`; separate types + Zod) | typed client aligns to openapi.yaml; Zod validates at the boundary |
| POL-01 cancellation/refund tiers | approved 2026-12-04 | cancel button active; tiers and post-departure rule per 04 §9 |
| POL-03 hold duration | approved 2026-12-04 | countdown uses API `expiresAt` (10-min default) |
| POL-05 passenger fields | approved 2026-12-04 | step 6 fields: name, age, phone |
| POL-04 booking limits | approved 2026-12-04 | passenger-count cap ≤6; contract `maxItems` aligns |
| POL-06 departure/no-show | approved 2026-12-04 | no cancellation control once departed (BR-23) |
| POL-08 audit retention | approved 2026-12-04 | audit list shows 1-year retention note |
| FR-19 admin inventory UI | deferred 2026-12-04 | section placeholder; no invented operations (openapi admin tag) |
| BR-04 sales window | approved 2026-12-04 | search may grey out closed sales (not required in MVP) |
| Rate-limit thresholds | open (no NFR) | no client-side throttling assumed |
| PDF library | criteria approved 2026-12-04; choice open | ticket view is HTML-first; PDF generation detail deferred |
| Dark theme | not required | optional |
