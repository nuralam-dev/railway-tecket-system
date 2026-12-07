# Design System Specification — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Draft — proposed design system derived from the UI/UX specification; no implementation |
| Date | 2026-12-04 |
| Derived from | [10-ui-ux.md](10-ui-ux.md) (§1 constraints, §4 breakpoints, §7 states, §8 accessibility, §9 visual direction, §10 component mapping), [stitch-prompt.md](stitch-prompt.md) (UI-00 design-system prompt), [openapi.yaml](openapi.yaml) (status/result enums, `Problem` shape), [02-requirements.md](02-requirements.md) (NFR-09, NFR-13) |
| Related | [09-quality.md](09-quality.md) (AC-25, AC-26), `ui-ux` skill, [Roadmap](roadmap.md) |

Scope: token-level presentation design — typography, colors, spacing,
breakpoints, interaction states, accessibility rules, the reusable
component inventory with variants, shadcn/ui mapping, custom railway
components, and the proposed component folder structure and naming
conventions. [10-ui-ux.md](10-ui-ux.md) states presentation *direction*
(pages, nav, steps, states, visual intent); this document specifies the
*values and structure* behind it. Where the two differ, 10-ui-ux.md wins
and the difference is flagged (§12), not silently reconciled. Excluded:
application code, CSS, dependencies, and any route or API contract
(repository layout and API contract accepted 2026-12-04).

ID scheme: **DS** = token or system decision, **CMP** = component.
Status: **proposed** (visual/structural default, not an approved
decision), **approved derivation** (follows an approved requirement or
10-ui-ux rule).

## 1. Sources and Flagged Missing References

| Reference | State | Use here |
| --- | --- | --- |
| [10-ui-ux.md](10-ui-ux.md) §9–§10 | available — authority for direction and component mapping | constraints, palette intent, component mapping table |
| [stitch-prompt.md](stitch-prompt.md) UI-00 | available — Stitch design-system prompt | intended look: deep navy headers/bands, blue interaction accents, white cards on a light slate page, flat, 4 px grid, status palette |
| Stitch generated mockups/exports | **missing** — no exported designs (HTML/PNG/Figma or any `design/` asset) exist in the repository | cannot be token-extracted; nothing is traced to a rendered screen |
| Brand assets, product name, approved hex values | **missing** — no decision approves a brand or primary color | product name and primary accent stay placeholders (§4) |
| Design-token file (JSON/CSS from a design tool) | **missing** — not produced by any approved process | tokens below are hand-authored proposals |

Flagged, not resolved: token values in §2–§5 are **proposed** because
[10-ui-ux.md](10-ui-ux.md) §9 marks the status palette as "proposed, not an
approved decision" and no Stitch output exists to validate them. Approval
of this document (or real Stitch exports added to the repository) closes
the gap.

## 2. Design Tokens (DS-01) — proposed

Tokens follow the shadcn/ui convention (10 §9): defined once as Tailwind
CSS variables, consumed only through token utilities — no one-off hex,
px- colors, or arbitrary values in pages.

| Token family | Convention | Trace |
| --- | --- | --- |
| Color | Semantic CSS variables (`background`, `foreground`, `muted`, `border`, `primary`, `destructive`, `status-*`, `seat-*`) — never raw palette names in components | 10 §9 |
| Typography | `font-sans` token = Inter or system sans; size/weight/line-height tokens per §3 | 10 §9 |
| Spacing | 4px base unit; every margin/padding is a multiple of 4 (stitch UI-00: 4 px spacing grid) | stitch UI-00; 10 §9 density |
| Radius | `sm` 4px (inputs, badges), `md` 8px (cards, buttons), `lg` 12px (dialogs, panels), `full` (chips, avatars) | stitch UI-00 |
| Shadow/elevation | Flat by default; one elevation level reserved for overlays (dialog, sheet, toast) | 10 §9 "minimal shadows" |
| Motion | Short transitions 150–200ms; disabled under `prefers-reduced-motion` | 10 §8 |
| Z-index | base → sticky header → overlay (dialog/sheet) → toast; no other layers | 10 §3 sticky shell |
| Size | `--target-min: 24px` — the minimum interactive target everywhere | NFR-13 (WCAG 2.2 AA 2.5.8) |

Homepage refinement (user-approved 2026-12-07): the fixed shared header
may use one subtle navy-tinted shadow. Its reserved height is 80px;
content and anchor offsets use the same CSS token. Header z-index 40,
skip-link z-index 50; mobile navigation scrolls within the remaining
dynamic viewport. Destination photographs use consistent 3:2 crops;
the hero uses a 4:3 crop, existing radii and semantic colors.

