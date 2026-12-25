// Checks the monthly transaction queries. The database driver is replaced, so nothing connects.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const queries = [];
globalThis.fakeSql = async (strings, ...values) => {
  queries.push({ text: strings.join('?'), values });
  return { rows: [] };
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@vercel/postgres') {
      return { url: 'data:text/javascript,export const sql = globalThis.fakeSql;', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
process.env.POSTGRES_URL = 'postgres://test.invalid/test';

const { PostgresDatabaseService } = await import('../src/lib/postgres-database.ts');

for (const limit of [undefined, 10]) {
  test(`monthly transactions ${limit ? 'with' : 'without'} a limit include the product name`, async () => {
    await new PostgresDatabaseService().getTransactions('2025-10', limit);
    const { text, values } = queries.at(-1);
    assert.match(text, /p\.nama AS product_name/i);
    assert.match(text, /LEFT JOIN products p ON t\.sku = p\.sku/i);
    assert.deepEqual(values, limit ? ['2025-10', limit] : ['2025-10']);
  });
}
