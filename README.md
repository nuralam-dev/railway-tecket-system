# Railway Ticket Booking System

Web application for searching train schedules, reserving seats, and booking
tickets.

**Status:** workspace initialized. The application is not scaffolded yet; there
are no install, build, test, or run commands until manifests are committed.
Architecture, auth, and payment decisions are pending approval; see
[docs/decisions.md](docs/decisions.md).

## Stack

| Layer    | Technology                                      |
| -------- | ----------------------------------------------- |
| Client   | Next.js, TypeScript, Tailwind CSS, ShadCN UI    |
| Server   | Node.js, Express.js, TypeScript                 |
| Database | MongoDB                                         |
| Shape    | Modular monolith                                |

## Documentation

Start with [docs/README.md](docs/README.md).

- [Architecture](docs/architecture.md)
- [Security standards](docs/security.md)
- [Roadmap](docs/roadmap.md)
- [Decisions](docs/decisions.md)

## Working Agreement

- Read [AGENTS.md](AGENTS.md) before changing code.
- Documentation first: record the task and any design decision before implementing.
- One roadmap task at a time; keep changes small and reviewable.
- Never trust the client for identity, ownership, fares, seat availability, or payment status.
- Run lint, type checks, and relevant tests after changes, and never report unverified success.
- OpenCode permissions are guardrails, not a sandbox; see [docs/security.md](docs/security.md).

## Getting Started

Prerequisites and commands will be documented here once the client and server
scaffolds exist. Do not assume a package manager, workspace layout, or script
names before then.
