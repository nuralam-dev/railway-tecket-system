import type { Express } from 'express';
import request from 'supertest';
import { env } from '../config/env.js';

/** Production CSRF handshake for isolated HTTP/integration fixtures. */
export async function csrfHeaders(app: Express, cookie = ''): Promise<Record<string, string>> {
  let bootstrap = request(app).get('/api/v1/csrf').set('Origin', env.CLIENT_ORIGIN);
  if (cookie) bootstrap = bootstrap.set('Cookie', cookie);
  const proof = await bootstrap;
  if (proof.status !== 200 || typeof proof.body.token !== 'string') {
    throw new Error('CSRF fixture bootstrap failed');
  }
  const cookies = new Map(cookie.split(';').filter(Boolean).map((part) => {
    const index = part.indexOf('=');
    return [part.slice(0, index).trim(), part.slice(index + 1)];
  }));
  for (const value of proof.headers['set-cookie'] ?? []) {
    const pair = value.split(';')[0];
    const index = pair.indexOf('=');
    if (pair.slice(index + 1)) cookies.set(pair.slice(0, index), pair.slice(index + 1));
    else cookies.delete(pair.slice(0, index));
  }
  return {
    Origin: env.CLIENT_ORIGIN,
    'X-CSRF-Token': proof.body.token,
    Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
  };
}
