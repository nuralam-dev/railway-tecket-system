import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env.js';
import { resolveRequestAuth, type RequestAuthContext } from '../modules/identity/index.js';
import { issueCsrfToken, requireCsrfToken } from './csrf.js';
import { errorHandler } from './error-handler.js';

vi.mock('../modules/identity/index.js', async () => ({
  resolveRequestAuth: vi.fn(),
  ensureLoginClient: (await import('../modules/identity/client-identity.js')).ensureLoginClient,
}));
const resolveAuth = vi.mocked(resolveRequestAuth);
const app = express();
app.get('/api/v1/csrf', issueCsrfToken);
app.use('/api/v1', requireCsrfToken);
app.all('/api/v1/fixture', (_req, res) => { res.json({ ok: true }); });
app.use(errorHandler);

function auth(id: string): RequestAuthContext {
  return {
    user: { id: 'user', name: 'Fixture', email: 'fixture@example.test', role: 'passenger', status: 'active', emailVerified: false },
    session: { id, userId: 'user', expiresAt: new Date(Date.now() + 60_000) },
  };
}

beforeEach(() => { resolveAuth.mockResolvedValue(null); });

describe('CSRF API middleware', () => {
  it('guards bootstrap origin and never caches the proof', async () => {
    expect((await request(app).get('/api/v1/csrf')).status).toBe(403);
    expect((await request(app).get('/api/v1/csrf').set('Origin', 'https://evil.test')).status).toBe(403);
    const response = await request(app).get('/api/v1/csrf').set('Origin', env.CLIENT_ORIGIN);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers.vary).toContain('Cookie');
    expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly/);
    expect(response.headers['set-cookie'][0]).toMatch(/SameSite=Lax/);
  });

  it('allows same-origin browser fetch metadata only for a same-origin deployment', async () => {
    const originalOrigin = env.CLIENT_ORIGIN;
    try {
      env.CLIENT_ORIGIN = env.BETTER_AUTH_URL;
      const proof = await request(app).get('/api/v1/csrf')
        .set('Sec-Fetch-Site', 'same-origin').set('Sec-Fetch-Mode', 'cors').set('Sec-Fetch-Dest', 'empty');
      expect(proof.status).toBe(200);
      expect((await request(app).get('/api/v1/csrf')
        .set('Sec-Fetch-Site', 'cross-site').set('Sec-Fetch-Mode', 'navigate').set('Sec-Fetch-Dest', 'document')).status).toBe(403);
    } finally { env.CLIENT_ORIGIN = originalOrigin; }
  });

  it('requires pre-auth proof on every unsafe method and rejects cross-context substitution', async () => {
    const a = request.agent(app);
    const b = request.agent(app);
    const proof = await a.get('/api/v1/csrf').set('Origin', env.CLIENT_ORIGIN);
    await b.get('/api/v1/csrf').set('Origin', env.CLIENT_ORIGIN);
    for (const method of ['post', 'put', 'patch', 'delete'] as const) {
      expect((await a[method]('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN)).status).toBe(403);
      expect((await a[method]('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN).set('X-CSRF-Token', proof.body.token)).status).toBe(200);
    }
    expect((await b.post('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN).set('X-CSRF-Token', proof.body.token)).status).toBe(403);
    expect((await a.post('/api/v1/fixture').set('X-CSRF-Token', proof.body.token)).status).toBe(403);
    expect((await a.get('/api/v1/fixture')).status).toBe(200);
  });

  it('binds proof to the current session and invalidates pre-auth/session replay on transitions', async () => {
    const browser = request.agent(app);
    const anonymous = await browser.get('/api/v1/csrf').set('Origin', env.CLIENT_ORIGIN);
    resolveAuth.mockResolvedValue(auth('session-a'));
    expect((await browser.post('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN).set('X-CSRF-Token', anonymous.body.token)).status).toBe(403);
    const signedIn = await browser.get('/api/v1/csrf').set('Origin', env.CLIENT_ORIGIN);
    expect(signedIn.headers['set-cookie'][0]).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect((await browser.post('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN).set('X-CSRF-Token', signedIn.body.token)).status).toBe(200);
    resolveAuth.mockResolvedValue(auth('session-b'));
    expect((await browser.post('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN).set('X-CSRF-Token', signedIn.body.token)).status).toBe(403);
    resolveAuth.mockResolvedValue(null);
    expect((await browser.post('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN).set('X-CSRF-Token', signedIn.body.token)).status).toBe(403);
    expect((await browser.post('/api/v1/fixture').set('Origin', env.CLIENT_ORIGIN).set('X-CSRF-Token', anonymous.body.token)).status).toBe(403);
  });
});
