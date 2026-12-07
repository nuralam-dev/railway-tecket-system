import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthContext, UserRole } from '../modules/identity/index.js';
import {
  assertOwnership,
  checkOwnership,
  requireOwnership,
  requireRole,
} from './authorize.js';
import { errorHandler } from './error-handler.js';

function makeAuth(
  id: string,
  role: UserRole,
  status: 'active' | 'disabled' = 'active',
): RequestAuthContext {
  return {
    user: {
      id,
      email: `${id}@example.test`,
      name: id,
      role,
      status,
      emailVerified: false,
    },
    session: {
      id: `sess-${id}`,
      userId: id,
      expiresAt: new Date(Date.now() + 60_000),
    },
  };
}

function buildTestApp(attachAuth?: (req: express.Request) => void) {
  const app = express();
  app.use((req, _res, next) => {
    attachAuth?.(req);
    next();
  });

  app.get('/deny-all', requireRole(), (_req, res) => {
    res.json({ ok: true });
  });
  app.get('/passenger', requireRole('passenger'), (_req, res) => {
    res.json({ ok: true });
  });
  app.get('/admin', requireRole('admin'), (_req, res) => {
    res.json({ ok: true });
  });
  app.get(
    '/owned/:ownerId',
    requireOwnership((req) => (req.params.ownerId === 'missing' ? null : String(req.params.ownerId))),
    (_req, res) => {
      res.json({ ok: true });
    },
  );
  app.get(
    '/owned-or-admin/:ownerId',
    requireOwnership(
      (req) => (req.params.ownerId === 'missing' ? undefined : String(req.params.ownerId)),
      { allowAdmin: true },
    ),
    (_req, res) => {
      res.json({ ok: true });
    },
  );
  app.get(
    '/owned-hidden/:ownerId',
    requireOwnership((req) => String(req.params.ownerId), { failureMode: 'not_found' }),
    (_req, res) => {
      res.json({ ok: true });
    },
  );
  app.get(
    '/owned-error',
    requireOwnership(() => {
      throw new Error('database lookup exploded');
    }),
    (_req, res) => {
      res.json({ ok: true });
    },
  );

  app.use(errorHandler);
  return app;
}

describe('checkOwnership & assertOwnership', () => {
  const passengerA = makeAuth('user-a', 'passenger');
  const passengerB = makeAuth('user-b', 'passenger');
  const admin = makeAuth('admin-1', 'admin');
  const disabledOwner = makeAuth('user-a', 'passenger', 'disabled');

  it('permits matching active owner and denies cross-user or empty IDs', () => {
    expect(checkOwnership(passengerA, 'user-a')).toBe(true);
    expect(checkOwnership(passengerB, 'user-a')).toBe(false);
    expect(checkOwnership(passengerA, '')).toBe(false);
    expect(checkOwnership(passengerA, null)).toBe(false);
    expect(checkOwnership(passengerA, undefined)).toBe(false);
    expect(checkOwnership(makeAuth('', 'passenger'), '')).toBe(false);
    expect(checkOwnership(disabledOwner, 'user-a')).toBe(false);
  });

  it('denies Admin unless allowAdmin is explicitly true', () => {
    expect(checkOwnership(admin, 'user-a')).toBe(false);
    expect(checkOwnership(admin, 'user-a', { allowAdmin: true })).toBe(true);
    expect(checkOwnership(admin, '', { allowAdmin: true })).toBe(false);
    expect(checkOwnership(admin, null, { allowAdmin: true })).toBe(false);
    expect(checkOwnership(admin, 'user-a', { allowAdmin: true, allowedRoles: ['passenger'] })).toBe(false);
    expect(checkOwnership(passengerA, 'user-a', { allowedRoles: [] })).toBe(false);
  });

  it('throws 403 forbidden by default or 404 not_found when configured', () => {
    expect(() => assertOwnership(passengerA, 'user-a')).not.toThrow();
    expect(() => assertOwnership(passengerB, 'user-a')).toThrowError(/Forbidden/);
    try {
      assertOwnership(passengerB, 'user-a', { failureMode: 'not_found' });
    } catch (error) {
      expect(error).toMatchObject({ status: 404, code: 'not_found' });
    }
  });

  it('rejects unsupported persisted roles, including Guest', () => {
    for (const role of ['guest', 'superadmin', '']) {
      const invalidAuth = { ...makeAuth('user-a', 'passenger'), user: {
        ...makeAuth('user-a', 'passenger').user, role,
      } } as unknown as RequestAuthContext;
      expect(checkOwnership(invalidAuth, 'user-a')).toBe(false);
    }
  });
});

