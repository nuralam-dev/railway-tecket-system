import { cleanupLoginCounters } from '../test-support/login-counters.js';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../app.js';
import { env } from '../config/env.js';
import { connectDatabase, getDatabase, closeDatabase } from '../config/database.js';
import { csrfHeaders } from '../test-support/csrf.js';

const emails = new Set<string>();
const password = 'Csrf-Fixture-Passw0rd!';
const run = randomUUID();
let sequence = 0;
function email() { const address = `csrf-${run}-${sequence++}@example.test`; emails.add(address); return address; }
const ip = () => `10.99.0.${sequence + 1}`;

async function register() {
  const address = email();
  const response = await request(app).post('/api/v1/auth/sign-up/email')
    .set(await csrfHeaders(app)).set('X-Forwarded-For', ip())
    .send({ name: 'CSRF Fixture', email: address, password });
  expect(response.status).toBe(200);
  return { address, cookie: response.headers['set-cookie'][0].split(';')[0] as string };
}

beforeAll(async () => {
  if (!env.MONGODB_URI) throw new Error('Replica-set test database required');
  await connectDatabase(env.MONGODB_URI, env.MONGODB_DB_NAME);
}, 30_000);

afterAll(async () => {
  try {
    const db = getDatabase();
    await cleanupLoginCounters(emails);
    const users = await db.collection('user').find({ email: { $in: [...emails] } }).toArray();
    const ids = users.map(user => user._id);
    await db.collection('session').deleteMany({ userId: { $in: ids } });
    await db.collection('account').deleteMany({ userId: { $in: ids } });
    await db.collection('user').deleteMany({ _id: { $in: ids } });
  } finally { await closeDatabase(); }
});

describe('real auth CSRF enforcement (SEC-05, ST-03)', () => {
  it('blocks missing/cross-context pre-auth proof before registration or login side effects', async () => {
    const address = email();
    const a = await csrfHeaders(app);
    const b = await csrfHeaders(app);
    for (const path of ['/api/v1/auth/sign-up/email', '/api/v1/auth/sign-in/email']) {
      const missing = await request(app).post(path).set('Origin', env.CLIENT_ORIGIN)
        .send({ name: 'Missing token', email: address, password });
      expect(missing.status).toBe(403);
      expect(missing.body.code).toBe('csrf_invalid');
      const substituted = await request(app).post(path).set({ ...a, Cookie: b.Cookie })
        .send({ name: 'Substituted token', email: address, password });
      expect(substituted.status).toBe(403);
      expect(substituted.body.code).toBe('csrf_invalid');
    }
    expect(await getDatabase().collection('user').countDocuments({ email: address })).toBe(0);
  });

  it('rejects header tampering, query-only tokens and cross-session proof without updating the user', async () => {
    const a = await register();
    const b = await register();
    const proofA = await csrfHeaders(app, a.cookie);
    const proofB = await csrfHeaders(app, b.cookie);
    for (const headers of [
      { ...proofA, 'X-CSRF-Token': `${proofA['X-CSRF-Token']}!` },
      { ...proofA, Cookie: proofB.Cookie },
    ]) {
      const result = await request(app).post('/api/v1/auth/update-user').set(headers).send({ name: 'Altered' });
      expect(result.status).toBe(403);
      expect(result.body.code).toBe('csrf_invalid');
    }
    const queryOnly = await request(app).post(`/api/v1/auth/update-user?csrf=${proofA['X-CSRF-Token']}`)
      .set({ Origin: env.CLIENT_ORIGIN, Cookie: proofA.Cookie }).send({ name: 'Altered' });
    expect(queryOnly.status).toBe(403);
    expect(await getDatabase().collection('user').findOne({ email: a.address })).toMatchObject({ name: 'CSRF Fixture' });
    const valid = await request(app).post('/api/v1/auth/update-user').set(proofA).send({ name: 'Updated Fixture' });
    expect(valid.status).toBe(200);
  });

  it('permits valid sign-out and rejects its old session-bound proof after revocation', async () => {
    const account = await register();
    const proof = await csrfHeaders(app, account.cookie);
    const denied = await request(app).post('/api/v1/auth/sign-out').set({ Origin: env.CLIENT_ORIGIN, Cookie: account.cookie }).send({});
    expect(denied.status).toBe(403);
    const session = await request(app).get('/api/v1/auth/get-session').set('Cookie', account.cookie);
    expect(session.body.user.email).toBe(account.address);
    expect((await request(app).post('/api/v1/auth/sign-out').set(proof).send({})).status).toBe(200);
    expect((await request(app).post('/api/v1/auth/sign-out').set(proof).send({})).status).toBe(403);
  });
});
