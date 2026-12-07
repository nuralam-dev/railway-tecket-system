import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { env } from '../../config/env.js';
import { getDatabase } from '../../config/database.js';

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
    },
    // Same deny-by-default origin policy as CORS (only the client origin
    // may drive cookie-authenticated requests; AD-07).
    trustedOrigins: [env.CLIENT_ORIGIN],
    advanced: {
      useSecureCookies: env.NODE_ENV === 'production',
    },
  });
}