CMP-28 refinement (user-approved 2026-12-08): reuse `navy` and
`primary-foreground` for the photographic overlay, translucent glass cards,
white text and borders. Backdrop blur, existing card radii, 200ms hover
transitions and a small upward hover translation are scoped to this section;
disable transitions and translation under `prefers-reduced-motion`.
The local background loads lazily through Next.js Image with `sizes="100vw"`.

## 3. Typography (DS-02) — proposed

CMP-30 refinement (user-approved 2026-12-08): navy surface, primary-foreground
text, translucent white icon tiles and borders; card/foreground planner CTA
with accent hover. Token-based spacing and radii, 200ms color transitions
disabled under reduced motion, visible keyboard focus. No gradients/shadows.

CMP-26 refinement (user-approved 2026-12-08): use existing large homepage
headings, `card`/`border` surfaces, `muted` metadata, `accent` icon tiles and
primary planner links. Existing rounded corners, 200ms border/color/image
hover transitions and reduced-motion overrides; no decorative shadows or
gradients. Location chips use a near-opaque card surface for photo contrast.

CMP-29 refinement (user-approved 2026-12-08): match homepage section headings,
use `card`/`border` disclosure surfaces, `accent`/`accent-foreground` for
number and icon tiles and open-state accents, `muted` for the planner prompt.
Use existing radii, 200ms color/icon transitions and reduced-motion overrides.
No decorative shadows or gradients.

CMP-27 refinement (user-approved 2026-12-08): use `muted` for the neutral
section surface, `card` for feature hover, `accent`/`accent-foreground` for
Lucide icon tiles, existing rounded corners, generous token-based spacing
and 200ms color/border transitions disabled under reduced motion. No shadows
or gradients. The local illustrative image uses lazy Next.js Image with
responsive sizes and a reserved aspect ratio.

| Role | Size (desktop / mobile) | Weight | Line height | Use |
| --- | --- | --- | --- | --- |
| Display | 24 / 20 px | 600 | 1.2 | Page titles, confirmation headline |
| Heading | 20 / 18 px | 600 | 1.3 | Section and card titles |
| Subheading | 16 px | 600 | 1.4 | Step titles, panel headers |
| Body | 14 px | 400 | 1.5 | Default copy, table cells |
| Label | 13 px | 500 | 1.4 | Form labels, filter labels |
| Caption | 12 px | 400 | 1.4 | Hints, timestamps, zone notes |
| Numeric (money, countdown) | 14–20 px | 600 | 1.4 | Tabular numerals so BDT amounts and countdowns align |

Rules: money renders as grouped whole integers with an explicit `BDT`
label (FR-31, 10 §9); times render with an `Asia/Dhaka` label on
departure, arrival, and hold expiry (FR-32); UI copy English-only
(10 §1); headings never carry status — status uses chips (§8).

## 4. Colors (DS-03) — proposed (10 §9 marks the palette proposed)

| Token | Value (proposed) | Meaning / use | Trace |
| --- | --- | --- | --- |
| `background` | slate-50 | Page surface | stitch UI-00 |
| `card` | white | Cards, panels, tables | stitch UI-00 |
| `foreground` | slate-900 | Primary text | stitch UI-00 |
| `navy` | `#0B1B33` (proposed) | Header/footer bands, search-home band, strong headings — solid fill, no gradient | stitch UI-00 "deep navy headers" |
| `muted-foreground` | slate-500 | Secondary text, captions | stitch UI-00 |
| `border` | slate-200 | Dividers, input borders, table rules | stitch UI-00 |
| `primary` | `blue-700` #1D4ED8 (proposed single accent; final value waits on the brand decision — §1) | Primary CTA fills, links, active nav, selected seat | stitch UI-00 "blue interaction accents"; 10 §9 |
| `status-pending` | amber-500 | `pending_payment` chip, open attempts, hold countdown warning | 10 §9 |
| `status-confirmed` | green-600 | `confirmed` chip, success outcomes | 10 §9 |
| `status-cancelled` | zinc-500 + red-600 for destructive | `cancelled` chip; destructive text | 10 §9 |
| `status-neutral` | zinc-500 | Abandoned/neutral outcomes | 10 §9 |
| `destructive` | red-600 | Destructive buttons, failures, errors | 10 §10 hierarchy |
| `seat-available` | card surface + border | Free seats | 10 §9 |
| `seat-selected` | primary accent ring | Passenger selection | stitch UI-06 |
| `seat-held` | amber-100 fill / amber-700 text | Seats on hold (server state `held`) | DM-05 |
| `seat-booked` | zinc-300 fill | Occupied (server state `booked`) | DM-05 |

