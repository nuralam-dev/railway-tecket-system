import { cleanupLoginCounters } from '../../test-support/login-counters.js';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import type { Db } from 'mongodb';
import { app } from '../../app.js';
import { env } from '../../config/env.js';
import { closeDatabase, connectDatabase, getDatabase } from '../../config/database.js';
import { authenticate, type AuthenticatedRequest } from '../../middleware/authenticate.js';
import { errorHandler } from '../../middleware/error-handler.js';
import { csrfHeaders } from '../../test-support/csrf.js';

/**
 * Registration/session integration tests (AC-03, IT-01 subset, ST-10).
 * Run against a real replica-set MongoDB: `npm run test:integration`.
 * Each case uses its own X-Forwarded-For address so per-IP rate-limit
 * buckets (approved 2026-12-07) never leak between tests.
 */

const PASSWORD = 'It-Test-Passw0rd!';
const stamp = randomUUID();
const fixtureEmails = new Set<string>();
let seq = 0;

const nextIp = () => `10.77.${Math.floor(seq / 200)}.${(seq++ % 200) + 1}`;

const email = (label: string) => {
  const address = `it-${label}-${stamp}-${seq}@example.test`;
  fixtureEmails.add(address);
  return address;
};

const protectedApp = express();
protectedApp.get('/protected', authenticate, (req, res) => {
  const { auth } = req as AuthenticatedRequest;
  res.json({
    user: auth.user,
    session: {
      id: auth.session.id,
      userId: auth.session.userId,
      expiresAt: auth.session.expiresAt.toISOString(),
    },
  });
});
protectedApp.use(errorHandler);

async function post(path: string, ip: string, body: Record<string, unknown>) {
  return request(app)
    .post(path)
    .set(await csrfHeaders(app))
    .set('X-Forwarded-For', ip)
    .send(body);
}

function getSession(ip: string, cookie?: string) {
  const req = request(app).get('/api/v1/auth/get-session').set('X-Forwarded-For', ip);
  return cookie ? req.set('Cookie', cookie) : req;
}

let db: Db;

beforeAll(async () => {
  if (!env.MONGODB_URI) {
    throw new Error('Integration tests require MONGODB_URI pointing at a replica set.');
  }
  await connectDatabase(env.MONGODB_URI, env.MONGODB_DB_NAME);
  db = getDatabase();
}, 30_000);

afterAll(async () => {
  if (db) {
    await cleanupLoginCounters(fixtureEmails);
    const users = await db
      .collection('user')
      .find({ email: { $in: [...fixtureEmails] } }, { projection: { _id: 1 } })
      .toArray();
    const ids = users.map((user) => user._id);
    if (ids.length > 0) {
      await db.collection('session').deleteMany({ userId: { $in: ids } });
      await db.collection('account').deleteMany({ userId: { $in: ids } });
      await db.collection('user').deleteMany({ _id: { $in: ids } });
    }
  }
  await closeDatabase();
});

