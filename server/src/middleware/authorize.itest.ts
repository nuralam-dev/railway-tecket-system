import { cleanupLoginCounters } from '../test-support/login-counters.js';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import type { Db } from 'mongodb';
import { app } from '../app.js';
import { env } from '../config/env.js';
import { closeDatabase, connectDatabase, getDatabase } from '../config/database.js';
import { authenticate, type AuthenticatedRequest } from './authenticate.js';
import { requireOwnership, requireRole } from './authorize.js';
import { errorHandler } from './error-handler.js';
import { csrfHeaders } from '../test-support/csrf.js';

/**
 * RBAC & ownership integration tests (AC-04, IT-02–IT-04, ST-01, ST-09).
 * Uses real Better Auth cookie sessions backed by MongoDB and isolated
 * in-memory fixture records (no booking or railway business features).
 */

const PASSWORD = 'Rbac-Test-Passw0rd!';
const stamp = randomUUID();
const fixtureEmails = new Set<string>();
let seq = 0;

const nextIp = () => `10.88.${Math.floor(seq / 200)}.${(seq++ % 200) + 1}`;
const email = (label: string) => {
  const address = `rbac-${label}-${stamp}-${seq}@example.test`;
  fixtureEmails.add(address);
  return address;
};

async function registerAndGetSession(label: string) {
  const ip = nextIp();
  const address = email(label);
  const res = await request(app)
    .post('/api/v1/auth/sign-up/email')
    .set(await csrfHeaders(app))
    .set('X-Forwarded-For', ip)
    .send({ name: `RBAC ${label}`, email: address, password: PASSWORD });
  expect(res.status).toBe(200);
  const cookie = (res.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';
  return { id: res.body.user.id as string, email: address, cookie };
}

let db: Db;
let passengerA: { id: string; email: string; cookie: string };
let passengerB: { id: string; email: string; cookie: string };
let adminUser: { id: string; email: string; cookie: string };

const fixtureRecords = new Map<string, { id: string; ownerId: string }>();

const rbacApp = express();
rbacApp.use(express.json());

// Guest-accessible route (unauthenticated allowed).
rbacApp.get('/fixtures/public', (_req, res) => {
  res.json({ access: 'public' });
});

// Passenger-only route (Admin denied per FR-37).
rbacApp.post('/fixtures/passenger-only', authenticate, requireRole('passenger'), (req, res) => {
  const { auth } = req as AuthenticatedRequest;
  res.json({ actorId: auth.user.id, role: auth.user.role });
});

// Admin-only route (Passenger denied per FR-18/FR-21).
rbacApp.get('/fixtures/admin-only', authenticate, requireRole('admin'), (req, res) => {
  const { auth } = req as AuthenticatedRequest;
  res.json({ actorId: auth.user.id, role: auth.user.role });
});

// Owner-only route (e.g., ticket PDF boundary: Admin denied per FR-37).
rbacApp.get(
  '/fixtures/owner-only/:id',
  authenticate,
  requireRole('passenger'),
  requireOwnership((req) => fixtureRecords.get(String(req.params.id))?.ownerId, {
    allowAdmin: false,
  }),
  (req, res) => {
    const { auth } = req as AuthenticatedRequest;
    res.json({ recordId: req.params.id, actorId: auth.user.id });
  },
);

// Owner-or-Admin route (e.g., booking/payment inspection per FR-15/FR-20/FR-29).
rbacApp.get(
  '/fixtures/owner-or-admin/:id',
  authenticate,
  requireRole('passenger', 'admin'),
  requireOwnership((req) => fixtureRecords.get(String(req.params.id))?.ownerId, {
    allowAdmin: true,
  }),
  (req, res) => {
    const { auth } = req as AuthenticatedRequest;
    res.json({ recordId: req.params.id, actorId: auth.user.id });
  },
);

// Resource-hiding ownership route (404 on cross-user access to prevent IDOR enumeration).
rbacApp.get(
  '/fixtures/hidden/:id',
  requireOwnership((req) => fixtureRecords.get(String(req.params.id))?.ownerId, {
    allowAdmin: false,
    failureMode: 'not_found',
  }),
  (req, res) => {
    res.json({ recordId: req.params.id });
  },
);

// Deny-by-default route with no granted roles.
rbacApp.get('/fixtures/default-deny', requireRole(), (_req, res) => {
  res.json({ ok: true });
});

rbacApp.use(errorHandler);

beforeAll(async () => {
  if (!env.MONGODB_URI) {
    throw new Error('Integration tests require MONGODB_URI pointing at a replica set.');
  }
  await connectDatabase(env.MONGODB_URI, env.MONGODB_DB_NAME);
  db = getDatabase();

  passengerA = await registerAndGetSession('passenger-a');
  passengerB = await registerAndGetSession('passenger-b');

  // Register an account (always created as `passenger`), then promote to `admin`
  // in DB and sign in to obtain a server-issued Admin session cookie.
  const promoted = await registerAndGetSession('admin');
  const userDoc = await db.collection('user').findOne({ email: promoted.email });
  expect(userDoc).not.toBeNull();
  await db.collection('user').updateOne({ _id: userDoc!._id }, { $set: { role: 'admin' } });
  const adminLogin = await request(app)
    .post('/api/v1/auth/sign-in/email')
    .set(await csrfHeaders(app))
    .set('X-Forwarded-For', nextIp())
    .send({ email: promoted.email, password: PASSWORD });
  expect(adminLogin.status).toBe(200);
  expect(adminLogin.body.user.role).toBe('admin');
  adminUser = {
    id: promoted.id,
    email: promoted.email,
    cookie: (adminLogin.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '',
  };

  fixtureRecords.set('rec-a', { id: 'rec-a', ownerId: passengerA.id });
  fixtureRecords.set('rec-b', { id: 'rec-b', ownerId: passengerB.id });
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
  fixtureRecords.clear();
  await closeDatabase();
});

describe('server-side RBAC and ownership enforcement', () => {
  it('treats Guest as unauthenticated: allows public routes and denies protected routes with 401', async () => {
    const pub = await request(rbacApp).get('/fixtures/public');
    expect(pub.status).toBe(200);

    for (const [method, path] of [
      ['post', '/fixtures/passenger-only'],
      ['get', '/fixtures/admin-only'],
      ['get', '/fixtures/owner-only/rec-a'],
      ['get', '/fixtures/owner-or-admin/rec-a'],
      ['get', '/fixtures/hidden/rec-a'],
      ['get', '/fixtures/default-deny'],
    ] as const) {
      const res = await request(rbacApp)[method](path);
      expect(res.status).toBe(401);
      expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
      expect(res.body.code).toBe('unauthorized');
    }
  });

  it('enforces Passenger and Admin role boundaries and deny-by-default', async () => {
    // Passenger allowed on passenger-only, denied on admin-only and default-deny.
    const pAllowed = await request(rbacApp)
      .post('/fixtures/passenger-only')
      .set('Cookie', passengerA.cookie)
      .send({});
    expect(pAllowed.status).toBe(200);
    expect(pAllowed.body).toEqual({ actorId: passengerA.id, role: 'passenger' });

    const pAdminDenied = await request(rbacApp)
      .get('/fixtures/admin-only')
      .set('Cookie', passengerA.cookie);
    expect(pAdminDenied.status).toBe(403);
    expect(pAdminDenied.body.code).toBe('forbidden');

    const pDefaultDeny = await request(rbacApp)
      .get('/fixtures/default-deny')
      .set('Cookie', passengerA.cookie);
    expect(pDefaultDeny.status).toBe(403);

    // Admin allowed on admin-only, denied on passenger-only (FR-37) and default-deny.
    const aAllowed = await request(rbacApp)
      .get('/fixtures/admin-only')
      .set('Cookie', adminUser.cookie);
    expect(aAllowed.status).toBe(200);
    expect(aAllowed.body).toEqual({ actorId: adminUser.id, role: 'admin' });

    const aPassengerDenied = await request(rbacApp)
      .post('/fixtures/passenger-only')
      .set('Cookie', adminUser.cookie)
      .send({});
    expect(aPassengerDenied.status).toBe(403);
    expect(aPassengerDenied.body.code).toBe('forbidden');

    const aDefaultDeny = await request(rbacApp)
      .get('/fixtures/default-deny')
      .set('Cookie', adminUser.cookie);
    expect(aDefaultDeny.status).toBe(403);
  });

  it('prevents cross-user IDOR and enforces Admin owner-only vs owner-or-Admin boundaries', async () => {
    // Owner succeeds on owner-only, owner-or-admin, and hidden-owner.
    expect(
      (await request(rbacApp).get('/fixtures/owner-only/rec-a').set('Cookie', passengerA.cookie)).status,
    ).toBe(200);
    expect(
      (await request(rbacApp).get('/fixtures/owner-or-admin/rec-a').set('Cookie', passengerA.cookie)).status,
    ).toBe(200);
    expect(
      (await request(rbacApp).get('/fixtures/hidden/rec-a').set('Cookie', passengerA.cookie)).status,
    ).toBe(200);

    // Cross-user Passenger B denied on all of Passenger A's records.
    const bOwnerOnly = await request(rbacApp)
      .get('/fixtures/owner-only/rec-a')
      .set('Cookie', passengerB.cookie);
    expect(bOwnerOnly.status).toBe(403);
    expect(bOwnerOnly.body.code).toBe('forbidden');

    const bOwnerOrAdmin = await request(rbacApp)
      .get('/fixtures/owner-or-admin/rec-a')
      .set('Cookie', passengerB.cookie);
    expect(bOwnerOrAdmin.status).toBe(403);
    expect(bOwnerOrAdmin.body.code).toBe('forbidden');

    const bHidden = await request(rbacApp)
      .get('/fixtures/hidden/rec-a')
      .set('Cookie', passengerB.cookie);
    expect(bHidden.status).toBe(404);
    expect(bHidden.body.code).toBe('not_found');

    // Admin allowed on owner-or-admin (FR-20/FR-29), denied on owner-only (FR-37).
    const adminOwnerOrAdmin = await request(rbacApp)
      .get('/fixtures/owner-or-admin/rec-a')
      .set('Cookie', adminUser.cookie);
    expect(adminOwnerOrAdmin.status).toBe(200);

    const adminOwnerOnly = await request(rbacApp)
      .get('/fixtures/owner-only/rec-a')
      .set('Cookie', adminUser.cookie);
    expect(adminOwnerOnly.status).toBe(403);
    expect(adminOwnerOnly.body.code).toBe('forbidden');

    // Missing resources return 404 even for Admin and valid Passengers.
    expect(
      (await request(rbacApp).get('/fixtures/owner-or-admin/nonexistent').set('Cookie', adminUser.cookie)).status,
    ).toBe(404);
    expect(
      (await request(rbacApp).get('/fixtures/owner-only/nonexistent').set('Cookie', passengerA.cookie)).status,
    ).toBe(404);
  });

  it('ignores client-supplied role and ownerId tampering (no privilege escalation or IDOR bypass)', async () => {
    const escalated = await request(app)
      .post('/api/v1/auth/sign-up/email')
      .set(await csrfHeaders(app))
      .set('X-Forwarded-For', nextIp())
      .send({
        name: 'RBAC Escalate',
        email: email('escalate'),
        password: PASSWORD,
        role: 'admin',
      });
    expect(escalated.status).toBe(200);
    expect(escalated.body.user.role).toBe('passenger');
    const escalatedCookie = (escalated.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';

    const adminProbe = await request(rbacApp)
      .get('/fixtures/admin-only')
      .set('Cookie', escalatedCookie)
      .set('x-user-role', 'admin')
      .set('x-user-id', adminUser.id);
    expect(adminProbe.status).toBe(403);

    const idorProbe = await request(rbacApp)
      .get(`/fixtures/owner-or-admin/rec-a?ownerId=${passengerB.id}&role=admin`)
      .set('Cookie', passengerB.cookie)
      .set('x-user-id', passengerA.id)
      .set('x-user-role', 'admin');
    expect(idorProbe.status).toBe(403);
  });

  it('blocks profile-update escalation and reads role changes from the database on each request', async () => {
    const account = await registerAndGetSession('role-change');
    const update = await request(app)
      .post('/api/v1/auth/update-user')
      .set(await csrfHeaders(app, account.cookie))
      .set('X-Forwarded-For', nextIp())
      .send({ name: 'Updated fixture', role: 'admin', status: 'disabled' });
    expect(update.status).toBe(400);
    expect(update.body.code).toBe('FIELD_NOT_ALLOWED');
    const stored = await db.collection('user').findOne({ email: account.email });
    expect(stored).toMatchObject({ role: 'passenger', status: 'active' });

    const probe = () => request(rbacApp).get('/fixtures/admin-only').set('Cookie', account.cookie);
    expect((await probe()).status).toBe(403);
    await db.collection('user').updateOne({ _id: stored!._id }, { $set: { role: 'admin' } });
    expect((await probe()).status).toBe(200);
    await db.collection('user').updateOne({ _id: stored!._id }, { $set: { role: 'passenger' } });
    expect((await probe()).status).toBe(403);
    await db.collection('user').updateOne({ _id: stored!._id }, { $set: { role: 'guest' } });
    expect((await probe()).status).toBe(401);
  });
});
