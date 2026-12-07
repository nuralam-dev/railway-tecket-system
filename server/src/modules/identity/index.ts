import { toNodeHandler } from 'better-auth/node';
import { getDatabase } from '../../config/database.js';
import { AUTH_BASE_PATH, createAuth } from './auth.js';

export { AUTH_BASE_PATH };

type NodeHandler = ReturnType<typeof toNodeHandler>;

let nodeHandler: NodeHandler | undefined;

/**
 * Identity module public interface (AD-03): the Better Auth node handler,
 * created on first use — the database connection must exist first.
 */
export function getAuthNodeHandler(): NodeHandler {
  nodeHandler ??= toNodeHandler(createAuth());
  return nodeHandler;
}

/**
 * DM-15: session records expire via a TTL on `expiresAt` in Better Auth's
 * native `session` collection (06-database.md). Index creation is
 * idempotent; a permissions failure logs the error name only and never
 * blocks startup (session expiry is enforced on read either way).
 */
export async function ensureAuthIndexes(): Promise<void> {
  try {
    await getDatabase()
      .collection('session')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  } catch (error) {
    console.warn(
      `Session TTL index not ensured (${error instanceof Error ? error.name : 'Error'}).`,
    );
  }
}