describe('registration', () => {
  it('creates a Passenger and a database-backed session cookie', async () => {
    const ip = nextIp();
    const address = email('happy');
    const res = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT Passenger',
      email: address,
      password: PASSWORD,
    });

    expect(res.status).toBe(200);
    const cookie = res.headers['set-cookie']?.[0] ?? '';
    expect(cookie).toContain('better-auth.session_token');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(res.body.user).toMatchObject({
      email: address,
      name: 'IT Passenger',
      role: 'passenger',
      status: 'active',
      emailVerified: false,
    });
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);

    const storedUser = await db.collection('user').findOne({ email: address });
    expect(storedUser).toMatchObject({
      email: address,
      name: 'IT Passenger',
      role: 'passenger',
      status: 'active',
      emailVerified: false,
    });
    expect(storedUser).not.toHaveProperty('password');
    expect(storedUser).not.toHaveProperty('passwordHash');
    const storedSession = await db.collection('session').findOne({ userId: storedUser!._id });
    expect(storedSession?.expiresAt).toBeInstanceOf(Date);

    // The session is read back from the cookie alone — the response-body
    // token (library default, flagged in openapi/decisions) is never used here.
    const session = await getSession(ip, cookie.split(';')[0]);
    expect(session.status).toBe(200);
    expect(session.body.user.email).toBe(address);
    expect(session.body.user.role).toBe('passenger');
    expect(session.body.session.expiresAt).toBeTruthy();
  });

  it('rejects invalid name, email, and password inputs', async () => {
    const noName = await post('/api/v1/auth/sign-up/email', nextIp(), {
      email: email('noname'),
      password: PASSWORD,
    });
    expect(noName.status).toBe(400);
    expect(noName.body.code).toBe('VALIDATION_ERROR');

    const emptyName = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: '',
      email: email('emptyname'),
      password: PASSWORD,
    });
    expect(emptyName.status).toBe(400);
    expect(emptyName.body.code).toBe('VALIDATION_ERROR');

    const blankName = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: '   ',
      email: email('blankname'),
      password: PASSWORD,
    });
    expect(blankName.status).toBe(400);
    expect(blankName.body.code).toBe('VALIDATION_ERROR');

    const longName = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'a'.repeat(129),
      email: email('longname'),
      password: PASSWORD,
    });
    expect(longName.status).toBe(400);
    expect(longName.body.code).toBe('VALIDATION_ERROR');

    const badEmail = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'X',
      email: 'not-an-email',
      password: PASSWORD,
    });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body.code).toBe('VALIDATION_ERROR');

    const longEmail = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'X',
      email: `${'a'.repeat(50)}@${'b'.repeat(200)}.test`,
      password: PASSWORD,
    });
    expect(longEmail.status).toBe(400);
    expect(longEmail.body.code).toBe('VALIDATION_ERROR');

    const emptyPassword = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'X',
      email: email('emptypass'),
      password: '',
    });
    expect(emptyPassword.status).toBe(400);
    expect(emptyPassword.body.code).toBe('VALIDATION_ERROR');

    const shortPassword = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'X',
      email: email('short'),
      password: 'short',
    });
    expect(shortPassword.status).toBe(400);
    expect(shortPassword.body.code).toBe('PASSWORD_TOO_SHORT');

    const longPassword = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'X',
      email: email('long'),
      password: 'a'.repeat(129),
    });
    expect(longPassword.status).toBe(400);
    expect(longPassword.body.code).toBe('PASSWORD_TOO_LONG');
  });

  it('rejects a duplicate email (case-insensitive) and stores exactly one account', async () => {
    const ip = nextIp();
    const address = email('dup');

    const first = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT Dup',
      email: address,
      password: PASSWORD,
    });
    expect(first.status).toBe(200);

    const second = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT Dup',
      email: address,
      password: PASSWORD,
    });
    expect(second.status).toBe(422);
    expect(second.body.code).toBe('USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL');

    const upperDup = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT Dup',
      email: address.toUpperCase(),
      password: PASSWORD,
    });
    expect(upperDup.status).toBe(422);
    expect(upperDup.body.code).toBe('USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL');

    const users = await db.collection('user').find({ email: address }).toArray();
    expect(users).toHaveLength(1);
    expect(await db.collection('account').countDocuments({ userId: users[0]!._id })).toBe(1);
  });

  it('ignores client-supplied role, status, and emailVerified (no privilege escalation)', async () => {
    const ip = nextIp();
    const address = email('escalation');

    const res = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT Escalation',
      email: address,
      password: PASSWORD,
      role: 'admin',
      status: 'disabled',
      emailVerified: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('passenger');
    expect(res.body.user.status).toBe('active');
    expect(res.body.user.emailVerified).toBe(false);

    const stored = await db.collection('user').findOne({ email: address });
    expect(stored?.role).toBe('passenger');
    expect(stored?.status).toBe('active');
    expect(stored?.emailVerified).toBe(false);
  });

  it('stores only a scrypt hash, never the plaintext password', async () => {
    const ip = nextIp();
    const address = email('hash');

    const res = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT Hash',
      email: address,
      password: PASSWORD,
    });
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);

    const user = await db.collection('user').findOne({ email: address });
    expect(user).not.toBeNull();
    const account = await db.collection('account').findOne({ userId: user!._id });
    expect(account).not.toBeNull();
    // salt(16 bytes = 32 hex) : scrypt key(64 bytes = 128 hex), node scrypt
    // N=16384 r=16 p=1 — assert as a boolean so no hash ever prints.
    const isScryptHash = /^[0-9a-f]{32}:[0-9a-f]{128}$/.test(account!.password);
    expect(isScryptHash).toBe(true);
    expect(account!.password.includes(PASSWORD)).toBe(false);
  });

  it('rejects state-changing auth requests that lack an Origin', async () => {
    const ip = nextIp();

    // Foreign Origin: rejected by deny-by-default CORS (Problem document).
    const foreign = await request(app)
      .post('/api/v1/auth/sign-up/email')
      .set('Origin', 'http://evil.example')
      .set('X-Forwarded-For', ip)
      .send({ name: 'X', email: email('foreign'), password: PASSWORD });
    expect(foreign.status).toBe(403);
    expect(foreign.body.code).toBe('origin_not_allowed');
    expect(foreign.headers['content-type']).toMatch(/application\/problem\+json/);

    // Cookie-bearing request without Origin: API CSRF/origin guard (403).
    const csrfAddress = email('csrf');
    const created = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT CSRF',
      email: csrfAddress,
      password: PASSWORD,
    });
    expect(created.status).toBe(200);
    const login = await post('/api/v1/auth/sign-in/email', ip, {
      email: csrfAddress,
      password: PASSWORD,
    });
    expect(login.status).toBe(200);
    const cookie = (login.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';
    const noOrigin = await request(app)
      .post('/api/v1/auth/sign-out')
      .set(await csrfHeaders(app, cookie))
      .unset('Origin')
      .set('X-Forwarded-For', ip)
      .send({});
    expect(noOrigin.status).toBe(403);
    expect(noOrigin.body.code).toBe('csrf_origin_invalid');

    // Cross-site browser form metadata cannot bypass the required Origin.
    const crossSite = await request(app)
      .post('/api/v1/auth/sign-up/email')
      .set('Sec-Fetch-Site', 'cross-site')
      .set('Sec-Fetch-Mode', 'navigate')
      .set('Sec-Fetch-Dest', 'document')
      .set('X-Forwarded-For', ip)
      .send({ name: 'X', email: email('crosssite'), password: PASSWORD });
    expect(crossSite.status).toBe(403);
    expect(crossSite.body.code).toBe('csrf_origin_invalid');
  });
});

