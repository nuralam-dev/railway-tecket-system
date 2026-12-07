import { createHmac } from 'node:crypto';
import { getDatabase } from '../config/database.js';
import { securitySecret } from '../config/security-secret.js';

/** Exact fixture ownership from the documented HMAC schema; never prefix/global deletion. */
export async function cleanupLoginCounters(emails: Iterable<string>): Promise<void> {
  const keys = [...emails].map(email => createHmac('sha256', securitySecret)
    .update(JSON.stringify(['railway-login-account-v1', email.trim().toLowerCase()])).digest('hex'));
  await getDatabase().collection('login_throttles').deleteMany({ accountKey: { $in: keys } });
}
