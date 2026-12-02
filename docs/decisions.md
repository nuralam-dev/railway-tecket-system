# Decisions

Record durable decisions here before implementation. Keep entries short.

## Template

```md
### YYYY-MM-DD — Title

- Status: proposed | accepted | superseded
- Context: why a decision is needed
- Decision: what was chosen
- Consequences: trade-offs or follow-up work
```

## Accepted

### 2026-12-02 — Modular monolith

- Status: accepted
- Context: the project needs clear module boundaries without distributed-system overhead.
- Decision: use a modular monolith as the stack baseline; detailed module boundaries remain pending approval.
- Consequences: enforce boundaries once approved; extract services only if scaling requires it.

### 2026-12-02 — Documentation-first workflow

- Status: accepted
- Context: requirements and security constraints must be agreed before code exists.
- Decision: record tasks in the roadmap and decisions here before implementing; update docs with code.
- Consequences: small documentation overhead per task; fewer scope and design surprises.

## Pending Approval

### 2026-12-02 — Architecture baseline

- Status: proposed (pending approval)
- Context: module boundaries, API contract, and deployment are not approved.
- Decision: not approved; see [architecture.md](architecture.md).
- Consequences: blocks scaffolding and implementation.

### 2026-12-02 — Auth mechanism

- Status: proposed (pending approval)
- Context: no auth provider, session strategy, or role model has been selected.
- Decision: not selected.
- Consequences: blocks Phase 3 and all protected endpoints.

### 2026-12-02 — Payment provider

- Status: proposed (pending approval)
- Context: no payment provider, webhook strategy, or refund flow has been selected.
- Decision: not selected.
- Consequences: blocks Phase 7 and booking confirmation.

## Open

- Repository layout and package manager
- API contract and shared type strategy
- Seat-hold duration and cleanup
- Test strategy and local MongoDB setup
