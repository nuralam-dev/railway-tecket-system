import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { env } from '../../config/env.js';
import { getDatabase } from '../../config/database.js';
import { z } from 'zod';
import { readLoginClient } from './client-identity.js';
import { createLoginThrottle, LoginCooldown, normalizeLoginIdentifier, type LoginAdmission } from './login-throttle.js';

interface LoginHookState { loginAdmission?: LoginAdmission; loginFinalized?: boolean }

/** Auth routes live under the canonical `/api/v1` prefix (docs/openapi.yaml). */
export const AUTH_BASE_PATH = '/api/v1/auth';

/**
 * Better Auth with database-backed email/password sessions (AD-07, POL-07).
 * Created lazily, after the MongoDB connection exists.
 */
export function createAuth() {
  return betterAuth({
    basePath: AUTH_BASE_PATH,
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(getDatabase()),
    emailAndPassword: {
      enabled: true,
      // Contract bounds (openapi `/auth/register`: 8–128).
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    user: {
      // Registration is always a Passenger; clients cannot supply these
      // fields (DM-14: role `passenger`|`admin`, status `active`).
      additionalFields: {
        role: { type: 'string', defaultValue: 'passenger', input: false },
        status: { type: 'string', defaultValue: 'active', input: false },
      },
    },
    databaseHooks: {
      user: {
        // Defense in depth: force the role/status of every new account,
        // regardless of any supplied payload.
        create: {
          before: async (user) => ({
            data: { ...user, role: 'passenger', status: 'active' },
          }),
        },
        // Role and status are never updatable through the auth API —
        // no public role escalation path.
        update: {
          before: async (user) => {
            const { role: _role, status: _status, ...safe } = user;
            return { data: safe };
          },
        },
      },
      session: {
        // Reject disabled accounts at sign-in after password verification
        // succeeds, so wrong passwords still return 401 with no disclosure.
        create: {
          before: async (session, ctx) => {
            const user = await ctx?.context.internalAdapter.findUserById(session.userId);
            const status = (user as { status?: unknown } | null)?.status;
            if (!user || status !== 'active') {
              throw new APIError('FORBIDDEN', {
                code: 'ACCOUNT_DISABLED',
                message: 'Account is disabled',
              });
            }
            if (ctx?.path === '/sign-in/email') {
              const state = ctx.context as typeof ctx.context & LoginHookState;
              try {
                if (!state.loginAdmission || !await createLoginThrottle(getDatabase()).finish(state.loginAdmission, 'success')) {
                  throw new Error('Login admission unavailable');
                }
                state.loginFinalized = true;
              } catch {
                // Commit successful-pair accounting before inserting a session
                // or emitting its cookie, including when storage fails late.
                throw new APIError('SERVICE_UNAVAILABLE', { code: 'AUTH_UNAVAILABLE', message: 'Unable to sign in. Please try again.' });
              }
            }
          },
        },
      },
    },
    hooks: {
      // Enforce contract bounds (openapi `/auth/sign-up/email`: name 1–128
      // trimmed, email ≤ 254) that Better Auth's built-in schema leaves open.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-in/email' && ctx.body && typeof ctx.body === 'object') {
          const input = ctx.body as Record<string, unknown>;
          if (typeof input.email === 'string') input.email = normalizeLoginIdentifier(input.email);
          if (typeof input.email !== 'string' || !z.email().safeParse(input.email).success
            || input.email.length > 254 || typeof input.password !== 'string' || input.password.length > 128) return;
          const client = readLoginClient(ctx.headers?.get('cookie'));
          if (!client) throw new APIError('FORBIDDEN', { code: 'CLIENT_CONTEXT_REQUIRED', message: 'Please refresh and try again' });
          try {
            const throttle = createLoginThrottle(getDatabase());
            const admission = await throttle.begin(input.email, client);
            (ctx.context as typeof ctx.context & LoginHookState).loginAdmission = admission;
            await throttle.wait(admission);
          } catch (error) {
            if (error instanceof LoginCooldown) {
              throw new APIError('TOO_MANY_REQUESTS', {
                code: 'TOO_MANY_ATTEMPTS', message: 'Too many requests. Please try again later.',
              }, { 'Retry-After': String(error.retryAfter), 'X-Retry-After': String(error.retryAfter) });
            }
            throw new APIError('SERVICE_UNAVAILABLE', { code: 'AUTH_UNAVAILABLE', message: 'Unable to sign in. Please try again.' });
          }
          return;
        }
        if (ctx.path !== '/sign-up/email' || !ctx.body || typeof ctx.body !== 'object') {
          return;
        }
        const body = ctx.body as Record<string, unknown>;
        if (typeof body.name === 'string') {
          const trimmedName = body.name.trim();
          if (trimmedName.length < 1 || trimmedName.length > 128) {
            throw new APIError('BAD_REQUEST', {
              code: 'VALIDATION_ERROR',
              message: 'Name must be between 1 and 128 characters',
            });
          }
          body.name = trimmedName;
        }
        if (typeof body.email === 'string' && body.email.length > 254) {
          throw new APIError('BAD_REQUEST', {
            code: 'VALIDATION_ERROR',
            message: 'Email must be at most 254 characters',
          });
        }
      }),
      // Revoke and hide sessions belonging to disabled accounts (ST-10).
      after: createAuthMiddleware(async (ctx) => {
        const admission = (ctx.context as typeof ctx.context & LoginHookState).loginAdmission;
        if (ctx.path === '/sign-in/email' && admission && !(ctx.context as typeof ctx.context & LoginHookState).loginFinalized) {
          const returned = ctx.context.returned;
          const failed = returned instanceof APIError && returned.body?.code === 'INVALID_EMAIL_OR_PASSWORD';
          const succeeded = returned && typeof returned === 'object' && !(returned instanceof Error)
            && 'user' in returned && 'token' in returned;
          try {
            const recorded = await createLoginThrottle(getDatabase()).finish(admission, failed ? 'failure' : succeeded ? 'success' : 'neutral');
            if (!recorded) throw new Error('Admission expired');
          } catch {
            throw new APIError('SERVICE_UNAVAILABLE', { code: 'AUTH_UNAVAILABLE', message: 'Unable to sign in. Please try again.' });
          }
        }
        if (ctx.path !== '/get-session') {
          return;
        }
        const activeSession = ctx.context.session as
          | { session?: { token?: string }; user?: { status?: unknown } }
          | null
          | undefined;
        const returned = ctx.context.returned as
          | { session?: { token?: string }; user?: { status?: unknown } }
          | null
          | undefined;
        if (!returned || typeof returned !== 'object' || returned instanceof Error || !('user' in returned)) {
          return;
        }
        const status = activeSession?.user?.status ?? returned.user?.status;
        if (status !== 'active') {
          const token = activeSession?.session?.token ?? returned.session?.token;
          if (token) {
            await ctx.context.internalAdapter.deleteSession(token);
          }
          ctx.setCookie(ctx.context.authCookies.sessionToken.name, '', {
            ...ctx.context.authCookies.sessionToken.attributes,
            maxAge: 0,
          });
          ctx.context.session = null;
          return null;
        }
      }),
    },
    // Same deny-by-default origin policy as CORS (only the client origin
    // may drive cookie-authenticated requests; AD-07).
    trustedOrigins: [env.CLIENT_ORIGIN],
    // Approved thresholds 2026-12-07 (decisions.md): general auth
    // 100/min/IP; registration 5/15min/IP; login 10/15min/IP. Keys are
    // IP + path (library built-in). `enabled` in every environment so the
    // policy is testable; storage is per-process memory — single-instance
    // assumption (multi-instance would need shared storage).
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: {
        '/sign-up/email': { window: 900, max: 5 },
        '/sign-in/email': { window: 900, max: 10 },
      },
    },
    advanced: {
      useSecureCookies: env.NODE_ENV === 'production',
      // The library skips origin/CSRF checks under NODE_ENV=test by
      // default; pinning false keeps the guard active (and testable) in
      // every environment. Never set disableCSRFCheck.
      disableOriginCheck: false,
    },
  });
}