Rules: status color is **never** the only signal — always paired with
status text and an icon (10 §8); seat colors are reinforced with a shape/
pattern cue in the legend (10 §9); contrast of text and UI components
meets WCAG 2.2 AA (10 §8). Dark theme is optional and unspecified (10 §12).

## 5. Spacing, Breakpoints, and Layout (DS-04–DS-06) — approved derivation from 10 §4

| Token | Value | Trace |
| --- | --- | --- |
| Spacing scale (DS-04) | 4, 8, 12, 16, 24, 32, 48 px — component padding: sm 8, md 16, lg 24; page gutters: 16 px mobile, 24–32 px desktop | stitch UI-00 (4 px grid); NFR-13 |
| Breakpoints (DS-05) | `sm` 640, `md` 768, `lg` 1024 — single column below `md`, two-pane from `md`; admin sidebar from `lg`, top tabs below `lg` | 10 §4 (presentation convention) |
| Layout (DS-06) | Viewports 360×640 and 1366×768; **zero page-level horizontal scroll at 360 px**; content max-width ~1200 px on desktop; filters collapse into a `Sheet` below `md`; tables from `md`, stacked cards below `md`; seat map scrolls inside its own container with a sticky legend | NFR-13; 10 §4 |

Per-page rules (seat map, wizard stepper, dashboards, admin console) are
owned by 10 §4 — this section repeats only the shared tokens.

## 6. Interaction States (DS-07) — approved derivation (10 §7–§8)

| State | Behavior | A11y rule |
| --- | --- | --- |
| Default | Resting style from tokens | Visible label on every input |
| Hover | Subtle surface/border change; never the only affordance | Pointer targets ≥ 24×24 px |
| Focus | `focus-visible` ring using `primary`, 2px offset | Ring always visible for keyboard |
| Active/pressed | Slight surface change; no layout shift | — |
| Disabled | Muted fill + **explanatory tooltip** for controls the rules disable (e.g. "Cancellation unavailable after departure", BR-23) — never a hidden control that would exist when enabled, and never an active-looking one | `aria-disabled`, still focusable |
| Loading/busy | Skeletons for data; busy buttons keep their label and become "Processing payment…" and stay disabled (prevents double submits) | Announce via `aria-live` |
| Selected | Accent ring + check/icon (seat chosen, tab active, filter chip) | Text/icon accompany color |
| Error | Inline field error from API `errors[]`, focus moves to first invalid field; page-level problem banner for 4xx/5xx per 10 §7 | `aria-describedby` + `aria-live` |
| Empty | Friendly message + one next action (10 §7 copy) | Announced as content, not an error |
| Success | Confirmation chip + toast (`sonner`) | Text + icon |

## 7. Accessibility Requirements (DS-08) — approved derivation (NFR-09, NFR-13, 10 §8)

- WCAG 2.2 AA; the whole booking flow completable keyboard-only (NFR-09).
- Seat grid uses roving tabindex with arrow-key movement; disabled seats
  use `aria-disabled` (never removed from the tab order); accessible
  names follow "Coach A, seat 12, available / held / booked".
- Dialogs and `Sheet`s trap focus and return it to the trigger.
- Inputs: visible label; errors linked with `aria-describedby` and
  announced (`aria-live`); status chips text + icon, never color alone.
- Contrast AA for text and components; targets ≥ 24×24 CSS px; respect
  `prefers-reduced-motion`; automated scan reports 0 critical issues
  (NFR-09).

## 8. Component Inventory and Variants (proposed)

shadcn/ui mapping column restates the need→component mapping from
10 §10; custom rows are specified in §9.

