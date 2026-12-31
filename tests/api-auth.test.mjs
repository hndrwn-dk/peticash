// Builds and starts the app, then checks that every API route needs a valid session.
// Database settings are replaced with an unusable address, so no real data is touched.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = path.join(ROOT, 'src', 'app', 'api');
const NEXT_BIN = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const SECRET = 'test-only-jwt-secret-0123456789abcdef';
const PUBLIC_ROUTES = ['/api/auth/login', '/api/auth/logout', '/api/auth/verify'];

const DUMMY_DB = 'postgresql://test:test@127.0.0.1:1/test';
const env = {
  ...process.env,
  JWT_SECRET: SECRET,
  AUTH_USERNAME: 'tester',
  AUTH_PASSWORD_HASH: 'unused',
  NEXT_TELEMETRY_DISABLED: '1',
};
for (const key of [
  'DATABASE_URL', 'DATABASE_URL_UNPOOLED', 'POSTGRES_URL', 'POSTGRES_URL_NON_POOLING',
  'POSTGRES_URL_NO_SSL', 'POSTGRES_PRISMA_URL',
]) {
  env[key] = DUMMY_DB;
}

const claims = { username: 'tester', jti: 'test' };
const valid = jwt.sign(claims, SECRET, { expiresIn: '1h' });
const badTokens = {
  'no cookie': null,
  'arbitrary cookie': 'anything',
  'wrong secret': jwt.sign(claims, 'some-other-secret', { expiresIn: '1h' }),
  'expired': jwt.sign(claims, SECRET, { expiresIn: '-1h' }),
  'unsigned': jwt.sign(claims, '', { algorithm: 'none', expiresIn: '1h' }),
};

function findRoutes(dir = API_DIR) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return findRoutes(full);
    if (entry.name !== 'route.ts') return [];
    const source = readFileSync(full, 'utf8');
    const route = '/api/' + path.relative(API_DIR, dir).split(path.sep).join('/');
    const methods = [...source.matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)\b/g)].map((m) => m[1]);
    return [{ route, methods, source }];
  });
}
const routes = findRoutes();
const protectedRoutes = routes.filter((r) => !PUBLIC_ROUTES.includes(r.route));

let server;
let base;

const freePort = () => new Promise((resolve) => {
  const probe = createServer().listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});

const call = (url, { method = 'GET', token } = {}) => fetch(base + url, {
  method,
  redirect: 'manual',
  headers: {
    ...(token ? { cookie: `auth-token=${token}` } : {}),
    ...(method === 'GET' ? {} : { 'content-type': 'application/json' }),
  },
  body: method === 'GET' ? undefined : '{}',
});

before(async () => {
  const build = spawnSync(process.execPath, [NEXT_BIN, 'build'], { cwd: ROOT, env, encoding: 'utf8' });
  assert.equal(build.status, 0, build.stdout + build.stderr);
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [NEXT_BIN, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: ROOT, env, stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    try {
      await call('/login');
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error('server did not start');
}, { timeout: 300_000 });

after(() => server?.kill());

test('finds the API routes', () => {
  assert.ok(protectedRoutes.length >= 17);
  for (const r of protectedRoutes) assert.ok(r.methods.length > 0, r.route);
});

for (const [name, token] of Object.entries(badTokens)) {
  test(`${name}: every protected route answers 401`, async () => {
    const requests = protectedRoutes.flatMap(({ route, methods }) => {
      // The result must not depend on how the path ends.
      const urls = route.includes('[')
        ? [route.replace(/\[\w+\]/, '1'), route.replace(/\[\w+\]/, '1.png')]
        : [route];
      return urls.flatMap((url) => methods.map((method) => ({ url, method })));
    });
    const results = await Promise.all(requests.map(async ({ url, method }) => {
      const res = await call(url, { method, token });
      return { status: res.status, label: `${method} ${url} -> ${res.status}` };
    }));
    assert.deepEqual(results.filter((r) => r.status !== 401).map((r) => r.label), []);
  });

  test(`${name}: pages redirect to login`, async () => {
    const res = await call('/reports', { token });
    assert.equal(res.status, 307);
    assert.equal(new URL(res.headers.get('location'), base).pathname, '/login');
  });

  test(`${name}: verify answers 401`, async () => {
    assert.equal((await call('/api/auth/verify', { token })).status, 401);
  });
}

test('every protected handler checks the session itself', () => {
  for (const { route, methods, source } of protectedRoutes) {
    const checks = source.match(/requireAuth\(request\)/g) ?? [];
    assert.equal(checks.length, methods.length, route);
  }
});

test('a valid session is accepted', async () => {
  for (const url of ['/api/products', '/api/categories', '/api/transactions', '/api/inventory', '/api/dashboard/stats', '/api/auth/verify']) {
    const res = await call(url, { token: valid });
    assert.equal(res.status, 200, url);
    assert.equal((await res.json()).success, true, url);
  }
  assert.equal((await call('/reports', { token: valid })).status, 200);
});

test('login and logout stay reachable without a session', async () => {
  assert.equal((await call('/login')).status, 200);
  assert.equal((await call('/api/auth/login', { method: 'POST' })).status, 400);
  assert.equal((await call('/api/auth/logout', { method: 'POST' })).status, 200);
});

test('route parameters reach the handlers', async () => {
  for (const [good, bad] of [
    ['/api/transactions/1', '/api/transactions/abc'],
    ['/api/reports/2026-01', '/api/reports/abc'],
  ]) {
    assert.equal((await call(bad, { token: valid })).status, 400, bad);
    assert.notEqual((await call(good, { token: valid })).status, 400, good);
  }
});
