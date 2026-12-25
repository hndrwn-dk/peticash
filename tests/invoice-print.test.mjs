// Checks that stored values appear as plain text in the printed invoice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildInvoiceHtml, formatDate, formatSgd } from '../src/lib/invoice-print.ts';

const text = (name) => `${name} <b>"A" & 'B'</b>`;
const escaped = (name) => `${name} &lt;b&gt;&quot;A&quot; &amp; &#39;B&#39;&lt;/b&gt;`;

const invoice = (transaction = {}, data = {}) => ({
  customer: 'Budi',
  period: '2025-10',
  transactions: [{
    tanggal: '2025-10-01',
    product_name: 'Kopi',
    sku: 'KOPI-1',
    qty: 2,
    harga_jual_sgd: '7.90',
    pendapatan_sgd: '15.80',
    metode_bayar: 'Tunai',
    ...transaction,
  }],
  totalAmount: 15.8,
  totalRevenue: 15.8,
  totalTransactions: 1,
  generatedAt: '2025-10-01T00:00:00.000Z',
  ...data,
});

const cases = [
  ['customer', 'customer', (v) => invoice({}, { customer: v })],
  ['financial', 'period', (v) => invoice({}, { period: v })],
  ['financial', 'totalTransactions', (v) => invoice({}, { totalTransactions: v })],
  ...['customer', 'financial'].flatMap((type) =>
    ['tanggal', 'product_name', 'sku', 'qty'].map((field) => [type, field, (v) => invoice({ [field]: v })])),
  ['customer', 'metode_bayar', (v) => invoice({ metode_bayar: v })],
];

for (const [type, field, build] of cases) {
  test(`${type} print shows ${field} as plain text`, () => {
    const html = buildInvoiceHtml(type, build(text(field)));
    assert.ok(html.includes(escaped(field)), 'escaped value is missing');
    assert.ok(!html.includes('<b>'), 'value was inserted as markup');
  });
}

test('a product without a name falls back to its escaped SKU', () => {
  const html = buildInvoiceHtml('customer', invoice({ product_name: '', sku: text('sku') }));
  assert.equal(html.split(escaped('sku')).length - 1, 2);
  assert.ok(!html.includes('<b>'));
});

test('ordinary values keep their printed cells', () => {
  const html = buildInvoiceHtml('customer', invoice({ metode_bayar: '' }));
  const cells = [...html.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((m) => m[1]);
  assert.deepEqual(cells, ['1 Oct 2025', 'Kopi', 'KOPI-1', '2', '$7.90', '$15.80', '-']);
  assert.ok(html.includes('<p><strong>Customer:</strong> Budi</p>'));
});

test('dates print as day, month and year', () => {
  assert.equal(formatDate('2025-10-27T00:00:00.000Z'), '27 Oct 2025');
  assert.equal(formatDate('2027-01-01'), '1 Jan 2027');
  assert.equal(formatDate('unknown'), 'unknown');
});

test('amounts have a thousands separator and two decimals', () => {
  assert.equal(formatSgd('1100.00'), '$1,100.00');
  assert.equal(formatSgd(5.5), '$5.50');
  assert.equal(formatSgd(undefined), '$0.00');
});

test('the financial report formats dates and amounts in every row', () => {
  const html = buildInvoiceHtml('financial', invoice(
    { tanggal: '2025-10-17T00:00:00.000Z', qty: 200, harga_jual_sgd: '5.50', pendapatan_sgd: '1100.00' },
    { totalRevenue: 1403 },
  ));
  const cells = [...html.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((m) => m[1]);
  assert.deepEqual(cells, ['17 Oct 2025', 'Kopi', 'KOPI-1', '200', '$5.50', '$1,100.00']);
  assert.ok(html.includes('<p>$1,403.00</p>'));
});
