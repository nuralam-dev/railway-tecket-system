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
- Decision: one Express API with internal modules for auth, catalog, inventory, bookings, and payments.
- Consequences: enforce module boundaries in review; extract services only if scaling requires it.

### 2026-12-02 — Documentation-first workflow

- Status: accepted
- Context: requirements and security constraints must be agreed before code exists.
- Decision: record tasks in the roadmap and decisions here before implementing; update docs with code.
- Consequences: small documentation overhead per task; fewer scope and design surprises.

## Open

- Repository layout and package manager
- API contract and shared type strategy
- Auth mechanism
- Payment provider and webhook verification
- Seat-hold duration and cleanup
- Test strategy and local MongoDB setup
