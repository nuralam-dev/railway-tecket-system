import { describe, expect, it } from 'vitest';
import { createCsrfSigner, CSRF_LIFETIME_MS } from './csrf-tokens.js';

describe('cryptographic CSRF tokens', () => {
  const signer = createCsrfSigner('a'.repeat(32));
  const now = 1_800_000_000_000;

  it('uses random nonces and binds proof to the session/context and secret', () => {
    const token = signer.issue('session:a', now);
    expect(token).not.toBe(signer.issue('session:a', now));
    expect(signer.verify(token, 'session:a', now)).toBe(true);
    expect(signer.verify(token, 'session:a', now - 1)).toBe(true);
    expect(signer.verify(token, 'session:b', now)).toBe(false);
    expect(signer.verify(token, 'preauth:a', now)).toBe(false);
    expect(createCsrfSigner('b'.repeat(32)).verify(token, 'session:a', now)).toBe(false);
  });

  it('rejects missing, malformed, tampered and expired proof', () => {
    const token = signer.issue('session:a', now);
    for (const invalid of [undefined, null, '', 'x'.repeat(201), token.replace('v1', 'v2'), `${token.slice(0, -1)}!`]) {
      expect(signer.verify(invalid, 'session:a', now)).toBe(false);
    }
    expect(signer.verify(token, 'session:a', now + CSRF_LIFETIME_MS)).toBe(false);
    expect(signer.verify(token.replace(String(now + CSRF_LIFETIME_MS), String(now + CSRF_LIFETIME_MS - 1)), 'session:a', now)).toBe(false);
  });

  it('expires no later than the bound session and caps token lifetime', () => {
    const token = signer.issue('session:a', now, now + 1000);
    expect(signer.verify(token, 'session:a', now + 999)).toBe(true);
    expect(signer.verify(token, 'session:a', now + 1000)).toBe(false);
    const capped = signer.issue('session:a', now, now + 2 * CSRF_LIFETIME_MS);
    expect(signer.verify(capped, 'session:a', now + CSRF_LIFETIME_MS)).toBe(false);
  });
});
