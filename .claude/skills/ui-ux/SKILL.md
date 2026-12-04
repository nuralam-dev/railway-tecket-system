---
name: UI/UX
description: Apply the railway-ticket-system UI/UX and design-system specifications when creating or reviewing Next.js, Tailwind CSS, and shadcn/ui work — page inventory, navigation, responsive rules, booking wizard steps, dashboards, accessibility, loading/error/empty states, visual direction, design tokens, component inventory, and folder/naming conventions.
---

# UI/UX

`docs/10-ui-ux.md` (repository root) is the source of truth for presentation;
`docs/11-design-system.md` specifies its tokens, component inventory, and
structure. This skill points at them; it does not restate them. Load the
sections relevant to the task before writing or reviewing any UI.

## Workflow

1. Locate the page or flow in the spec's page inventory and role
   navigation rules (§2–§3). Confirm the acting role from 03-user-flows §3
   before adding any control — Admin never gets booking or PDF-download
   actions (FR-37), Guests never get dashboard or booking links.
2. Read the matching spec sections: booking work → §5; dashboards → §6;
   states → §7; accessibility → §8; styling → §9–§10; blocked features →
   §12.
3. Pull operations, enums, and the error shape from `docs/openapi.yaml`.
   Render server values only: fares, statuses, ownership, and hold expiry
   are never computed or trusted client-side (AD-04, FR-11, FR-28).
4. Build within the stack constraints: Next.js, Tailwind CSS,
   shadcn/ui tokens (no one-off colors), English copy, BDT amounts with
   server-provided integers, Asia/Dhaka times with zone labels.
5. For tokens, typography, colors, spacing, breakpoints, interaction
   states, component variants, shadcn mapping, custom railway components,
   and folder/naming rules, follow `docs/11-design-system.md` (DS/CMP IDs)
   — its values are proposed until approved; 10-ui-ux.md wins on any
   conflict.
6. Ship every data view with its loading, error, and empty states per §7;
   map `application/problem+json` fields (`code`, `errors[]`) to the
   §7 table instead of inventing error strings.
7. Meet §5/§8 acceptance: keyboard-only booking completion, 24×24 px
   targets, no page-level horizontal scroll at 360 px, seat states
   announced via accessible names, tested at 360×640 and 1366×768.
8. Do not implement gated UI (cancellation, admin inventory, extra
   passenger fields) until POL-01/POL-05 and the FR-19 deferral clear —
   show the disabled/explanatory state the spec prescribes.
9. New components must map to a CMP id in 11 §8 (or 10 §2 for pages) and
   land in the folder structure 11 §10 proposes; otherwise update the
   spec first.
10. If code and spec conflict, stop and flag the conflict; update
   `docs/10-ui-ux.md` / `docs/11-design-system.md` only with an approved
   change, and record it in `docs/roadmap.md` verification.

## References

- `docs/10-ui-ux.md` — specification (pages, nav, steps, states, a11y, visuals)
- `docs/11-design-system.md` — design tokens, component inventory (CMP-01–24), shadcn/ui mapping, folder structure, naming
- `docs/stitch-prompt.md` — reusable Stitch prompts rendered from 10-ui-ux.md
- `docs/openapi.yaml` — operations, enums, pagination, problem+errors
- `docs/03-user-flows.md` §3–§4 — role matrix and ownership
- `docs/02-requirements.md` — NFR-09 (accessibility), NFR-13 (responsiveness)
