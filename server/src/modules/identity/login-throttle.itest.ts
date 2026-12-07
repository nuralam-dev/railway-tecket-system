import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { Db } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { app } from '../../app.js';
import { env } from '../../config/env.js';
import { closeDatabase, connectDatabase, getDatabase } from '../../config/database.js';
import { csrfHeaders } from '../../test-support/csrf.js';
import { ensureAuthIndexes } from './index.js';
import { LOGIN_CLIENT_COOKIE, readLoginClient } from './client-identity.js';
import { accountThrottleKey, createLoginThrottle, LOGIN_LEASE_MS, LOGIN_WINDOW_MS, LoginCooldown, THROTTLE_COLLECTION, type ThrottleRecord } from './login-throttle.js';

const run = randomUUID();
const emails = new Set<string>();
const password = 'Hybrid-Fixture-Passw0rd!';
let sequence = 0;
function identifier(label: string) { const email = `hybrid-${run}-${label}@example.test`; emails.add(email); return email; }
function nextIp() { return `10.66.${Math.floor(sequence / 200)}.${sequence++ % 200 + 1}`; }
const throttle = () => createLoginThrottle(getDatabase());
const records = () => getDatabase().collection<ThrottleRecord>(THROTTLE_COLLECTION);

beforeAll(async () => {
  if (!env.MONGODB_URI) throw new Error('Replica-set test database required');
  await connectDatabase(env.MONGODB_URI, env.MONGODB_DB_NAME);
  await ensureAuthIndexes();
}, 30_000);
afterAll(async () => {
  try {
    const db = getDatabase();
    const users = await db.collection('user').find({ email: { $in: [...emails] } }).toArray();
    const ids = users.map(user => user._id);
    await db.collection('session').deleteMany({ userId: { $in: ids } });
    await db.collection('account').deleteMany({ userId: { $in: ids } });
    await db.collection('user').deleteMany({ _id: { $in: ids } });
    await records().deleteMany({ accountKey: { $in: [...emails].map(accountThrottleKey) } });
  } finally { await closeDatabase(); }
});

async function attempt(email: string, client: string, outcome: 'failure' | 'success', now: number) {
  const admission = await throttle().begin(email, client, now);
  expect(await throttle().finish(admission, outcome, now)).toBe(true);
  return admission;
}

