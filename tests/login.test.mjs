// Calls the real login route handler in process. No build, server or database is involved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import bcrypt from 'bcryptjs';

registerHooks({
  resolve(specifier, context, nextResolve) {
    const resolved = nextResolve(specifier === 'next/server' ? 'next/server.js' : specifier, context);
    return resolved.url.endsWith('.ts') ? { ...resolved, format: 'module-typescript' } : resolved;
  },
});

const { NextRequest } = await import('next/server.js');
const { POST } = await import('../src/app/api/auth/login/route.ts');

const PASSWORD = 'test-password';
const LOCKOUT = 15 * 60 * 1000;
process.env.JWT_SECRET = 'test-only-jwt-secret-0123456789abcdef';
process.env.AUTH_USERNAME = 'tester';
process.env.AUTH_PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4);

// Each test uses its own client address, so the counters do not mix.
const login = async (ip, fields = {}) => {
  const response = await POST(new NextRequest('http://localhost/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify({ username: 'tester', password: PASSWORD, ...fields }),
  }));
  return response.status;
};
const wrong = (ip) => login(ip, { password: 'not-the-password' });
const count = (statuses, status) => statuses.filter((s) => s === status).length;

test('five wrong passwords lock the client for 15 minutes', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  for (let i = 0; i < 5; i++) assert.equal(await wrong('192.0.2.1'), 401);
  assert.equal(await login('192.0.2.1'), 429);
  t.mock.timers.tick(LOCKOUT - 1);
  assert.equal(await login('192.0.2.1'), 429);
  t.mock.timers.tick(1);
  assert.equal(await login('192.0.2.1'), 200);
});

test('wrong passwords sent at the same time cannot pass the limit', async () => {
  const statuses = await Promise.all(Array.from({ length: 10 }, () => wrong('192.0.2.2')));
  assert.equal(count(statuses, 401), 5);
  assert.equal(count(statuses, 429), 5);
});

test('wrong usernames sent at the same time cannot pass the limit', async () => {
  const statuses = await Promise.all(
    Array.from({ length: 10 }, () => login('192.0.2.3', { username: 'someone-else' })),
  );
  assert.equal(count(statuses, 401), 5);
  assert.equal(count(statuses, 429), 5);
});

test('a correct login clears earlier wrong attempts', async () => {
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 4; i++) assert.equal(await wrong('192.0.2.4'), 401);
    assert.equal(await login('192.0.2.4'), 200);
  }
});

test('wrong attempts more than 15 minutes old no longer count', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  for (let i = 0; i < 4; i++) assert.equal(await wrong('192.0.2.5'), 401);
  t.mock.timers.tick(LOCKOUT);
  for (let i = 0; i < 4; i++) assert.equal(await wrong('192.0.2.5'), 401);
  assert.equal(await login('192.0.2.5'), 200);
});

test('a locked client does not lock out another client', async () => {
  for (let i = 0; i < 5; i++) await wrong('192.0.2.6');
  assert.equal(await wrong('192.0.2.6'), 429);
  assert.equal(await login('192.0.2.7'), 200);
});

test('a request without a username or password is not counted as an attempt', async () => {
  for (let i = 0; i < 6; i++) assert.equal(await login('192.0.2.8', { password: '' }), 400);
  assert.equal(await login('192.0.2.8'), 200);
});

test('login is refused when the session secret is missing or too short', async (t) => {
  const secret = process.env.JWT_SECRET;
  t.after(() => { process.env.JWT_SECRET = secret; });
  for (const weak of ['', 'x'.repeat(31), ' '.repeat(40)]) {
    process.env.JWT_SECRET = weak;
    assert.equal(await login('192.0.2.90'), 500);
  }
  process.env.JWT_SECRET = 'x'.repeat(32);
  assert.equal(await login('192.0.2.90'), 200);
});
