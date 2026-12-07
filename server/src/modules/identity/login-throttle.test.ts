import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ensureLoginClient, LOGIN_CLIENT_COOKIE, readLoginClient } from './client-identity.js';
import { accountThrottleKey, createLoginThrottle, normalizeLoginIdentifier, progressiveDelay } from './login-throttle.js';
import type { Db } from 'mongodb';

afterEach(() => { vi.useRealTimers(); });

describe('hybrid throttle policy', () => {
  it('normalizes account identifiers, hashes keys and caps progressive delay', () => {
    expect(normalizeLoginIdentifier('  Passenger@Example.Test ')).toBe('passenger@example.test');
    expect(accountThrottleKey(' A@Example.Test ')).toBe(accountThrottleKey('a@example.test'));
    expect(accountThrottleKey('a@example.test')).not.toContain('example');
    expect([0, 4, 5, 9, 10, 19, 20, 39, 40, 1_000_000].map(progressiveDelay))
      .toEqual([0, 0, 250, 250, 500, 500, 1000, 1000, 2000, 2000]);
  });

  it('never sleeps longer than two seconds or serializes callers', async () => {
    vi.useFakeTimers();
    const throttle = createLoginThrottle({ collection: () => ({}) } as unknown as Db);
    let completed = 0;
    const admission = { id: '', pairKey: '', accountKey: '', delayMs: 1_000_000 };
    const pending = Promise.all([throttle.wait(admission), throttle.wait(admission)]).then(() => { completed++; });
    await vi.advanceTimersByTimeAsync(1999);
    expect(completed).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(completed).toBe(1);
  });
});

describe('server-issued client identity', () => {
  it('signs a stable HttpOnly identity and rejects forged, expired and shadowed cookies', async () => {
    const app = express();
    app.get('/client', (req, res) => { ensureLoginClient(req, res); res.json({ ok: true }); });
    const first = await request(app).get('/client').set('X-Client-Id', 'chosen-by-attacker');
    const header = first.headers['set-cookie'][0];
    const cookie = header.split(';')[0];
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(readLoginClient(cookie)).toMatch(/^[\w-]{43}$/);
    expect(readLoginClient(cookie)).not.toBe('chosen-by-attacker');
    expect(readLoginClient(`${LOGIN_CLIENT_COOKIE}=v1.123.fake.signature`)).toBeNull();
    expect(readLoginClient(`${cookie}; ${cookie}`)).toBeNull();
    expect(readLoginClient(`${cookie.slice(0, -1)}!`)).toBeNull();
    const tokenExpiry = Number(cookie.slice(cookie.indexOf('=') + 1).split('.')[1]);
    expect(readLoginClient(cookie, tokenExpiry)).toBeNull();
    const repeated = await request(app).get('/client').set('Cookie', cookie).set('X-Client-Id', 'another-id');
    expect(repeated.headers['set-cookie']).toBeUndefined();
  });
});
