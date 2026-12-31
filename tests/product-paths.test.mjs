// Checks that products with any characters in the SKU can be opened, edited and deleted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { productApiPath, productEditPath, skuFromParam } from '../src/lib/product-paths.ts';

const skus = ['KOPI-1', 'A B', 'A/B', 'A#B', 'A?B', 'A%B', 'A%2FB', 'A&B', 'A+B', 'KOPI É'];

for (const sku of skus) {
  test(`addresses for "${sku}" lead back to the same SKU`, () => {
    const api = new URL(productApiPath(sku), 'http://localhost');
    const edit = new URL(productEditPath(sku), 'http://localhost');
    assert.equal(api.search + api.hash + edit.search + edit.hash, '');

    const apiParts = api.pathname.split('/');
    assert.equal(apiParts.length, 4);
    assert.deepEqual(apiParts.slice(0, 3), ['', 'api', 'products']);
    assert.equal(skuFromParam(apiParts[3]), sku);

    const editParts = edit.pathname.split('/');
    assert.equal(editParts.length, 4);
    assert.equal(editParts[1], 'products');
    assert.equal(skuFromParam(editParts[2]), sku);
    assert.equal(editParts[3], 'edit');
  });
}

test('a malformed address segment is kept as it is', () => {
  assert.equal(skuFromParam('A%B'), 'A%B');
});

test('the pages build every product address with the helpers', () => {
  const read = (path) => readFileSync(new URL(`../src/app/${path}`, import.meta.url), 'utf8');
  const edit = read('products/[sku]/edit/page.tsx');
  const list = read('products/page.tsx');
  const inventory = read('inventory/page.tsx');
  assert.match(edit, /skuFromParam\(params\.sku/);
  assert.match(edit, /fetch\(productApiPath\(product\.sku\), \{\s*method: 'DELETE'/);
  assert.match(list, /href=\{productEditPath\(product\.sku\)\}/);
  assert.match(inventory, /href=\{productEditPath\(selectedProduct\.sku\)\}/);
  for (const page of [edit, list, inventory]) assert.doesNotMatch(page, /products\/\$\{/);
});
