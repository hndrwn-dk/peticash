// Checks creating, editing and importing products through the API routes. The database driver is replaced, so nothing connects.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import jwt from 'jsonwebtoken';

const COLUMNS = ['sku', 'nama', 'default_modal_satuan_idr', 'default_harga_jual_sgd', 'kategori', 'barcode'];
const stored = new Map();

// Applies the product queries to an in-memory table with a unique SKU
globalThis.fakeProductSql = async (strings, ...values) => {
  const text = strings.join('?');
  if (/INSERT INTO products/.test(text) && values.length === COLUMNS.length) {
    const row = Object.fromEntries(COLUMNS.map((column, i) => [column, values[i]]));
    if (stored.has(row.sku) && !/ON CONFLICT \(sku\) DO UPDATE/.test(text)) {
      throw Object.assign(new Error('duplicate key value'), { code: '23505' });
    }
    stored.set(row.sku, row);
    return { rows: [], rowCount: 1 };
  }
  if (/UPDATE products/.test(text)) {
    const sku = values.at(-1);
    if (!stored.has(sku)) return { rows: [], rowCount: 0 };
    const columns = [...text.matchAll(/(\w+) = \?/g)].map((match) => match[1]);
    stored.set(sku, { ...stored.get(sku), ...Object.fromEntries(columns.map((column, i) => [column, values[i]])) });
    return { rows: [], rowCount: 1 };
  }
  throw new Error(`unexpected query: ${text}`);
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@vercel/postgres') {
      return { url: 'data:text/javascript,export const sql = globalThis.fakeProductSql;', shortCircuit: true };
    }
    if (specifier === 'next/server') return nextResolve('next/server.js', context);
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    if (specifier === './postgres-database') return nextResolve('./postgres-database.ts', context);
    return nextResolve(specifier, context);
  },
});
process.env.POSTGRES_URL = 'postgres://test.invalid/test';
process.env.JWT_SECRET = 'test-only-jwt-secret-0123456789abcdef';

const { NextRequest } = await import('next/server.js');
const { POST } = await import('../src/app/api/products/route.ts');
const { PUT } = await import('../src/app/api/products/[sku]/route.ts');
const { POST: IMPORT } = await import('../src/app/api/products/bulk-import/route.ts');

const token = jwt.sign({ username: 'tester', jti: 'test' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const send = async (handler, body, sku) => {
  const request = new NextRequest('http://localhost/api/products', {
    method: 'POST', headers: { cookie: `auth-token=${token}` }, body: JSON.stringify(body),
  });
  const response = await handler(request, { params: Promise.resolve({ sku }) });
  return { status: response.status, body: await response.json() };
};

const kopi = {
  sku: 'KOPI', nama: 'Kopi', default_modal_satuan_idr: 45000, default_harga_jual_sgd: 7.9, kategori: 'Minuman', barcode: '111',
};
const other = {
  sku: 'KOPI', nama: 'Lain', default_modal_satuan_idr: 1, default_harga_jual_sgd: 2, kategori: 'Lain', barcode: '222',
};
beforeEach(() => {
  stored.clear();
  stored.set('KOPI', { ...kopi });
});

test('creating a product with a new SKU saves it', async () => {
  const { status, body } = await send(POST, { ...other, sku: 'TEH' });
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.deepEqual(stored.get('TEH'), { ...other, sku: 'TEH' });
});

test('creating a product with an existing SKU fails and keeps the stored product', async () => {
  const { status, body } = await send(POST, other);
  assert.equal(status, 400);
  assert.deepEqual(body, { success: false, error: 'SKU sudah ada' });
  assert.deepEqual([...stored.values()], [kopi]);
});

test('editing a product updates it', async () => {
  const { status, body } = await send(PUT, other, 'KOPI');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.deepEqual([...stored.values()], [other]);
});

test('editing an unknown product does not create it', async () => {
  const { status, body } = await send(PUT, other, 'TEH');
  assert.equal(status, 400);
  assert.deepEqual(body, { success: false, error: 'Produk tidak ditemukan' });
  assert.deepEqual([...stored.values()], [kopi]);
});

test('editing a product needs a name', async () => {
  const { status, body } = await send(PUT, { ...other, nama: '' }, 'KOPI');
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.deepEqual([...stored.values()], [kopi]);
});

test('importing a CSV still replaces products with the same SKU', async () => {
  const csvText = 'sku,nama,modal,harga,kategori,barcode\nKOPI,Lain,1,2,Lain,222\nTEH,Teh,3,4,Minuman,333';
  const { body } = await send(IMPORT, { csvText });
  assert.equal(body.data.imported, 2);
  assert.deepEqual(stored.get('KOPI'), other);
  assert.equal(stored.get('TEH').nama, 'Teh');
});

test('the forms use the matching route and show the error from the server', () => {
  const read = (path) => readFileSync(new URL(`../src/app/products/${path}`, import.meta.url), 'utf8');
  const create = read('new/page.tsx');
  const edit = read('[sku]/edit/page.tsx');
  assert.match(create, /fetch\('\/api\/products', \{\s*method: 'POST'/);
  assert.match(edit, /fetch\(`\/api\/products\/\$\{encodeURIComponent\(product\.sku\)\}`, \{\s*method: 'PUT'/);
  for (const page of [create, edit]) assert.match(page, /result\.error/);
});
