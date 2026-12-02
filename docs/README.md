# Documentation

This repository is documentation-first. Docs describe intent and constraints;
code implements them.

## Index

- [Architecture](architecture.md) — components, boundaries, and consistency rules
- [Security standards](security.md) — non-negotiable controls
- [Roadmap](roadmap.md) — phases, tasks, and status
- [Decisions](decisions.md) — durable decisions and open questions

## Approval Gate

Architecture, auth, and payment decisions are pending approval. Record approval
as an `accepted` entry in [decisions.md](decisions.md) before implementation.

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
