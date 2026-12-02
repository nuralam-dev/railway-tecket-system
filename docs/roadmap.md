# Roadmap

Status values: `todo`, `in_progress`, `blocked`, `done`. Mark `done` only after
verification, with the evidence noted in the task.

## Phase 0 — Workspace

**Status:** done.

- [x] Initialize Git and repository docs.
  - Evidence: initial commit `c8c688a`; repository structure reviewed.
- [x] Add OpenCode permission guardrails.
  - Evidence: `opencode debug config` loaded 171 rules with OpenCode 2.1.4;
    134/134 dummy-path permission cases passed.

## Phase 1 — Requirements and Architecture

**Status:** blocked — pending approval.

> Phase 1 is blocked until architecture, auth, and payment decisions are
> approved in [decisions.md](decisions.md).

- [ ] Obtain approval for architecture, auth, and payment decisions (pending approval).
- [ ] Confirm scope and acceptance criteria for booking, cancellation, and payment.
- [ ] Resolve the remaining open decisions in [architecture.md](architecture.md).
- [ ] Define the API contract and data model.

## Phase 2 — Scaffold

- [ ] Scaffold the Next.js client with TypeScript and Tailwind.
- [ ] Add ShadCN UI using the project's chosen configuration.
- [ ] Scaffold the Express server with TypeScript.
- [ ] Configure lint, formatting, type checks, and tests for both apps.
- [ ] Connect to MongoDB and document local setup.
- [ ] Document verified commands in `README.md` and `AGENTS.md`.

## Phase 3 — Identity

- [ ] Implement registration, login, and session handling.
- [ ] Add server-side authorization and ownership checks.
- [ ] Add auth tests, including negative cases.

## Phase 4 — Search and Schedules

- [ ] Model stations, routes, trains, and schedules.
- [ ] Implement server-side search and schedule retrieval.
- [ ] Build the client search and results views.

## Phase 5 — Seat Inventory

- [ ] Model seat inventory per trip.
- [ ] Implement atomic hold, confirm, and release operations.
- [ ] Handle expiry, conflicts, and duplicate requests.
- [ ] Add concurrency tests for overlapping reservations.

## Phase 6 — Bookings and Fares

- [ ] Implement server-side fare calculation.
- [ ] Implement the booking lifecycle and passenger details.
- [ ] Build the booking and confirmation views.

## Phase 7 — Payments

- [ ] Integrate the approved payment provider in test mode.
- [ ] Verify payments and webhook signatures before confirmation.
- [ ] Make confirmation and refunds idempotent.
- [ ] Add failure, retry, and duplicate-request tests.

## Phase 8 — Hardening

- [ ] Add rate limiting and audit logging.
- [ ] Review authorization coverage and secret handling.
- [ ] Run the full verification suite and document the release steps.

## Verification

- 2026-12-02: `opencode debug config` loaded 171 permission rules with OpenCode 2.1.4.
- 2026-12-02: Permission matcher passed 134/134 cases using dummy paths for
  secrets, config protection, grep, shell allow/deny, and external directories.
- 2026-12-02: Final `opencode.jsonc` is byte-identical to the tested candidate
  (13,376 bytes).
- 2026-12-02: `git check-ignore` confirmed `.envrc`, `id_rsa`, `.yarnrc.yml`,
  `.jks`, nested `.npmrc`/`secrets`, `.ssh`, `.aws`, `.config/*`, and OpenCode
  data directories; `.env.example` remains unignored.
