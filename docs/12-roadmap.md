# Implementation Roadmap — Railway Ticket Booking System

| Field | Value |
| --- | --- |
| Status | Implementation plan and canonical gates; current task status/evidence in roadmap.md |
| Date | 2026-12-04 |
| Derived from | [roadmap.md](roadmap.md) (phases and status), [decisions.md](decisions.md) (accepted entries, Open items), [05-architecture.md](05-architecture.md) (AD-01–AD-12), [09-quality.md](09-quality.md) (AC, CT, RG gates), [08-security.md](08-security.md) (SEC), [10-ui-ux.md](10-ui-ux.md) / [11-design-system.md](11-design-system.md) (UI) |
| Related | [AGENTS.md](../AGENTS.md) (working instructions), [docs/README.md](README.md), [openapi.yaml](openapi.yaml), [security.md](security.md) |

Scope: execution plan — milestones mapped to the existing roadmap phases,
task dependencies, per-milestone acceptance gates, and the coding
standards for implementation (TypeScript, module boundaries, naming,
validation, error handling, testing, Git workflow, security). This document
does not contain application code or choose unresolved tooling such as
the PDF library. Accepted layout/package-manager/test/API choices live in
decisions.md; implementation and verification evidence live in roadmap.md.

Division of authority (no instruction is duplicated):

- **[roadmap.md](roadmap.md)** — task status and verification evidence;
  the only place status changes. Phases carry milestone IDs (M0–M8) that
  point here.
- **This file** — dependency order, acceptance gates, and coding
  standards; detail lives with the owning spec, referenced by ID.
- **[AGENTS.md](../AGENTS.md)** — concise working instructions for
  agents; it links here instead of restating standards.
- Spec docs own design (architecture, data model, security, quality,
  UI). If any two disagree, flag the conflict — do not pick silently.

## 1. Milestones and Dependencies

| Milestone | Scope (roadmap phase) | Depends on | Blocked until | Primary specs |
| --- | --- | --- | --- | --- |
| M0 | Phase 0 — Workspace | — | done (guardrails, docs) | AGENTS.md, security.md |
| M1 | Phase 1 — Requirements and architecture | M0 | blockers resolved 2026-12-04 (POL-01–POL-06/POL-08, repository layout, package manager, API contract, test strategy accepted); M1 closes when the remaining Phase 1 task (data-model approval) completes | 01–07, 10, 11 |
| M2 | Phase 2 — Scaffold | M0; decisions accepted 2026-12-04 (repository layout + package manager, API contract) | done — G-M2 passed 2026-12-07 (lint/typecheck/tests green both apps; Vitest per accepted test strategy) | AD-10, AD-11, AD-12 |
| M3 | Phase 3 — Identity | M2; POL-07 already resolved | done — G-M3 passed/closed 2026-12-08; CSRF and revised hybrid throttle verified; evidence in roadmap.md | 08 §2–§6, 05 AD-07/AD-08 |
| M4 | Phase 4 — Search and schedules + synthetic seed | M2 (guest-facing; M3 for the signed-in shell) | test strategy accepted 2026-12-04 (NFR-10 evidence via Vitest) | 06 §4, 09 §6, NFR-10 |
| M5 | Phase 5 — Seat inventory | M3 (owner of holds), M4 (schedules) | — (POL-03 approved 2026-12-04) | 06 §5, 07, AD-11 |
| M6 | Phase 6 — Bookings and fares | M5 | PDF library choice (criteria approved 2026-12-04; POL-02/04/05 approved) | 04 §2, 06 §6, 10 §5 |
| M7 | Phase 7 — Payments (mock) | M6; POL-03 (approved) for expiry timing | — (POL-06 post-departure gate and POL-01 refunds approved 2026-12-04) | 07 §4, 08 §8, AD-09 |
| M8 | Phase 8 — Admin and hardening | M3, M6 | non-auth rate-limit thresholds decision (08 §6; auth limits approved 2026-12-07); FR-19 inventory UI deferral (10 §12); POL-08 approved 2026-12-04 | 05 AD-02, 08 §11, 10 §6 |