describe('atomic hybrid counters', () => {
  it('admits at most five concurrent verifications per pair and counts completion exactly once', async () => {
    const email = identifier('concurrent');
    const now = Date.now();
    const starts = await Promise.allSettled(Array.from({ length: 20 }, () => throttle().begin(email, 'same-client', now)));
    const admitted = starts.flatMap(value => value.status === 'fulfilled' ? [value.value] : []);
    expect(admitted).toHaveLength(5);
    expect(starts.filter(value => value.status === 'rejected' && value.reason instanceof LoginCooldown)).toHaveLength(15);
    await Promise.all(admitted.map(value => throttle().finish(value, 'failure', now)));
    const account = await records().findOne({ _id: accountThrottleKey(email) });
    const pair = await records().findOne({ _id: admitted[0].pairKey });
    expect(account?.failures).toBe(5);
    expect(pair?.failures).toBe(5);
    expect(pair?.cooldownUntil.getTime()).toBe(now + LOGIN_WINDOW_MS);
    expect(await throttle().finish(admitted[0], 'failure', now)).toBe(false);
    expect((await records().findOne({ _id: accountThrottleKey(email) }))?.failures).toBe(5);
    const index = (await records().indexes()).find(value => value.key.purgeAt === 1);
    expect(index?.expireAfterSeconds).toBe(0);
  }, 30_000);

  it('does not extend cooldown on rejected attempts and permits access after expiry without TTL deletion', async () => {
    const email = identifier('expiry');
    const now = Date.now();
    let pairKey = '';
    for (let i = 0; i < 5; i++) pairKey = (await attempt(email, 'client', 'failure', now)).pairKey;
    for (const offset of [1, 30_000, LOGIN_WINDOW_MS - 1]) {
      await expect(throttle().begin(email.toUpperCase(), 'client', now + offset)).rejects.toBeInstanceOf(LoginCooldown);
      expect((await records().findOne({ _id: pairKey }))?.cooldownUntil.getTime()).toBe(now + LOGIN_WINDOW_MS);
    }
    const reset = await throttle().begin(` ${email.toUpperCase()} `, 'client', now + LOGIN_WINDOW_MS);
    expect(reset.delayMs).toBe(0);
    expect(await throttle().finish(reset, 'success', now + LOGIN_WINDOW_MS)).toBe(true);
    expect((await records().findOne({ _id: pairKey }))?.failures).toBe(0);
  }, 30_000);

  it('aggregates distributed clients and preserves fresh legitimate-client access with bounded delay', async () => {
    const email = identifier('distributed');
    const now = Date.now();
    // Distinct clients/parallel workers cannot lose aggregate increments.
    const started = await Promise.all(Array.from({ length: 40 }, (_, i) => throttle().begin(email, `client-${i}`, now)));
    // Batches bound transaction contention without changing atomic behavior.
    for (let i = 0; i < started.length; i += 5) {
      await Promise.all(started.slice(i, i + 5).map(value => throttle().finish(value, 'failure', now)));
    }
    expect((await records().findOne({ _id: accountThrottleKey(email) }))?.failures).toBe(40);
    const legitimate = await throttle().begin(email, 'fresh-legitimate-client', now + 1);
    expect(legitimate.delayMs).toBe(2000);
    expect(await throttle().finish(legitimate, 'success', now + 1)).toBe(true);
    expect((await records().findOne({ _id: accountThrottleKey(email) }))?.failures).toBe(40);
    const expiredWindow = await throttle().begin(email, 'another-client', now + LOGIN_WINDOW_MS);
    expect(expiredWindow.delayMs).toBe(0);
    await throttle().finish(expiredWindow, 'neutral', now + LOGIN_WINDOW_MS);
  }, 60_000);

  it('recovers interrupted leases and does not charge expired/duplicate admissions', async () => {
    const email = identifier('lease');
    const now = Date.now();
    const stale = await throttle().begin(email, 'client', now);
    const fresh = await throttle().begin(email, 'client', now + LOGIN_LEASE_MS);
    expect(await throttle().finish(stale, 'failure', now + LOGIN_LEASE_MS)).toBe(false);
    expect(await throttle().finish(fresh, 'failure', now + LOGIN_LEASE_MS)).toBe(true);
    expect((await records().findOne({ _id: accountThrottleKey(email) }))?.failures).toBe(1);
  }, 30_000);

  it('resets only the successful pair while preserving aggregate and other-client failures', async () => {
    const email = identifier('success-reset');
    const now = Date.now();
    const a = await attempt(email, 'client-a', 'failure', now);
    const b = await attempt(email, 'client-b', 'failure', now);
    await attempt(email, 'client-a', 'failure', now);
    await attempt(email, 'client-a', 'success', now);
    expect((await records().findOne({ _id: a.pairKey }))?.failures).toBe(0);
    expect((await records().findOne({ _id: b.pairKey }))?.failures).toBe(1);
    expect((await records().findOne({ _id: accountThrottleKey(email) }))?.failures).toBe(3);
  }, 30_000);
});