describe('requireRole & requireOwnership middleware', () => {
  it('rejects unauthenticated callers (Guest) with 401 Problem', async () => {
    const app = buildTestApp();
    for (const path of ['/deny-all', '/passenger', '/admin', '/owned/user-a']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
      expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
      expect(res.body.code).toBe('unauthorized');
    }
  });

  it('rejects inactive users even if req.auth was populated', async () => {
    const app = buildTestApp((req) => {
      req.auth = makeAuth('user-a', 'passenger', 'disabled');
    });
    const res = await request(app).get('/passenger');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('unauthorized');
  });

  it('denies by default when requireRole has no roles', async () => {
    const passengerApp = buildTestApp((req) => {
      req.auth = makeAuth('user-a', 'passenger');
    });
    const adminApp = buildTestApp((req) => {
      req.auth = makeAuth('admin-1', 'admin');
    });

    expect((await request(passengerApp).get('/deny-all')).status).toBe(403);
    expect((await request(adminApp).get('/deny-all')).status).toBe(403);
  });

  it('enforces Passenger and Admin role boundaries', async () => {
    const passengerApp = buildTestApp((req) => {
      req.auth = makeAuth('user-a', 'passenger');
    });
    const adminApp = buildTestApp((req) => {
      req.auth = makeAuth('admin-1', 'admin');
    });

    expect((await request(passengerApp).get('/passenger')).status).toBe(200);
    expect((await request(passengerApp).get('/admin')).status).toBe(403);
    expect((await request(adminApp).get('/admin')).status).toBe(200);
    expect((await request(adminApp).get('/passenger')).status).toBe(403);
  });

  it('denies unlisted roles before resolving resource ownership', async () => {
    const resolveOwner = vi.fn(() => 'admin-1');
    const app = express();
    app.use((req, _res, next) => {
      req.auth = makeAuth('admin-1', 'admin');
      next();
    });
    app.get('/restricted', requireOwnership(resolveOwner, {
      allowedRoles: ['passenger'], allowAdmin: true,
    }), (_req, res) => { res.sendStatus(200); });
    app.use(errorHandler);
    expect((await request(app).get('/restricted')).status).toBe(403);
    expect(resolveOwner).not.toHaveBeenCalled();
  });

  it('enforces ownership, 404 on missing resource, and safe 500 on resolver failure', async () => {
    const passengerApp = buildTestApp((req) => {
      req.auth = makeAuth('user-a', 'passenger');
    });
    const adminApp = buildTestApp((req) => {
      req.auth = makeAuth('admin-1', 'admin');
    });

    expect((await request(passengerApp).get('/owned/user-a')).status).toBe(200);
    expect((await request(passengerApp).get('/owned/user-b')).status).toBe(403);
    expect((await request(passengerApp).get('/owned/missing')).status).toBe(404);
    expect((await request(passengerApp).get('/owned-hidden/user-b')).status).toBe(404);
    expect((await request(adminApp).get('/owned/user-a')).status).toBe(403);
    expect((await request(adminApp).get('/owned-or-admin/user-a')).status).toBe(200);
    expect((await request(adminApp).get('/owned-or-admin/missing')).status).toBe(404);

    const errRes = await request(passengerApp).get('/owned-error');
    expect(errRes.status).toBe(500);
    expect(errRes.body.code).toBe('internal_error');
    expect(JSON.stringify(errRes.body)).not.toContain('database lookup exploded');
  });
});