```mermaid
flowchart LR
    M0 --> M1 --> M2
    M2 --> M3 --> M5
    M2 --> M4 --> M5
    M5 --> M6 --> M7
    M3 --> M8
    M6 --> M8
```

Critical path: M1 decisions → M2 → M3 → M5 → M6 → M7 → M8. UI/design work
(10/11, `ui-ux` skill) proceeds from M4 onward; the policy-gated UI
(cancellation, passenger fields, retention notes) was unblocked when its
POL was approved 2026-12-04 (10 §12) — only FR-19 admin inventory and PDF
internals stay deferred. Cancellation and refund features (FR-17, FR-33,
FR-35 — P1) are buildable now that POL-01 is approved.

## 2. Acceptance Gates

Each milestone closes only when its gate passes and the evidence is
recorded in [roadmap.md](roadmap.md) (AGENTS Verification). Gate criteria
are reused from [09-quality.md](09-quality.md) §7 (RG) and §2 (AC).

The named gate tests do not waive mandatory security controls. G-M3's
2026-12-07 review retained account-based throttling and separate CSRF proof
as blockers. Both are now implemented/tested under the approved revised
hybrid policy; G-M3 passed 2026-12-08 (roadmap.md). No mandatory control
was waived or deferred to obtain closure.

| Gate | Milestone | Criteria | Trace |
| --- | --- | --- | --- |
| G-M0 | M0 | Permission guardrails verified; docs indexed | roadmap Phase 0 evidence |
| G-M1 | M1 | Every spec needed by M2+ is approved (POL-01–POL-06/POL-08 and layout/contract/test strategy accepted 2026-12-04); remaining open items listed in decisions.md; no unresolved doc conflicts | decisions.md |
| G-M2 | M2 | Lint, type check, and test runner run green from day one; commands documented in `README.md`/`AGENTS.md`; **RG-01** | NFR-14, roadmap Phase 2 |
| G-M3 | M3 | AC-03, AC-04; IT-01–IT-04; ST-01, ST-10 (auth negatives, session lifecycle) | NFR-04, NFR-11 |
| G-M4 | M4 | AC-01, AC-02, AC-28 (fixtures exercise multi-operator/segments/peak demand); UT-01, UT-06 | NFR-10, S9 inputs |
| G-M5 | M5 | AC-06, AC-07; CT-01–CT-04 (0 oversells, 0 partial reservations at 100 conflicting requests); IT-05, IT-08 | NFR-01, NFR-15, S1, S2 |
| G-M6 | M6 | AC-05, AC-14–AC-16; UT-02, IT-06; keyboard/viewport passes on the wizard | NFR-05–NFR-07, NFR-09, NFR-13 |
| G-M7 | M7 | AC-09–AC-13; CT-05–CT-11, CT-14–CT-15 (races, retries, idempotency); IT-07, IT-10, IT-11 | NFR-02, NFR-03, S3, S4 |
| G-M8 | M8 | **RG-02–RG-08**: AC-22 load (50 users, p95 ≤ 1.5 s), AC-23 security review, AC-24 log scan, AC-25/AC-26 UI, docs sync; RG-08 policy holds satisfied 2026-12-04 | 09 §7 |
| G-MVP | release | P0 set (AC-01–AC-17, AC-19–AC-28) with RG-01–RG-08 green | 09 §7 |

## 3. Coding Standards

Status column: **approved** (requirement or accepted decision) /
**proposed** (default awaiting scaffold or a decisions entry). Each row
links its canonical source — standards are not restated here.

