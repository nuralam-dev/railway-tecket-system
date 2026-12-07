# Security Standards

These controls are non-negotiable. Apply them in every task.

Canonical specification: [08-security.md](08-security.md) — threat model,
control IDs (SEC-01–SEC-11), and the risk register with verification
criteria. This file stays the short, task-facing summary; where the two
differ, 08-security.md wins and the difference is flagged, not silently
reconciled.

## Secrets

- Keep secrets in environment variables or an approved secret store; never commit them.
- Commit only placeholder values in `.env.example`.
- Never log tokens, passwords, card data, or full payment payloads.
- OpenCode denies reads and edits for common secret files, nested secret paths,
  and credential directories. It also blocks edits to `opencode.json*` and
  `.opencode/*`.
- These rules are guardrails, not a sandbox. Shell commands, interpreters, and
  approved tools can bypass path checks.
- The `grep` tool is disabled because its permission resource is the search
  pattern, not the path. Use `read` or an approved shell command.
- External directory access requires approval; common credential directories
  are denied.
- OpenCode auth files and data, state, and cache directories are denied.

## Sandbox Limitations

- Permissions reduce accidental exposure; they do not isolate untrusted code.
- Shell commands run with the host user's authority. Only a small exact
  allowlist runs without approval; everything else asks.
- Approved commands and interpreters can still read or write files; review
  approvals carefully.
- Do not use real payment data or production credentials in this workspace.
- Permission config changes require user action; agent file edits to
  `opencode.json*` or `.opencode/*` are denied.

## Authentication and Authorization

- Verify identity on the server for every protected request (Better Auth,
  database-backed session cookie — httpOnly, Secure, SameSite=Lax; AD-07).
- Check resource ownership and role on the server for every read and mutation.
- Never trust user IDs, roles, prices, or status values supplied by the client.
- Deny by default; grant the minimum role required.
- Admin views all booking and payment records but never books or downloads
  passenger ticket PDFs (FR-37); co-passengers have no access (FR-36).

## Input and Output

- Validate every external input at the API boundary: body, query, params, and headers.
- Reject unknown or malformed fields; enforce types, ranges, and lengths.
- Return safe error messages; do not leak stack traces or internal details.

## CORS, CSRF, and Transport

- CORS is deny-by-default — only the configured client origin.
- State-changing requests require an anti-CSRF token in addition to
  SameSite (AD-07).
  All unsafe `/api/v1` requests require `X-CSRF-Token`, obtained from the
  no-store session/pre-auth bootstrap `GET /api/v1/csrf` (08 §5), while
  trusted Origin and provider Fetch Metadata checks remain enabled.
- Accept credentials and identity claims only over HTTPS at the API.

## Rate Limiting

- Rate-limit authentication, booking/payment mutation, and search endpoints;
  treat 429 as a normal outcome.
- Limits complement idempotency keys (duplicate protection), never replace
  them (DM-13).
- Auth rate-limit thresholds are approved 2026-12-07 in
  [decisions.md](decisions.md) (5/15min/IP register, 10/15min/IP login,
  100/min/IP general);
  non-auth numeric thresholds remain open (08 §6).
  Hybrid account protection uses signed client cookies and normalized,
  HMAC-keyed MongoDB counters: five failures per account/client start a
  fixed non-extendable 15-minute cooldown; account-wide delay caps at
  two seconds and never globally locks the account. Preserve IP limits,
  generic errors, transaction-safe counters and legitimate access (08 §6).

## Seat Inventory

- Reserve seats with one atomic conditional operation.
- Treat a conflict as a normal outcome (for example, HTTP 409) and never oversell.
- Expire abandoned holds and release them idempotently; never TTL-purge holds
  (DM-06).

## Fares and Payments

- Calculate fares on the server from stored data; ignore client-provided amounts.
- Payments are mock-only: results are server-owned and verified (result,
  amount, currency, reference, status) before confirming a booking; no
  provider, webhook, or credential exists in the MVP (AD-09). If a real
  provider is later approved, webhook signature verification becomes
  mandatory.
- Make confirmation and refund handling idempotent; one accepted charge per
  booking (INV-04).
- Use test credentials only; never use real payment data.

## Logging and Privacy

- Log identifiers and outcomes, not credentials or personal data.
- Redact authorization headers, cookies, and payment payloads.
- Keep audit-relevant events (login, booking, payment, admin actions,
  cancellations) traceable and append-only without exposing secrets
  (BR-27, INV-10).

## Review Checklist

- [ ] Auth and ownership enforced server-side
- [ ] Inputs validated
- [ ] CORS origin list and anti-CSRF token on state-changing requests
- [ ] Rate limiting present on auth, mutation, and search paths
- [ ] Seat reservation atomic
- [ ] Fare computed server-side
- [ ] Payment verified before confirmation
- [ ] Retries and duplicates safe
- [ ] Audit event written for admin actions and cancellations
- [ ] Logs free of PII and credentials beyond record IDs
- [ ] Permission configs unchanged without approval
- [ ] No secrets or real payment data in the diff
