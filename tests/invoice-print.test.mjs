// Checks that stored values appear as plain text in the printed invoice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildInvoiceHtml } from '../src/lib/invoice-print.ts';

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
  assert.deepEqual(cells, ['2025-10-01', 'Kopi', 'KOPI-1', '2', '$7.90', '$15.80', '-']);
  assert.ok(html.includes('<p><strong>Customer:</strong> Budi</p>'));
});
