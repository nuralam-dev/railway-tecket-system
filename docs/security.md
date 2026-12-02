# Security Standards

These controls are non-negotiable. Apply them in every task.

## Secrets

- Keep secrets in environment variables or an approved secret store; never commit them.
- Commit only placeholder values in `.env.example`.
- Never log tokens, passwords, card data, or full payment payloads.
- `opencode.jsonc` blocks agent access to common secret files. Treat that as a
  guardrail, not a sandbox.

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
- [ ] No secrets or real payment data in the diff
