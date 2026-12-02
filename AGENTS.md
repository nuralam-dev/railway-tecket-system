# Railway Ticket Booking System

## Stack
- Client: Next.js, TypeScript, Tailwind CSS, ShadCN UI
- Server: Node.js, Express.js, TypeScript
- Database: MongoDB
- Architecture: Modular monolith
- Auth and payment: As specified in approved architecture.

## Current State
- Workspace initialized: Git, docs, README, and OpenCode permissions exist.
- Application code and dependency manifests are not scaffolded yet.
- Do not invent commands, file layout, or dependencies; confirm the scaffold before assuming them.

## Documentation First
- Read `README.md` and `docs/README.md` first, then only the docs relevant to the task.
- Record the task and any design decision in `docs/` before implementing.
- Update affected docs in the same change as the code.
- If docs and code conflict, flag the conflict instead of silently choosing one.

## Workflow
- Complete one roadmap task at a time.
- Follow approved requirements and existing conventions.
- Ask before changing scope, architecture, or dependencies.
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

## Verification
- Run relevant tests, lint, and type checks after code changes.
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
