import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const CSRF_LIFETIME_MS = 15 * 60 * 1000;

/** Domain-separated, expiring random tokens; no session identifier is exposed. */
export function createCsrfSigner(secret: string) {
  function signature(binding: string, expiry: number, nonce: string): string {
    return createHmac('sha256', secret)
      .update(JSON.stringify(['railway-csrf-v1', binding, expiry, nonce]))
      .digest('base64url');
  }
  return {
    issue(binding: string, now: number, expiresAt = now + CSRF_LIFETIME_MS): string {
      const expiry = Math.min(expiresAt, now + CSRF_LIFETIME_MS);
      const nonce = randomBytes(32).toString('base64url');
      return `v1.${expiry}.${nonce}.${signature(binding, expiry, nonce)}`;
    },
    verify(token: unknown, binding: string, now: number): boolean {
      if (typeof token !== 'string' || token.length > 200) return false;
      const match = /^v1\.(\d{13})\.([\w-]{43})\.([\w-]{43})$/.exec(token);
      if (!match) return false;
      const expiry = Number(match[1]);
      if (expiry <= now) return false;
      const expected = signature(binding, expiry, match[2]);
      return timingSafeEqual(Buffer.from(match[3]), Buffer.from(expected));
    },
  };
}
