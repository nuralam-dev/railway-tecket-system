import type { Request, RequestHandler } from 'express';
import { env } from '../config/env.js';
import { ensureLoginClient, resolveRequestAuth } from '../modules/identity/index.js';
import { securitySecret } from '../config/security-secret.js';
import { HttpError } from './error-handler.js';
import { createCsrfSigner, CSRF_LIFETIME_MS } from './csrf-tokens.js';

const signer = createCsrfSigner(securitySecret);
export const CSRF_CONTEXT_COOKIE = env.NODE_ENV === 'production'
  ? '__Host-railway.csrf_context' : 'railway.csrf_context';
const cookieOptions = {
  httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/',
};

function contextCookie(request: Request): string | undefined {
  const values = (request.headers.cookie ?? '').split(';')
    .map((part) => part.trim()).filter((part) => part.startsWith(`${CSRF_CONTEXT_COOKIE}=`));
  // Fail closed on duplicate/shadowed cookies; tokens use cookie-safe base64url.
  return values.length === 1 ? values[0].slice(CSRF_CONTEXT_COOKIE.length + 1) : undefined;
}

function trustedOrigin(request: Request, allowSameOriginFetch = false): boolean {
  const origin = request.get('origin');
  if (origin !== undefined) return origin === env.CLIENT_ORIGIN;
  return allowSameOriginFetch
    && env.CLIENT_ORIGIN === env.BETTER_AUTH_URL
    && request.get('sec-fetch-site') === 'same-origin'
    && ['cors', 'same-origin'].includes(request.get('sec-fetch-mode') ?? '')
    && request.get('sec-fetch-dest') === 'empty';
}

/** Safe bootstrap; readable only by the allowed client, never cached. */
export const issueCsrfToken: RequestHandler = async (request, response, next) => {
  response.set('Cache-Control', 'no-store');
  response.vary('Cookie');
  try {
    if (!trustedOrigin(request, true)) {
      throw new HttpError(403, 'csrf_origin_invalid', 'Trusted origin required');
    }
    const now = Date.now();
    const auth = await resolveRequestAuth(request.headers);
    let binding: string;
    let expiresAt = now + CSRF_LIFETIME_MS;
    if (auth) {
      binding = `session:${auth.session.id}`;
      expiresAt = Math.min(expiresAt, auth.session.expiresAt.getTime());
      if (contextCookie(request)) response.clearCookie(CSRF_CONTEXT_COOKIE, cookieOptions);
    } else {
      let context = contextCookie(request);
      if (!signer.verify(context, 'preauth-context', now)) {
        context = signer.issue('preauth-context', now);
        response.cookie(CSRF_CONTEXT_COOKIE, context, { ...cookieOptions, maxAge: CSRF_LIFETIME_MS });
      }
      expiresAt = Math.min(expiresAt, Number(context?.split('.')[1]));
      binding = `preauth:${context}`;
    }
    ensureLoginClient(request, response);
    response.json({ token: signer.issue(binding, now, expiresAt), expiresAt: new Date(expiresAt).toISOString() });
  } catch (error) {
    next(error);
  }
};

/** Applies to all unsafe API methods, including provider-owned auth routes. */
export const requireCsrfToken: RequestHandler = async (request, _response, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) { next(); return; }
  try {
    if (!trustedOrigin(request)) {
      throw new HttpError(403, 'csrf_origin_invalid', 'Trusted origin required');
    }
    const token = request.get('x-csrf-token');
    if (!token || token.length > 200) {
      throw new HttpError(403, 'csrf_invalid', 'Valid CSRF token required');
    }
    const now = Date.now();
    const auth = await resolveRequestAuth(request.headers);
    const context = contextCookie(request);
    const binding = auth ? `session:${auth.session.id}`
      : signer.verify(context, 'preauth-context', now) ? `preauth:${context}` : null;
    if (!binding || !signer.verify(token, binding, now)) {
      throw new HttpError(403, 'csrf_invalid', 'Valid CSRF token required');
    }
    next();
  } catch (error) {
    next(error);
  }
};
