// Runs the settings form's request against the real change-password route handler, in process.
// No build, server or database is involved.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      specifier = new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href;
    } else if (specifier === 'next/server') {
      specifier = 'next/server.js';
    }
    const resolved = nextResolve(specifier, context);
    return resolved.url.endsWith('.ts') ? { ...resolved, format: 'module-typescript' } : resolved;
  },
});

const { NextRequest } = await import('next/server.js');
const { POST } = await import('../src/app/api/auth/reset-password/route.ts');
const { requestPasswordHash } = await import('../src/lib/change-password.ts');

const SECRET = 'test-only-jwt-secret';
const OLD = 'old-test-password';
const NEW = 'new-test-password';
process.env.JWT_SECRET = SECRET;
process.env.AUTH_USERNAME = 'tester';
process.env.AUTH_PASSWORD_HASH = bcrypt.hashSync(OLD, 4);
const token = jwt.sign({ username: 'tester', jti: 'test' }, SECRET, { expiresIn: '1h' });

let responseText;

// Stands in for the browser: adds the session cookie and hands the request to the route.
beforeEach(() => {
  responseText = undefined;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, '/api/auth/reset-password');
    const response = await POST(new NextRequest(`http://localhost${url}`, {
      ...init,
      headers: { ...init.headers, cookie: `auth-token=${token}` },
    }));
    responseText = await response.clone().text();
    return response;
  };
});

const submit = (fields = {}) => requestPasswordHash({
  currentPassword: OLD, newPassword: NEW, confirmPassword: NEW, ...fields,
});

test('the form gets a hash that matches the new password', async () => {
  const hash = await submit();
  assert.equal(await bcrypt.compare(NEW, hash), true);
});

test('the response does not contain the new password', async () => {
  await submit();
  assert.equal(responseText.includes(NEW), false);
});

test('the response does not claim the password was already changed', async () => {
  await submit();
  assert.doesNotMatch(JSON.parse(responseText).message, /berhasil diubah/i);
});

test('the form reports a wrong current password', async () => {
  await assert.rejects(submit({ currentPassword: 'not-the-password' }), { message: 'Password saat ini salah' });
});

test('the form reports a confirmation that does not match', async () => {
  await assert.rejects(submit({ confirmPassword: 'something-else' }), { message: 'Konfirmasi password tidak sesuai' });
});

test('the form reports a failed connection', async () => {
  globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
  await assert.rejects(submit(), { message: 'Gagal membuat hash password' });
});
