// Checks the English and Indonesian texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { toLang, translate, translateMessage } from '../src/lib/i18n.ts';
import { buildInvoiceHtml, formatDate, formatMonthLabel } from '../src/lib/invoice-print.ts';

test('only the two known languages are accepted', () => {
  assert.equal(toLang('en'), 'en');
  for (const value of ['id', undefined, '', 'fr', '"><script>']) assert.equal(toLang(value), 'id');
});

test('texts are translated and filled in', () => {
  assert.equal(translate('id', 'Transaksi Baru'), 'Transaksi Baru');
  assert.equal(translate('en', 'Transaksi Baru'), 'New transaction');
  assert.equal(translate('en', '{shown} dari {total} produk', { shown: 2, total: 5 }), '2 of 5 products');
  assert.equal(translate('en', 'Modal {amount}', { amount: '$& {amount}' }), 'Cost $& {amount}');
});

test('one Indonesian word can have two English meanings', () => {
  assert.equal(translate('id', 'Produk|satu'), 'Produk');
  assert.equal(translate('en', 'Produk|satu'), 'Product');
  assert.equal(translate('en', 'Produk'), 'Products');
});

test('server messages follow the language, unknown ones stay as they are', () => {
  assert.equal(translateMessage('en', 'SKU sudah ada'), 'This SKU already exists');
  assert.equal(translateMessage('id', 'SKU sudah ada'), 'SKU sudah ada');
  assert.equal(translateMessage('id', 'Transaction not found'), 'Transaksi tidak ditemukan');
  assert.equal(
    translateMessage('en', 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.'),
    'Too many sign-in attempts. Try again in 15 minutes.',
  );
  assert.equal(
    translateMessage('id', 'No transactions found for period 2026-12'),
    'Tidak ada transaksi untuk periode 2026-12',
  );
  assert.equal(translateMessage('en', 'Gagal menyimpan transaksi: timeout'), 'The transaction was not saved: timeout');
  for (const text of ['Something else', 'constructor', 'toString', '-']) assert.equal(translateMessage('en', text), text);
});

test('placeholders are the same in both languages', () => {
  const source = readFileSync(new URL('../src/lib/i18n.ts', import.meta.url), 'utf8').split('} as const;')[0];
  const names = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join();
  const pairs = [...source.matchAll(/^ {2}'(.+?)':\s+'(.+)',$/gm)];
  assert.ok(pairs.length > 200);
  for (const [, id, en] of pairs) assert.equal(names(en), names(id), id);
});

test('dates and chart months follow the language', () => {
  assert.equal(formatDate('2026-05-09', 'id'), '9 Mei 2026');
  assert.equal(formatDate('2026-05-09', 'en'), '9 May 2026');
  assert.equal(formatMonthLabel('Oct 2026', 'id'), 'Okt 2026');
  assert.equal(formatMonthLabel('Oct 2026', 'en'), 'Oct 2026');
});

test('the printed invoice follows the language', () => {
  const data = {
    customer: 'Budi',
    transactions: [{ tanggal: '2026-08-01', sku: 'KOPI', qty: 1, harga_jual_sgd: 5, pendapatan_sgd: 5, metode_bayar: 'Tunai' }],
    totalAmount: 5,
    totalCost: 0,
    generatedAt: '2026-08-01T00:00:00.000Z',
  };
  const id = buildInvoiceHtml('customer', data, 'id');
  assert.ok(id.includes('Invoice Pelanggan') && id.includes('1 Agu 2026') && id.includes('<td>Tunai</td>'));
  const en = buildInvoiceHtml('customer', data, 'en');
  assert.ok(en.includes('Customer Invoice') && en.includes('1 Aug 2026') && en.includes('<td>Cash</td>'));
});

test('a new sale stores the same payment method in both languages', () => {
  const page = readFileSync(new URL('../src/app/transactions/new/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /metode_bayar: 'Tunai'/);
  for (const value of ['Tunai', 'Kartu', 'Transfer', 'E-Wallet']) assert.ok(page.includes(`<option value="${value}">`), value);
  assert.doesNotMatch(page, /metode_bayar: tm?\(/);
});

test('pages take their text from the dictionary', () => {
  const root = new URL('../src/', import.meta.url);
  const pages = readdirSync(root, { recursive: true }).map(String).filter((file) => file.endsWith('.tsx'));
  const words = />\s*(Batal|Simpan|Hapus|Transaksi|Produk|Stok|Tanggal|Laporan|Pelanggan)\b[^<{]*</;
  for (const page of pages) assert.doesNotMatch(readFileSync(new URL(page.replaceAll('\\', '/'), root), 'utf8'), words, page);
});
