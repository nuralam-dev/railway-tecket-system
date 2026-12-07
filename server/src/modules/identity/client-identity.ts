import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { securitySecret } from '../../config/security-secret.js';

export const LOGIN_CLIENT_COOKIE = env.NODE_ENV === 'production'
  ? '__Host-railway.login_client' : 'railway.login_client';
const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

function signature(expiry: string, nonce: string): string {
  return createHmac('sha256', securitySecret)
    .update(JSON.stringify(['railway-login-client-v1', expiry, nonce])).digest('base64url');
}

/** No request header/body/IP can select an identity; duplicate cookies fail closed. */
export function readLoginClient(cookie: string | null | undefined, now = Date.now()): string | null {
  const matches = (cookie ?? '').split(';').map(part => part.trim())
    .filter(part => part.startsWith(`${LOGIN_CLIENT_COOKIE}=`));
  if (matches.length !== 1) return null;
  const value = matches[0].slice(LOGIN_CLIENT_COOKIE.length + 1);
  const parsed = /^v1\.(\d{13})\.([\w-]{43})\.([\w-]{43})$/.exec(value);
  if (!parsed || Number(parsed[1]) <= now) return null;
  if (!timingSafeEqual(Buffer.from(parsed[3]), Buffer.from(signature(parsed[1], parsed[2])))) return null;
  return parsed[2];
}

/** Provision once through the existing trusted-origin CSRF bootstrap. */
export function ensureLoginClient(request: Request, response: Response): void {
  if (readLoginClient(request.headers.cookie)) return;
  const expiry = String(Date.now() + LIFETIME_MS);
  const nonce = randomBytes(32).toString('base64url');
  response.cookie(LOGIN_CLIENT_COOKIE, `v1.${expiry}.${nonce}.${signature(expiry, nonce)}`, {
    httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: LIFETIME_MS,
  });
}