| CMP | Component | Variants | Key states | shadcn/ui mapping | Traces |
| --- | --- | --- | --- | --- | --- |
| CMP-01 | Button | primary, secondary, destructive, ghost, link; sizes sm/md; icon-only | default, hover, focus, disabled, busy | `button` | 10 §10 |
| CMP-02 | StatusChip | booking status `pending_payment`, `confirmed`, `cancelled`; payment result `success`, `failure`, `abandonment` (server enums, DM-11); role badge | default, emphasized | `badge` (custom variants) | FR-28, DM-11 |
| CMP-03 | Field wrapper | input, select, date, checkbox, radio group, textarea | label, hint, error, disabled, required | `form`, `input`, `select`, `calendar`, `checkbox`, `radio-group`, `label` | 10 §10, §8 |
| CMP-04 | SearchCard | desktop inline, mobile stacked | validation, submit busy | composition of CMP-03 + CMP-01 | UC-01 |
| CMP-05 | TripResultCard / ResultsTable | card (mobile), table row (from `md`) | loading skeleton, empty, error, unavailable | `table`, `skeleton` + card | FR-04, FR-27 |
| CMP-06 | FilterBar | desktop rail, mobile `Sheet` | applied chips, clear-all, empty result | `sheet`, `select`, `button` | 10 §4 |
| CMP-07 | ProblemErrorBanner | 400/422 field, 401 redirect, 403 denial, 404 page, 409 contextual, 429, 5xx retry | dismissible, retry | `alert` + CMP-03 | 10 §7, openapi `Problem` |
| CMP-08 | EmptyState | illustration variants: no trips, no bookings, no payments, no audit, no matches, seats full | default, with CTA | composition + icon | 10 §7 |
| CMP-09 | Toast | success, error, conflict, rate-limited | auto-dismiss, stacked | `sonner` | 10 §10 |
| CMP-10 | Stepper | desktop full, mobile compact | current, complete, error-at-step | `badge`/`button` primitives | 10 §5 |
| CMP-11 | SeatMap: coach tabs + seat grid + legend | coach tab bar, seat grid, legend | available, held, booked, selected, focus, conflict-refresh | composition (custom) | FR-06, DM-05 |
| CMP-12 | RouteStopsDiagram | vertical (mobile), horizontal (desktop) | past/next stop emphasis | composition (custom) | FR-34 |
| CMP-13 | SegmentAvailabilityPill | available, limited, none | hover tooltip with segments | `tooltip` + `badge` (custom) | FR-08 |
| CMP-14 | FareSummary | review rail (sticky), compact header | updating, emphasized total | composition (custom) | FR-11 |
| CMP-15 | HoldCountdown | inline, prominent (review/payment) | live, expiring (warning), expired | composition (custom) | FR-09, DM-13 |
| CMP-16 | PassengerCard | one per held seat; approved fields (name, age, phone) | complete, invalid, server-conflict | CMP-03 group | FR-10, POL-05 approved 2026-12-04 |
| CMP-17 | MockPaymentPanel | method cards: mock card / mock bKash / mock Nagad | idle, busy, success, failure-with-retry, expired | composition (custom) | FR-12, openapi `method` enum |
| CMP-18 | TicketCard / TicketView | preview card, full ticket page | confirmed-only actions, PDF busy/error | composition (custom) | FR-14, NFR-06 |
| CMP-19 | BookingCard / BookingTable | card (mobile), table (from `md`); status filters | pending/confirmed/cancelled, empty | `table`, `badge`, `accordion` | FR-15 |
| CMP-20 | PaymentHistoryTable | owner view, booking view, admin view (read-only) | result chips, empty | `table`, `pagination` | FR-29 |
| CMP-21 | AuditEventTable | admin, filters by actor/action | append-only note, empty | `table`, `select` | FR-21 |
| CMP-22 | AdminSectionNav | sidebar (`lg`+), top tabs (below `lg`) | active section, 403 | `tabs` + `dropdown-menu` | 10 §3 |
| CMP-23 | Dialog / Sheet / Tooltip / Menu | confirm destructive, filters, hints | focus trap, return focus | `dialog`, `sheet`, `tooltip`, `dropdown-menu` | 10 §8, §10 |
| CMP-24 | Pagination | table pagination | disabled bounds, loading | `pagination` | 10 §10, openapi paging |

## 9. Custom Railway Components (proposed)

Homepage presentation extension (2026-12-07, explicit user request):
**CMP-25 HomeHero**, **CMP-26 PopularRoutes**, **CMP-27 HomeBenefits**,
**CMP-28 HowItWorks**, **CMP-29 HomeFaq**, **CMP-30 SiteFooter**.
These are static section compositions of existing tokens, icons and cards;
CMP-04 SearchCard owns local input state. Native select/date/details
controls provide keyboard behavior without additional dependencies.

Not covered by stock shadcn/ui — built from primitives, kept in
`components/railway/` (§10), and driven only by server values:

| Component | Why custom | Server source |
| --- | --- | --- |
| CMP-11 SeatMap (grid, coach tabs, legend) | Segment-based seat states and keyboard grid have no stock equivalent | `getSeatMap` / `getAvailability` (`available`/`held`/`booked`) |
| CMP-12 RouteStopsDiagram | Ordered-stop journeys (`seq`, arrival/departure) | route `stops[]`, schedule `stopTimes[]` |
| CMP-13 SegmentAvailabilityPill | Boarding→alighting interval summary | availability per segment (FR-08) |
| CMP-14 FareSummary | Whole-BDT server-computed totals, never client math | booking `fareSnapshot` (FR-11, AD-04) |
| CMP-15 HoldCountdown | Counts down to server `expiresAt`; must never extend client-side | hold expiry (DM-06, 10 §5) |
| CMP-17 MockPaymentPanel | Simulation methods and outcomes are domain-specific | `method` enum; `result` enum |
| CMP-18 TicketCard | Ticket fields (reference, journey, seats, fare) must match the PDF | booking + `getTicketHtml` |
| CMP-10 Stepper, CMP-02 StatusChip | Wizard steps and server status enums are domain language | 10 §5; `pending_payment`/`confirmed`/`cancelled` |

## 10. Component Folder Structure and Naming (DS-09) — proposed

Repository layout accepted 2026-12-04 (AD-10: `client/`, `server/`,
npm; 10 §1); the tree below is the client-app proposal and matches the
decision.

```text
client/
  app/                      # routes (route paths proposed in 10 §2)
  components/
    ui/                     # shadcn/ui primitives, one folder-level file per component
    railway/                # custom railway components (§9)
    layout/                 # Shell, Header, RoleNav, Footer
    booking/                # wizard composites: SeatsStep, PassengersStep, ReviewStep, PaymentStep
    dashboard/              # BookingCard, PaymentTable, TicketView
    admin/                  # CatalogTabs, BookingsLookup, AuditTable
  tokens/                   # design-token definitions (Tailwind CSS variables) — single source per DS-01
```

Naming conventions:

- **shadcn/ui files** keep the library's lowercase kebab names
  (`button.tsx`, `sonner.tsx`) inside `components/ui/`; consumers import
  from `@/components/ui/*` and never edit primitives in place — wrap
  instead.
- **Custom and composite components**: PascalCase file and export
  (`SeatMap.tsx`, `HoldCountdown.tsx`); one component per file; props
  type exported as `<Name>Props`.
- **Variants** are a typed `variant`/`size` union prop mapped to token
  classes — no inline hex, no arbitrary values (DS-01, 10 §9).
- **Composition rule:** `components/ui/` contains no business logic or
  API calls; feature components fetch/render server values only (AD-04);
  routes compose components, components do not import routes.
- **Status and result labels** come from the server enums via one shared
  label map (never scattered string literals) — chips and result cells
  stay consistent (FR-28, DM-11).
- Every new component is registered against a §8 CMP id (file header
  comment) so the inventory stays auditable; a component without a CMP id
  needs a spec update first — this document plus 10-ui-ux.md are the
  review baseline.

## 11. Acceptance

- Keyboard-only completion, 24×24 px targets, no page-level horizontal
  scroll at 360 px, 0 critical accessibility scan issues — AC-25, AC-26,
  NFR-09, NFR-13; walkthroughs per 10 §11.
- Token discipline: no one-off colors in pages (NFR-14 boundary check
  extends to a color-literal scan when tooling exists — proposed; runner
  approved 2026-12-04 (Vitest, 12-roadmap §3).

## 12. Open Items and Self-Check

Open (flagged, not decided): Stitch exports missing (§1) — all values
proposed; no brand/product name or approved primary color; repository
layout and API contract accepted 2026-12-04 (§10 tree matches); dark
theme optional and unspecified; PDF library open (ticket is HTML-first,
10 §12); component set lands with the scaffold (10 §10).

Self-check (2026-12-04, once): DS-01–DS-09 and CMP-01–CMP-24 are unique
and contiguous; no value contradicts 10-ui-ux.md (breakpoints, palette
intent, state and error tables, a11y rules, component mapping reused from
§7/§8/§9/§10); token values not fixed by any source are marked proposed;
missing design references are listed rather than assumed; no code, CSS,
or dependency introduced; permissions and server-authority reminders
carried unchanged (AD-04, FR-37); roadmap records the evidence.