describe('login and logout session lifecycle (IT-01, ST-10)', () => {
  const address = email('lifecycle');
  let registerCookie = '';

  beforeAll(async () => {
    const ip = nextIp();
    const res = await post('/api/v1/auth/sign-up/email', ip, {
      name: 'IT Lifecycle',
      email: address,
      password: PASSWORD,
    });
    registerCookie = (res.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';
  }, 30_000);

  it('rejects invalid credentials and malformed login input without issuing a session', async () => {
    const wrongPass = await post('/api/v1/auth/sign-in/email', nextIp(), {
      email: address,
      password: 'Wrong-Password-1!',
    });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.code).toBe('INVALID_EMAIL_OR_PASSWORD');
    expect(wrongPass.headers['set-cookie']).toBeUndefined();

    const unknownUser = await post('/api/v1/auth/sign-in/email', nextIp(), {
      email: email('unknown'),
      password: PASSWORD,
    });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.code).toBe('INVALID_EMAIL_OR_PASSWORD');
    expect(unknownUser.headers['set-cookie']).toBeUndefined();

    const badEmail = await post('/api/v1/auth/sign-in/email', nextIp(), {
      email: 'not-an-email',
      password: PASSWORD,
    });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body.code).toBe('INVALID_EMAIL');

    const longPass = await post('/api/v1/auth/sign-in/email', nextIp(), {
      email: address,
      password: 'a'.repeat(129),
    });
    expect(longPass.status).toBe(400);
    expect(longPass.body.code).toBe('PASSWORD_TOO_LONG');
  });

  it('logs in with correct credentials and ends access after logout', async () => {
    const ip = nextIp();
    const login = await post('/api/v1/auth/sign-in/email', ip, {
      email: address,
      password: PASSWORD,
    });
    expect(login.status).toBe(200);
    const cookie = (login.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';
    expect(cookie).toContain('better-auth.session_token');

    const active = await getSession(ip, cookie);
    expect(active.status).toBe(200);
    expect(active.body.user.email).toBe(address);

    const logout = await request(app)
      .post('/api/v1/auth/sign-out')
      .set(await csrfHeaders(app, cookie))
      .set('X-Forwarded-For', ip)
      .send({});
    expect(logout.status).toBe(200);
    expect(logout.body.success).toBe(true);
    expect(logout.headers['set-cookie']?.[0]).toMatch(/Max-Age=0/i);

    // Server-side session is gone: the old cookie no longer resolves.
    const reuse = await getSession(ip, cookie);
    expect(reuse.status).toBe(200);
    expect(Boolean(reuse.body?.session)).toBe(false);

    // The earlier registration session is ended too — no session survives
    // its logout (ST-10).
    const logoutRegister = await request(app)
      .post('/api/v1/auth/sign-out')
      .set(await csrfHeaders(app, registerCookie))
      .set('X-Forwarded-For', ip)
      .send({});
    expect(logoutRegister.status).toBe(200);
    const registerReuse = await getSession(ip, registerCookie);
    expect(Boolean(registerReuse.body?.session)).toBe(false);
  });

  it('rejects inactive (disabled) users at login and invalidates existing sessions', async () => {
    const disabledAddress = email('disabled');
    const reg = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'IT Disabled',
      email: disabledAddress,
      password: PASSWORD,
    });
    expect(reg.status).toBe(200);
    const existingCookie = (reg.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';

    const userDoc = await db.collection('user').findOne({ email: disabledAddress });
    expect(userDoc).not.toBeNull();
    await db.collection('user').updateOne({ _id: userDoc!._id }, { $set: { status: 'disabled' } });

    // Valid credentials for a disabled user are rejected before session creation.
    const disabledLogin = await post('/api/v1/auth/sign-in/email', nextIp(), {
      email: disabledAddress,
      password: PASSWORD,
    });
    expect(disabledLogin.status).toBe(403);
    expect(disabledLogin.body.code).toBe('ACCOUNT_DISABLED');
    expect(disabledLogin.headers['set-cookie']).toBeUndefined();

    // Wrong password on a disabled account still returns 401 (no status disclosure).
    const disabledWrongPass = await post('/api/v1/auth/sign-in/email', nextIp(), {
      email: disabledAddress,
      password: 'Wrong-Password-1!',
    });
    expect(disabledWrongPass.status).toBe(401);
    expect(disabledWrongPass.body.code).toBe('INVALID_EMAIL_OR_PASSWORD');

    // Existing session cookie is rejected by authenticate (401 Problem) and revoked.
    const protectedRes = await request(protectedApp)
      .get('/protected')
      .set('Cookie', existingCookie);
    expect(protectedRes.status).toBe(401);
    expect(protectedRes.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(protectedRes.body.code).toBe('unauthorized');
    expect(await db.collection('session').countDocuments({ userId: userDoc!._id })).toBe(0);

    // Re-checking get-session on a fresh session after disable clears cookie & returns null.
    await db.collection('user').updateOne({ _id: userDoc!._id }, { $set: { status: 'active' } });
    const freshLogin = await post('/api/v1/auth/sign-in/email', nextIp(), {
      email: disabledAddress,
      password: PASSWORD,
    });
    expect(freshLogin.status).toBe(200);
    const freshCookie = (freshLogin.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';
    await db.collection('user').updateOne({ _id: userDoc!._id }, { $set: { status: 'disabled' } });

    const sessionRes = await getSession(nextIp(), freshCookie);
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body).toBeNull();
    expect(sessionRes.headers['set-cookie']?.[0]).toMatch(/Max-Age=0/i);
    expect(await db.collection('session').countDocuments({ userId: userDoc!._id })).toBe(0);
  });
});

