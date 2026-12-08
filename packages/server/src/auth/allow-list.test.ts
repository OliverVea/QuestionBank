import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../index.js';
import { FakeProvider } from '../llm/fake-provider.js';
import { Store } from '../storage/store.js';
import { allowListFromEnv, withAllowList } from './allow-list.js';
import type { VerifyBearer } from './verify-bearer.js';

// The token names the caller: `Bearer user:<login>` is a person (sub and login), `Bearer
// machine:<sub>` a machine client (sub only, as a client-credentials token asking for `openid`).
const claimsVerifier: VerifyBearer = async (token) => {
  const [kind, name] = token.split(':');
  if (!kind || !name) throw new Error('no token');
  const claims = kind === 'user' ? { sub: `id-of-${name}`, preferred_username: name } : { sub: name };
  return { customerId: claims.sub, claims };
};

const allow = allowListFromEnv({
  QB_AUTH_ALLOW_USERS: 'oliver, OliverVea',
  QB_AUTH_ALLOW_SUBJECTS: 'questionbank-smoke',
});

let dir: string;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'qb-allow-'));
  app = createApp(await Store.open(dir), new FakeProvider(), null, withAllowList(claimsVerifier, allow));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('the allow-list', () => {
  it.each([
    ['user:oliver', 200],
    ['user:olivervea', 200],
    ['machine:questionbank-smoke', 200],
    ['user:stranger', 403],
    // Catches: a subject entry matched against the login, which anyone could pick.
    ['user:questionbank-smoke', 403],
    ['machine:oliver', 403],
    ['', 401],
  ])('%s gets %i from the API', async (token, status) => {
    const res = await request(app).get('/api/books').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(status);
  });

  it('leaves health open', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('lets every valid token in when empty', async () => {
    const open = createApp(await Store.open(dir), new FakeProvider(), null, withAllowList(claimsVerifier, allowListFromEnv({})));
    const res = await request(open).get('/api/books').set('Authorization', 'Bearer user:stranger');
    expect(res.status).toBe(200);
  });
});
