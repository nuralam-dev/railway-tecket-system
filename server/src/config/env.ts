import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_ORIGIN: z.url().default('http://localhost:3000').refine((value) => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol)
        && !url.username && !url.password && !url.search && !url.hash
        && url.pathname === '/';
    } catch {
      return false;
    }
  }, 'Must be a single HTTP(S) origin.').transform((value) => new URL(value).origin),
  // Session signing secret (AD-07). Blank falls back to Better Auth's
  // ephemeral development secret; production requires a stable value.
  BETTER_AUTH_SECRET: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(32).optional(),
  ),
  // Public origin of this API; Better Auth derives callback URLs from it.
  BETTER_AUTH_URL: z.url().default('http://localhost:4000').refine((value) => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol)
        && !url.username && !url.password && !url.search && !url.hash
        && url.pathname === '/';
    } catch {
      return false;
    }
  }, 'Must be a single HTTP(S) origin.').transform((value) => new URL(value).origin),
  MONGODB_URI: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().regex(/^mongodb(?:\+srv)?:\/\/\S+$/).optional(),
  ),
  MONGODB_DB_NAME: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(63)
    .default('railway_ticket_system'),
}).superRefine((value, context) => {
  if (value.NODE_ENV === 'production') {
    if (!value.MONGODB_URI) {
      context.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'Required in production.' });
    }
    if (!value.CLIENT_ORIGIN.startsWith('https://')) {
      context.addIssue({ code: 'custom', path: ['CLIENT_ORIGIN'], message: 'HTTPS required in production.' });
    }
    if (!value.BETTER_AUTH_SECRET) {
      context.addIssue({ code: 'custom', path: ['BETTER_AUTH_SECRET'], message: 'Required in production.' });
    }
    if (!value.BETTER_AUTH_URL.startsWith('https://')) {
      context.addIssue({ code: 'custom', path: ['BETTER_AUTH_URL'], message: 'HTTPS required in production.' });
    }
  }
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  // Report field names only; validation input may contain credentials.
  const fields = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
  throw new Error(`Invalid environment configuration: ${fields.join(', ')}`);
}

export const env = result.data;