describe('authenticate middleware (AD-07, SEC-01)', () => {
  const address = email('middleware');
  let cookie = '';
  let bodyToken = '';
  let userId = '';

  beforeAll(async () => {
    const res = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'IT Middleware',
      email: address,
      password: PASSWORD,
    });
    expect(res.status).toBe(200);
    cookie = (res.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';
    bodyToken = res.body.token;
    userId = res.body.user.id;
  }, 30_000);

  it('attaches typed auth context for a valid session cookie without exposing token', async () => {
    const res = await request(protectedApp)
      .get('/protected')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: userId,
      email: address,
      name: 'IT Middleware',
      role: 'passenger',
      status: 'active',
      emailVerified: false,
    });
    expect(res.body.session.userId).toBe(userId);
    expect(res.body.session.id).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain(bodyToken);
  });

  it('rejects missing, malformed, and Bearer-token-only requests with 401 Problem', async () => {
    const missing = await request(protectedApp).get('/protected');
    expect(missing.status).toBe(401);
    expect(missing.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(missing.body.code).toBe('unauthorized');

    const malformed = await request(protectedApp)
      .get('/protected')
      .set('Cookie', 'better-auth.session_token=tampered.invalid.signature');
    expect(malformed.status).toBe(401);
    expect(malformed.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(malformed.body.code).toBe('unauthorized');

    // Response-body token in Authorization header must not authenticate without cookie.
    const bearer = await request(protectedApp)
      .get('/protected')
      .set('Authorization', `Bearer ${bodyToken}`);
    expect(bearer.status).toBe(401);
    expect(bearer.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(bearer.body.code).toBe('unauthorized');
  });

  it('rejects expired and logged-out sessions with 401 Problem', async () => {
    const userDoc = await db.collection('user').findOne({ email: address });
    expect(userDoc).not.toBeNull();

    // Expire the active session in MongoDB.
    await db.collection('session').updateMany(
      { userId: userDoc!._id },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } },
    );
    const expired = await request(protectedApp)
      .get('/protected')
      .set('Cookie', cookie);
    expect(expired.status).toBe(401);
    expect(expired.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(expired.body.code).toBe('unauthorized');

    // Re-login, logout, then confirm authenticate rejects the logged-out cookie.
    const ip = nextIp();
    const login = await post('/api/v1/auth/sign-in/email', ip, {
      email: address,
      password: PASSWORD,
    });
    expect(login.status).toBe(200);
    const freshCookie = (login.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';

    const logout = await request(app)
      .post('/api/v1/auth/sign-out')
      .set(await csrfHeaders(app, freshCookie))
      .set('X-Forwarded-For', ip)
      .send({});
    expect(logout.status).toBe(200);

    const afterLogout = await request(protectedApp)
      .get('/protected')
      .set('Cookie', freshCookie);
    expect(afterLogout.status).toBe(401);
    expect(afterLogout.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(afterLogout.body.code).toBe('unauthorized');
  });
});

describe('rate limits (approved 2026-12-07)', () => {
  it('registration allows 5 per 15 min per IP, then 429', async () => {
    const ip = nextIp();
    const address = email('rl-reg');
    const statuses: number[] = [];

    for (let attempt = 1; attempt <= 6; attempt += 1) {
      const res = await post('/api/v1/auth/sign-up/email', ip, {
        name: 'IT Rate',
        email: address,
        password: PASSWORD,
      });
      statuses.push(res.status);
      if (attempt === 6) {
        expect(res.status).toBe(429);
        expect(res.headers['x-retry-after']).toBeTruthy();
        expect(res.body.message).toContain('Too many requests');
      }
    }
    expect(statuses.slice(0, 5)).not.toContain(429);

    // A different IP is unaffected.
    const otherIp = await post('/api/v1/auth/sign-up/email', nextIp(), {
      name: 'IT Rate Other',
      email: email('rl-reg-other'),
      password: PASSWORD,
    });
    expect(otherIp.status).toBe(200);
  });

  it('login allows 10 per 15 min per IP, then 429', async () => {
    const ip = nextIp();
    for (let attempt = 1; attempt <= 10; attempt += 1) {
      const res = await post('/api/v1/auth/sign-in/email', ip, {
        email: email('rl-login'),
        password: 'Wrong-Password-1!',
      });
      expect(res.status).toBe(401);
    }
    const blocked = await post('/api/v1/auth/sign-in/email', ip, {
      email: email('rl-login'),
      password: 'Wrong-Password-1!',
    });
    expect(blocked.status).toBe(429);
    expect(blocked.headers['x-retry-after']).toBeTruthy();
  }, 30_000);

  it('general auth allows 100 per minute per IP, then 429', async () => {
    const ip = nextIp();
    let last = 0;
    for (let attempt = 1; attempt <= 101; attempt += 1) {
      const res = await getSession(ip);
      last = res.status;
      if (attempt <= 100) expect(res.status).toBe(200);
    }
    expect(last).toBe(429);
  });
});