| Area | Standard | Status | Canonical source |
| --- | --- | --- | --- |
| TypeScript | 0 lint errors, 0 type errors in the gate; strict compiler settings from the scaffold | approved (NFR-14); strict config proposed | 02 NFR-14; test strategy accepted 2026-12-04 |
| Module boundaries | Acyclic dependencies, public interfaces only; Booking is the sole booking-lifecycle orchestrator; no cross-module internal imports | approved bar (NFR-14) over AD-03 | 05 AD-02, AD-03; architecture.md |
| Naming | shadcn files lowercase kebab in `components/ui/`; custom/composite components PascalCase, one per file, `<Name>Props`; typed `variant`/`size` unions; register each component against a CMP id; server enums (snake_case) come from one shared label map | proposed | 11 §10, §8 |
| Input validation | Validate body, query, params, headers at the API boundary; reject unknown/malformed fields; per-collection JSON Schema as defense in depth; safe RFC 9457 errors without internals | baseline (Zod approved 2026-12-04) | 08 SEC-04; decisions (Zod); 06 §1; openapi |
| Error handling | One `application/problem+json` shape (`type/title/status/code/detail/errors[]`); map codes to the UI table; payment `failure` is an in-flow state, not an error page | approved | NFR-11; openapi `Problem`; 10 §7 |
| Data authority | Server-computed fares, server-set statuses and ownership, server-owned payment results, atomic conditional writes, idempotency keys on mutations | approved | AD-04, AD-06, AD-09; 07 |
| Testing | Levels, scenarios (UT/IT/E2E/ST/CT), fixtures, and release gates per spec; tooling from the accepted test strategy (Vitest, 2026-12-04); evidence per milestone gate (§2) | approved (Vitest) | 09; decisions (test strategy) |
| UI implementation | Follow 10 §2–§10 and 11 tokens/components; keyboard-only and viewport acceptance; disabled controls only where the approved rules disable them (10 §12); use the `ui-ux` skill | approved | 10, 11; skill `ui-ux` |
| Git workflow | One roadmap task per change; scoped diffs; docs updated in the same change as the code; conventional subject prefix (`feat`, `fix`, `docs`, `test`, `chore`) as in existing commits; `git diff --check` clean; no secrets or real payment data in commits | approved (AGENTS) + prefix proposed | AGENTS.md; 08 SEC-07 |
| Security | `security.md` non-negotiables every task; 08 controls (SEC-01–SEC-11) and the review checklist; conflicts flagged in 08 §13; permission configs untouched | baseline / approved | security.md, 08 |

## 4. Alignment with Existing Docs

- [roadmap.md](roadmap.md) phases carry (M0)–(M8) tags and link here for
  dependencies, gates, and standards; status and evidence stay there.
- [AGENTS.md](../AGENTS.md) carries concise implementation instructions
  that point at this file and the canonical specs; its security guardrails
  and critical rules are unchanged.
- Approval statements follow [decisions.md](decisions.md): architecture
  baseline, auth (Better Auth), mock payments, payment retry, repository
  layout (`client/`, `server/`, npm), API contract (`/api/v1`,
  `openapi.yaml` canonical, separate types + Zod), test strategy (Vitest),
  and POL-01–POL-06/POL-08 are accepted (2026-12-04); auth rate limits
  accepted 2026-12-07; remaining open: non-auth rate-limit thresholds,
  product name, concrete PDF library.

## 5. Flagged Gaps and Self-Check

Gaps (carried, not decided): non-auth rate-limit thresholds (08 §6); concrete
PDF library selection (criteria accepted 2026-12-04); product name and
brand assets; FR-19 inventory UI deferral; no design exports (11 §1).
G-M3's prior account-throttle/CSRF gaps are resolved (2026-12-08).
Resolved 2026-12-04: repository layout/package manager, API contract,
test strategy, POL-01–POL-06/POL-08; architecture.md and
docs/README.md Approval Gate rows reconciled.

Self-check (2026-12-04, once): milestone IDs match roadmap phases 0–8
one-to-one; every gate cites existing RG/AC/S/NFR IDs; every standard
row links a canonical source with an honest status (nothing Open is
labeled approved); no instruction is duplicated across this file,
AGENTS.md, and roadmap.md — each area has exactly one home; no
scaffolding, code, commands, or dependencies invented; security
guardrails and accepted decisions preserved; conflict about the `11-`
prefix resolved with the user (this file is `12-roadmap.md`).
