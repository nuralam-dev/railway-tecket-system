# Railway Ticket Booking System

## Stack
- Client: Next.js, TypeScript, Tailwind CSS, ShadCN UI
- Server: Node.js, Express.js, TypeScript
- Database: MongoDB (transaction-capable replica set where multi-document atomicity is used)
- Architecture: Modular monolith — approved 2026-12-04; canonical spec `docs/05-architecture.md`
- Auth: Better Auth with database-backed sessions (approved); Payments: mock-only (approved) — see `docs/decisions.md`

## Current State
- Workspace initialized: Git, docs, README, and OpenCode permissions exist.
- Client scaffolding is recorded in docs/roadmap.md. Backend foundation implementation is authorized; module features remain pending.
- Approved: product scope, architecture baseline, auth mechanism, mock payments, retry-within-hold.
- Open in `docs/decisions.md`: rate-limit thresholds, product name/brand assets, concrete PDF library selection, and booking-reference format (openapi `[OPEN]`). Collection naming resolved 2026-12-07 (Better Auth native `user`/`session`/`account`/`verification`). Accepted 2026-12-04: repository layout (`client/`, `server/`, separate npm packages, no monorepo tooling), `/api/v1` REST contract (`docs/openapi.yaml` canonical; separate client/server types + Zod), test strategy (Vitest), POL-01–POL-06/POL-08 — scaffolding (M2) is unblocked but must not start until the milestone begins.
- Do not invent commands, file layout, or dependencies; confirm the scaffold before assuming them.
- Backend commands (from `server/`): `npm ci`, `npm run dev`, `npm run build`, `npm start`, `npm run typecheck`, `npm run lint`, `npm test`. Build before start; public liveness is `GET /api/v1/health` (default port 4000).

## Documentation First
- Read `README.md` and `docs/README.md` first, then only the docs relevant to the task.
- Security standards in `docs/security.md` apply to every task.
- Record the task and any design decision in `docs/` before implementing.
- Update affected docs in the same change as the code.
- If docs and code conflict, flag the conflict instead of silently choosing one.

## Workflow
- AI implementation is authorized for the requested backend foundation, superseding earlier manual-coding-only requests for this scope; security guardrails and milestone boundaries still apply.
- Complete one roadmap task at a time.
- Follow approved requirements and existing conventions.
- Ask before changing scope, architecture, or dependencies.
- Do not modify `opencode.json*`, `.opencode/*`, or other permission configs; ask the user to change them.
- Keep solutions simple, readable, and maintainable.
- Do not implement features during planning stages.

## Critical Rules
- Enforce authentication, authorization, and ownership server-side.
- Validate all external inputs.
- Prevent overlapping seat reservations atomically.
- Calculate fares server-side.
- Verify payments before confirming bookings.
- Handle expiration, retries, and duplicate requests safely.
- Never expose secrets or use real payment data.

## Implementation
- Plan: one milestone at a time per `docs/12-roadmap.md` (M0–M8); status and evidence stay in `docs/roadmap.md`.
- Standards live in `docs/12-roadmap.md` §3 — TypeScript (0 lint/type errors), module boundaries (`docs/05-architecture.md` AD-03), naming (`docs/11-design-system.md` §10), validation (`docs/08-security.md` SEC-04), error handling (`docs/openapi.yaml` `Problem`, NFR-11).
- Testing: scenarios and release gates in `docs/09-quality.md`; run relevant tests, lint, and type checks before marking a task done.
- UI work: follow `docs/10-ui-ux.md` and `docs/11-design-system.md` with the `ui-ux` skill; design prompts in `docs/stitch-prompt.md`.
- Git: one roadmap task per change; conventional subject prefix (`feat`, `fix`, `docs`, `test`, `chore`); update affected docs in the same change; keep diffs scoped and `git diff --check` clean.
- Security: `docs/security.md` non-negotiables plus `docs/08-security.md` controls apply to every task; guardrail configs stay user-managed (see Security Tooling).

## Security Tooling
- `opencode.jsonc` is the permission control plane; agent edits are denied.
- Shell commands require approval except a small exact read-only allowlist.
- The `grep` tool is disabled because it cannot be path-scoped; use `read` or an approved shell search.
- Permissions are guardrails, not a sandbox; never rely on them to contain untrusted code or commands.

## Verification
- Run relevant tests, lint, and type checks after code changes.
- Record verification evidence in `docs/roadmap.md`.
- Never claim unverified success.
- Update task status only after verification.

## Token Efficiency
- Avoid unrelated file reads and repeated analysis.
- Prefer targeted search over full repository scans.
- Do not repeat existing documentation or unchanged code.
- Write deliverables directly to files.
- Keep chat summaries under 100 words unless details are requested.

## Response Format
- Completed
- Changed files
- Verification
- Blockers
- Next task
