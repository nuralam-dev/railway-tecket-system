import { createHmac, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import type { Collection, Db } from 'mongodb';
import { securitySecret } from '../../config/security-secret.js';

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_LEASE_MS = 60 * 1000;
export const THROTTLE_COLLECTION = 'login_throttles';
const OPTIONS = { maxTimeMS: 5000 };

export interface ThrottleRecord {
  _id: string;
  kind: 'pair' | 'account';
  accountKey: string;
  failures: number;
  windowEndsAt: Date;
  cooldownUntil: Date;
  leases: { id: string; expiresAt: Date }[];
  purgeAt: Date;
}

export interface LoginAdmission {
  id: string;
  pairKey: string;
  accountKey: string;
  delayMs: number;
}
export class LoginCooldown extends Error {
  constructor(public readonly retryAfter: number) { super('Login temporarily throttled'); }
}

export function normalizeLoginIdentifier(value: string): string {
  return value.trim().toLowerCase();
}
export function accountThrottleKey(identifier: string): string {
  return createHmac('sha256', securitySecret)
    .update(JSON.stringify(['railway-login-account-v1', normalizeLoginIdentifier(identifier)])).digest('hex');
}
export function progressiveDelay(failures: number): number {
  return failures < 5 ? 0 : failures < 10 ? 250 : failures < 20 ? 500 : failures < 40 ? 1000 : 2000;
}

/** All reads/writes are to Identity-owned counters; identifiers stay HMAC-only. */
export function createLoginThrottle(db: Db) {
  const records: Collection<ThrottleRecord> = db.collection(THROTTLE_COLLECTION);
  async function initialize(key: string, kind: ThrottleRecord['kind'], accountKey: string, now: number) {
    try {
      await records.updateOne({ _id: key }, { $setOnInsert: {
        kind, accountKey, failures: 0, windowEndsAt: new Date(now + LOGIN_WINDOW_MS),
        cooldownUntil: new Date(0), leases: [], purgeAt: new Date(now + LOGIN_WINDOW_MS + LOGIN_LEASE_MS),
      } }, { ...OPTIONS, upsert: true });
    } catch (error) {
      // Concurrent first-use upserts may race on the unique _id; never hide other failures.
      if (!(typeof error === 'object' && error && 'code' in error && error.code === 11000)) throw error;
    }
  }

  return {
    async begin(identifier: string, client: string, now = Date.now()): Promise<LoginAdmission> {
      const accountKey = accountThrottleKey(identifier);
      const pairKey = createHmac('sha256', securitySecret)
        .update(JSON.stringify(['railway-login-pair-v1', accountKey, client])).digest('hex');
      await initialize(accountKey, 'account', accountKey, now);
      await initialize(pairKey, 'pair', accountKey, now);
      await records.updateOne({ _id: accountKey, windowEndsAt: { $lte: new Date(now) } }, {
        $set: { failures: 0, windowEndsAt: new Date(now + LOGIN_WINDOW_MS), purgeAt: new Date(now + LOGIN_WINDOW_MS + LOGIN_LEASE_MS) },
      }, OPTIONS);
      // An expired cooldown resets the pair, as does an expired failure window
      // with no current cooldown. Rejected requests never extend either deadline.
      await records.updateOne({ _id: pairKey, cooldownUntil: { $lte: new Date(now) }, $or: [
        { windowEndsAt: { $lte: new Date(now) } },
        { cooldownUntil: { $gt: new Date(0) } },
      ] }, { $set: { failures: 0, leases: [], cooldownUntil: new Date(0),
        windowEndsAt: new Date(now + LOGIN_WINDOW_MS), purgeAt: new Date(now + LOGIN_WINDOW_MS + LOGIN_LEASE_MS) } }, OPTIONS);
      const id = randomUUID();
      const liveLeases = { $filter: { input: '$leases', as: 'lease', cond: { $gt: ['$$lease.expiresAt', new Date(now)] } } };
      const reserved = await records.findOneAndUpdate({ _id: pairKey,
        cooldownUntil: { $lte: new Date(now) },
        $expr: { $lt: [{ $add: ['$failures', { $size: liveLeases }] }, 5] },
      }, [{ $set: { leases: { $concatArrays: [liveLeases, [{ id, expiresAt: new Date(now + LOGIN_LEASE_MS) }]] } } }],
      { ...OPTIONS, returnDocument: 'after' });
      if (!reserved) {
        const current = await records.findOne({ _id: pairKey }, OPTIONS);
        throw new LoginCooldown(Math.max(1, Math.min(900, Math.ceil(((current?.cooldownUntil.getTime() ?? now) - now) / 1000))));
      }
      try {
        const account = await records.findOne({ _id: accountKey }, OPTIONS);
        if (!account) throw new Error('Counter unavailable');
        return { id, pairKey, accountKey, delayMs: progressiveDelay(account.windowEndsAt.getTime() > now ? account.failures : 0) };
      } catch (error) {
        await records.updateOne({ _id: pairKey }, { $pull: { leases: { id } } }, OPTIONS);
        throw error;
      }
    },

    /** Count pair/account failures together, at most once, under concurrent completion. */
    async finish(attempt: LoginAdmission, outcome: 'failure' | 'success' | 'neutral', now = Date.now()): Promise<boolean> {
      const session = db.client.startSession();
      try {
        return await session.withTransaction(async () => {
          const pair = await records.findOne({ _id: attempt.pairKey,
            leases: { $elemMatch: { id: attempt.id, expiresAt: { $gt: new Date(now) } } },
          }, { ...OPTIONS, session });
          if (!pair) return false;
          const failures = outcome === 'failure' ? pair.failures + 1 : outcome === 'success' ? 0 : pair.failures;
          const cooldownUntil = outcome === 'failure' && failures >= 5
            ? new Date(now + LOGIN_WINDOW_MS) : pair.cooldownUntil;
          await records.updateOne({ _id: pair._id }, {
            $set: { failures, cooldownUntil,
              purgeAt: new Date(Math.max(pair.windowEndsAt.getTime(), cooldownUntil.getTime()) + LOGIN_LEASE_MS) },
            $pull: { leases: { id: attempt.id } },
          }, { ...OPTIONS, session });
          if (outcome === 'failure') {
            const updated = await records.updateOne({ _id: attempt.accountKey }, [
              { $set: { reset: { $lte: ['$windowEndsAt', new Date(now)] } } },
              { $set: {
                failures: { $add: [{ $cond: ['$reset', 0, '$failures'] }, 1] },
                windowEndsAt: { $cond: ['$reset', new Date(now + LOGIN_WINDOW_MS), '$windowEndsAt'] },
              } },
              { $set: { purgeAt: { $add: ['$windowEndsAt', LOGIN_LEASE_MS] } } },
              { $unset: 'reset' },
            ], { ...OPTIONS, session });
            if (updated.matchedCount !== 1) throw new Error('Counter unavailable');
          }
          return true;
        }, { maxCommitTimeMS: 5000, timeoutMS: 5000 });
      } finally { await session.endSession(); }
    },
    async wait(attempt: LoginAdmission): Promise<void> {
      if (attempt.delayMs > 0) await delay(Math.min(attempt.delayMs, 2000));
    },
  };
}
