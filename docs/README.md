# Documentation

This repository is documentation-first. Docs describe intent and constraints;
code implements them.

## Index

- [Product brief](01-brief.md) — problem, users, scope, feasibility, and platform research
- [Requirements](02-requirements.md) — functional and non-functional requirements, user stories, exclusions
- [User flows](03-user-flows.md) — journeys, use cases, permissions, ownership, and diagrams
- [Business rules](04-business-rules.md) — segments, fares and pricing snapshots, allocation, reservations, state transitions, refunds, and audit rules
- [Architecture](architecture.md) — components, boundaries, and consistency rules
- [Architecture design](05-architecture.md) — canonical detailed specification: boundaries, responsibilities, auth/payment architecture, data flow, runtime, trade-offs
- [Data model](06-database.md) — collections, fields, BSON types, indexes, ERD, transactions, integrity invariants, and pending choices
- [Booking engine](07-booking-engine.md) — algorithms, concurrency control, idempotency, failure recovery
- [OpenAPI contract](openapi.yaml) — draft REST contract: endpoints, schemas, auth and roles, validation, errors, pagination, idempotency
- [Security specification](08-security.md) — canonical: threat model, controls (SEC-01–SEC-11), risk register, verification
- [Quality and test specification](09-quality.md) — acceptance criteria, unit/integration/E2E/security scenarios, concurrency and idempotency tests, performance targets, fixtures, release gates
- [UI/UX specification](10-ui-ux.md) — page inventory, navigation, responsive layouts, booking steps, dashboards, accessibility, states, visual direction
- [Design system](11-design-system.md) — tokens, typography, colors (navy/blue), spacing, breakpoints, motion, component inventory and variants, shadcn/ui mapping, custom railway components, folder structure and naming
- [Stitch prompts](stitch-prompt.md) — reusable UI design prompts derived from the UI/UX specification
- [Security standards](security.md) — non-negotiable summary and review checklist (canonical detail in 08-security.md)
- [Roadmap](roadmap.md) — phases, tasks, and status
- [Implementation roadmap](12-roadmap.md) — milestones (M0–M8), task dependencies, acceptance gates, coding standards
- [Decisions](decisions.md) — durable decisions and open questions

## Approval Gate

Product scope, architecture baseline, auth, repository layout, API
contract, test strategy, and POL-01–POL-06/POL-08 are approved in
[decisions.md](decisions.md) (2026-12-04); remaining open: rate-limit
thresholds, product name, concrete PDF library selection. Payments are
mock-only for the MVP.

G-M3 passed/closed 2026-12-08: CSRF and the revised hybrid account/client
throttle are implemented and verified. No controls were waived; see
[roadmap.md](roadmap.md) M3 and
[08-security.md](08-security.md) §5–§6.

## Workflow

1. Read `AGENTS.md` and the docs relevant to the task.
2. Confirm the task exists in the roadmap and required decisions are approved.
3. Record design choices or assumptions in the decisions log before coding.
4. Implement one task at a time; keep the diff scoped.
5. Verify with the relevant lint, type check, and tests.
6. Update the roadmap status and any affected docs in the same change.

## Rules

- Mark a task `done` only with verification evidence.
- Use `blocked` with a reason when an open decision prevents progress.
- Do not duplicate content across docs; link instead.
- Keep docs short enough to read before starting a task.
