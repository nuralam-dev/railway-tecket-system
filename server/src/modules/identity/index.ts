import type { IncomingHttpHeaders } from 'node:http';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { getDatabase } from '../../config/database.js';
import { AUTH_BASE_PATH, createAuth } from './auth.js';
import { THROTTLE_COLLECTION } from './login-throttle.js';

export { AUTH_BASE_PATH };
export { ensureLoginClient } from './client-identity.js';

export type UserRole = 'passenger' | 'admin';
export type UserStatus = 'active' | 'disabled';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
}

export interface AuthSession {
  id: string;
  userId: string;
  expiresAt: Date;
}

export interface RequestAuthContext {
  user: AuthenticatedUser;
  session: AuthSession;
}

type AuthInstance = ReturnType<typeof createAuth>;
type NodeHandler = ReturnType<typeof toNodeHandler>;

let authInstance: AuthInstance | undefined;
let nodeHandler: NodeHandler | undefined;

function getAuth(): AuthInstance {
  authInstance ??= createAuth();
  return authInstance;
}

/**
 * Identity module public interface (AD-03): the Better Auth node handler,
 * created on first use — the database connection must exist first.
 */
export function getAuthNodeHandler(): NodeHandler {
  nodeHandler ??= toNodeHandler(getAuth());
  return nodeHandler;
}

/**
 * Resolves and validates the server-side Better Auth session from request
 * cookies (AD-07, SEC-01). Returns `null` for missing, invalid, expired,
 * logged-out, or inactive-user sessions; never exposes the session token.
 */
export async function resolveRequestAuth(
  headers: IncomingHttpHeaders,
): Promise<RequestAuthContext | null> {
  if (!headers.cookie || !/(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/.test(headers.cookie)) {
    return null;
  }
  const result = await getAuth().api.getSession({
    headers: fromNodeHeaders(headers),
  });
  if (!result) {
    return null;
  }

  const { user, session } = result;
  const expiresAt = session.expiresAt instanceof Date
    ? session.expiresAt
    : new Date(session.expiresAt);
  if (
    !Number.isFinite(expiresAt.getTime())
    || expiresAt.getTime() <= Date.now()
    || user.status !== 'active'
    || (user.role !== 'passenger' && user.role !== 'admin')
  ) {
    return null;
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: 'active',
      emailVerified: Boolean(user.emailVerified),
    },
    session: {
      id: session.id,
      userId: session.userId,
      expiresAt,
    },
  };
}

/**
 * DM-15 and SEC-06: session/counter records expire via TTL indexes on
 * `expiresAt` / `purgeAt` (06-database.md). Index creation is
 * idempotent; a permissions failure logs the error name only and never
 * blocks startup (session expiry is enforced on read either way).
 */
export async function ensureAuthIndexes(): Promise<void> {
  try {
    await getDatabase()
      .collection('session')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await getDatabase().collection(THROTTLE_COLLECTION)
      .createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0 });
  } catch (error) {
    console.warn(
      `Identity expiry indexes not ensured (${error instanceof Error ? error.name : 'Error'}).`,
    );
  }
}
