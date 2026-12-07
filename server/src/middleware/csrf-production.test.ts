import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { issueCsrfToken } from './csrf.js';
import { errorHandler } from './error-handler.js';

vi.mock('../config/env.js', () => ({ env: {
  NODE_ENV: 'production', BETTER_AUTH_SECRET: 'production-test-secret-32-characters',
  CLIENT_ORIGIN: 'https://app.example.test', BETTER_AUTH_URL: 'https://api.example.test',
} }));
vi.mock('../modules/identity/index.js', async () => ({
  resolveRequestAuth: vi.fn(async () => null),
  ensureLoginClient: (await import('../modules/identity/client-identity.js')).ensureLoginClient,
}));

it('uses a Secure HttpOnly host-only production pre-auth cookie', async () => {
  const app = express();
  app.get('/api/v1/csrf', issueCsrfToken);
  app.use(errorHandler);
  const response = await request(app).get('/api/v1/csrf').set('Origin', 'https://app.example.test');
  expect(response.status).toBe(200);
  const cookie = response.headers['set-cookie'][0];
  expect(cookie).toMatch(/^__Host-railway\.csrf_context=/);
  expect(cookie).toContain('HttpOnly');
  expect(cookie).toContain('Secure');
  expect(cookie).toContain('SameSite=Lax');
  expect(cookie).toContain('Path=/');
  expect(cookie).not.toContain('Domain=');
  const setCookies = response.headers['set-cookie'];
  const clientCookie = (Array.isArray(setCookies) ? setCookies : [setCookies])
    .find((value: string) => value.startsWith('__Host-railway.login_client='));
  expect(clientCookie).toContain('HttpOnly');
  expect(clientCookie).toContain('Secure');
  expect(clientCookie).toContain('SameSite=Lax');
  expect(clientCookie).toContain('Path=/');
  expect(clientCookie).not.toContain('Domain=');
});
