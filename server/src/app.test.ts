import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app.js';
import { env } from './config/env.js';
import { csrfHeaders } from './test-support/csrf.js';

describe('health endpoint', () => {
  it('returns liveness with no-store and no server fingerprint', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['content-type']).toMatch(/application\/json/);
  });
});

describe('error handling', () => {
  it('answers unknown routes with the Problem shape', async () => {
    const response = await request(app).get('/api/v1/definitely-missing');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      code: 'not_found',
    });
  });

  it('rejects malformed JSON without echoing the submitted body', async () => {
    const response = await request(app)
      .post('/api/v1/health')
      .set(await csrfHeaders(app))
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      type: 'about:blank',
      status: 400,
      code: 'invalid_json',
    });
    expect(response.body.detail).toBeUndefined();
  });

  it('rejects JSON bodies over the 100 KiB cap', async () => {
    const response = await request(app)
      .post('/api/v1/health')
      .set(await csrfHeaders(app))
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ filler: 'x'.repeat(101 * 1024) }));

    expect(response.status).toBe(413);
    expect(response.body).toMatchObject({
      status: 413,
      code: 'payload_too_large',
    });
  });
});

describe('CORS', () => {
  it('allows the configured client origin with credentials', async () => {
    const response = await request(app)
      .get('/api/v1/health')
      .set('Origin', env.CLIENT_ORIGIN);

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(env.CLIENT_ORIGIN);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['vary']).toMatch(/Origin/);
  });

  it('answers allowed preflight requests', async () => {
    const response = await request(app)
      .options('/api/v1/health')
      .set('Origin', env.CLIENT_ORIGIN)
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(env.CLIENT_ORIGIN);
  });

  it('rejects foreign origins with a Problem body', async () => {
    const response = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://evil.example');

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({
      type: 'about:blank',
      status: 403,
      code: 'origin_not_allowed',
    });
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