describe('Better Auth hybrid integration', () => {
  it('does not insert a session or emit its cookie when completion storage fails after password verification', async () => {
    const email = identifier('completion-unavailable');
    const registered = await request(app).post('/api/v1/auth/sign-up/email')
      .set(await csrfHeaders(app)).set('X-Forwarded-For', nextIp())
      .send({ name: 'Completion Fixture', email, password });
    expect(registered.status).toBe(200);
    const headers = await csrfHeaders(app);
    const db = getDatabase();
    const user = await db.collection('user').findOne({ email });
    const before = await db.collection('session').countDocuments({ userId: user!._id });
    const fault = vi.spyOn(db.client, 'startSession').mockImplementation(() => { throw new Error('Sensitive transaction diagnostic'); });
    try {
      const response = await request(app).post('/api/v1/auth/sign-in/email')
        .set(headers).set('X-Forwarded-For', nextIp()).send({ email, password });
      expect(response.status).toBe(503);
      expect(response.body.code).toBe('AUTH_UNAVAILABLE');
      expect(JSON.stringify(response.body)).not.toContain('Sensitive');
      expect(response.headers['set-cookie']).toBeUndefined();
    } finally { fault.mockRestore(); }
    expect(await db.collection('session').countDocuments({ userId: user!._id })).toBe(before);
  }, 30_000);

  it('fails closed without issuing a session when counter storage is unavailable', async () => {
    const email = identifier('unavailable');
    const registered = await request(app).post('/api/v1/auth/sign-up/email')
      .set(await csrfHeaders(app)).set('X-Forwarded-For', nextIp())
      .send({ name: 'Unavailable Fixture', email, password });
    expect(registered.status).toBe(200);
    const headers = await csrfHeaders(app);
    const db = getDatabase();
    const user = await db.collection('user').findOne({ email });
    const before = await db.collection('session').countDocuments({ userId: user!._id });
    const original = db.collection.bind(db);
    const fault = vi.spyOn(Db.prototype, 'collection').mockImplementation(() => { throw new Error('Sensitive storage diagnostic'); });
    try {
      const response = await request(app).post('/api/v1/auth/sign-in/email')
        .set(headers).set('X-Forwarded-For', nextIp()).send({ email, password });
      expect(response.status).toBe(503);
      expect(response.body).toMatchObject({ code: 'AUTH_UNAVAILABLE' });
      expect(JSON.stringify(response.body)).not.toContain('Sensitive');
      expect(response.headers['set-cookie']).toBeUndefined();
    } finally { fault.mockRestore(); }
    expect(await original('session').countDocuments({ userId: user!._id })).toBe(before);
  }, 30_000);

  it('throttles known/unknown accounts uniformly, ignores spoofed client headers and permits another legitimate client', async () => {
    const known = identifier('known');
    const unknown = identifier('unknown');
    const registration = await request(app).post('/api/v1/auth/sign-up/email')
      .set(await csrfHeaders(app)).set('X-Forwarded-For', nextIp())
      .send({ name: 'Hybrid Fixture', email: known, password });
    expect(registration.status).toBe(200);
    const knownHeaders = await csrfHeaders(app);
    const unknownHeaders = await csrfHeaders(app);
    const post = (email: string, headers: Record<string, string>, credential = 'Wrong-Passw0rd!') =>
      request(app).post('/api/v1/auth/sign-in/email').set(headers)
        .set('X-Forwarded-For', nextIp()).set('X-Client-Id', randomUUID())
        .send({ email, password: credential, clientId: randomUUID() });
    for (let i = 0; i < 5; i++) {
      const [a, b] = await Promise.all([post(` ${known.toUpperCase()} `, knownHeaders), post(unknown, unknownHeaders)]);
      expect(a.status).toBe(401); expect(b.status).toBe(401);
      expect(a.body).toEqual(b.body);
    }
    const a = await post(known, knownHeaders, password);
    const b = await post(unknown, unknownHeaders);
    expect(a.status).toBe(429); expect(b.status).toBe(429);
    expect(a.body).toEqual(b.body);
    expect(Number(a.headers['retry-after'])).toBeGreaterThan(0);
    expect(Number(a.headers['retry-after'])).toBeLessThanOrEqual(900);
    const freshHeaders = await csrfHeaders(app);
    expect(readLoginClient(knownHeaders.Cookie)).not.toBe(readLoginClient(freshHeaders.Cookie));
    const admitted = await post(` ${known.toUpperCase()} `, freshHeaders, password);
    expect(admitted.status).toBe(200);
    expect(admitted.body.user.email).toBe(known);
    const account = await getDatabase().collection('user').findOne({ email: known });
    expect(account?.status).toBe('active');
    const aggregate = await records().findOne({ _id: accountThrottleKey(known) });
    expect(aggregate?.failures).toBe(5);
    expect(aggregate).not.toHaveProperty('email');
    const forged = { ...knownHeaders, Cookie: knownHeaders.Cookie.replace(new RegExp(`${LOGIN_CLIENT_COOKIE.replaceAll('.', '\\.')}=[^;]+`), `${LOGIN_CLIENT_COOKIE}=forged`) };
    expect((await post(known, forged, password)).status).toBe(403);
  }, 30_000);
});
