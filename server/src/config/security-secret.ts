import { randomBytes } from 'node:crypto';
import { env } from './env.js';

/** Stable configured production key; process-local fallback only for development. */
export const securitySecret = env.BETTER_AUTH_SECRET ?? randomBytes(32).toString('base64url');
