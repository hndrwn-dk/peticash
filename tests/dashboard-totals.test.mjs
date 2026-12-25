// Checks the dashboard totals and that a sale keeps its cost. The database driver is replaced, so nothing connects.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// PostgreSQL returns unquoted column names in lowercase
const row = {
  id: 7, tanggal: '2026-12-25', sku: 'KOPI', qty: 2, modal_satuan_idr: 45000, modal_total_idr: 90000,
  harga_jual_sgd: '7.90', pendapatan_sgd: '15.80', pelanggan: 'Toko', metode_bayar: 'Tunai', catatan: '',
};
const queries = [];
globalThis.fakeDashboardSql = async (strings, ...values) => {
  const text = strings.join('?');
  queries.push({ text, values });
  return { rows: /FROM transactions/.test(text) ? [{ ...row }] : [] };
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@vercel/postgres') {
      return { url: 'data:text/javascript,export const sql = globalThis.fakeDashboardSql;', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
process.env.POSTGRES_URL = 'postgres://test.invalid/test';

const { PostgresDatabaseService } = await import('../src/lib/postgres-database.ts');
const { saleCostIdr, summarizeDashboard } = await import('../src/lib/dashboard-summary.ts');
const db = new PostgresDatabaseService();

// The value written to a column by the last UPDATE
function written(column) {
  const { text, values } = queries.findLast((query) => /UPDATE transactions/.test(query.text));
  const before = text.slice(0, text.search(new RegExp(`${column} = \\?`, 'i')) + column.length + 4);
  return values[before.split('?').length - 2];
}

for (const [name, read] of [
  ['one sale', async () => db.getTransactionById(7)],
  ['a month', async () => (await db.getTransactions('2026-12'))[0]],
  ['the newest sales of a month', async () => (await db.getTransactions('2026-12', 5))[0]],
  ['all sales', async () => (await db.getAllTransactions())[0]],
  ['a customer', async () => (await db.getTransactionsByCustomer('Toko'))[0]],
]) {
  test(`reading ${name} returns the cost`, async () => {
    const sale = await read();
    assert.equal(sale.modal_satuan_IDR, 45000);
    assert.equal(sale.modal_total_IDR, 90000);
  });
}

test('editing the note keeps the cost', async () => {
  assert.equal((await db.updateTransaction(7, { catatan: 'baru' })).success, true);
  assert.equal(written('catatan'), 'baru');
  assert.equal(written('modal_satuan_IDR'), 45000);
  assert.equal(written('modal_total_IDR'), 90000);
});

test('editing the quantity updates the total cost', async () => {
  await db.updateTransaction(7, { qty: 3 });
  assert.equal(written('modal_satuan_IDR'), 45000);
  assert.equal(written('modal_total_IDR'), 135000);
});

const products = [
  { sku: 'KOPI', nama: 'Kopi', default_modal_satuan_idr: 40000 },
  { sku: 'TEH', nama: 'Teh', default_modal_satuan_idr: 20000 },
];
const sale = (tanggal, sku, qty, revenue, cost) => ({
  tanggal, sku, qty, harga_jual_sgd: 1, pendapatan_sgd: String(revenue), modal_total_IDR: cost,
});

test('a sale without a saved cost uses the default cost of the product', () => {
  assert.equal(saleCostIdr(sale('2026-12-01', 'KOPI', 2, 10, 90000), products), 90000);
  assert.equal(saleCostIdr({ ...sale('2026-12-01', 'KOPI', 2, 10), modal_satuan_IDR: 50000 }, products), 100000);
  assert.equal(saleCostIdr(sale('2026-12-01', 'KOPI', 2, 10, null), products), 80000);
  assert.equal(saleCostIdr(sale('2026-12-01', 'LAIN', 2, 10, null), products), 0);
});

test('the totals count every sale, not only the newest five', () => {
  const december = Array.from({ length: 8 }, () => sale('2026-12-20T00:00:00.000Z', 'KOPI', 1, 5, 45000));
  const summary = summarizeDashboard(
    products,
    [...december, sale('2026-12-01', 'TEH', 3, 100, 60000), sale('2026-11-30', 'TEH', 9, 900, 180000)],
    '2026-12',
  );
  assert.equal(summary.total_products, 2);
  assert.equal(summary.total_transactions, 10);
  assert.equal(summary.total_revenue_sgd, 1040);
  assert.equal(summary.total_modal_idr, 600000);
  assert.equal(summary.recent_transactions.length, 5);
  // Best sellers cover the current month only
  assert.deepEqual(summary.top_products, [
    { sku: 'TEH', nama: 'Teh', revenue: 100, qty_sold: 3 },
    { sku: 'KOPI', nama: 'Kopi', revenue: 40, qty_sold: 8 },
  ]);
});

test('pages show readable dates', () => {
  const read = (path) => readFileSync(new URL(`../src/app/${path}`, import.meta.url), 'utf8');
  assert.match(read('page.tsx'), /formatDate\(tx\.tanggal\)/);
  assert.match(read('transactions/page.tsx'), /formatDate\(transaction\.tanggal\)/);
  assert.match(read('transactions/page.tsx'), /formatDate\(showDeleteConfirm\.tanggal\)/);
  assert.match(read('inventory/page.tsx'), /formatDate\(item\.last_counted_date\)/);
});
