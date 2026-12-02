# Security Standards

These controls are non-negotiable. Apply them in every task.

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

- Verify identity on the server for every protected request.
- Check resource ownership and role on the server for every read and mutation.
- Never trust user IDs, roles, prices, or status values supplied by the client.
- Deny by default; grant the minimum role required.

## Input and Output

- Validate every external input at the API boundary: body, query, params, and headers.
- Reject unknown or malformed fields; enforce types, ranges, and lengths.
- Return safe error messages; do not leak stack traces or internal details.

## Seat Inventory

- Reserve seats with one atomic conditional operation.
- Treat a conflict as a normal outcome (for example, HTTP 409) and never oversell.
- Expire abandoned holds and release them idempotently.

## Fares and Payments

- Calculate fares on the server from stored data; ignore client-provided amounts.
- Verify payments with the provider before confirming a booking.
- Validate amount, currency, reference, and status; verify webhook signatures.
- Make confirmation and refund handling idempotent.
- Use test credentials only; never use real payment data.

## Logging and Privacy

- Log identifiers and outcomes, not credentials or personal data.
- Redact authorization headers, cookies, and payment payloads.
- Keep audit-relevant events (login, booking, payment) traceable without exposing secrets.

## Review Checklist

- [ ] Auth and ownership enforced server-side
- [ ] Inputs validated
- [ ] Seat reservation atomic
- [ ] Fare computed server-side
- [ ] Payment verified before confirmation
- [ ] Retries and duplicates safe
- [ ] Permission configs unchanged without approval
- [ ] No secrets or real payment data in the diff
