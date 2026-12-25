// Checks the years offered for the monthly financial report.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentPeriod, reportYears } from '../src/lib/report-years.ts';

test('lists every year from 2024 to the current one', () => {
  assert.deepEqual(reportYears(new Date(2026, 11, 31)), ['2024', '2025', '2026']);
});

test('adds the new year on 1 January', () => {
  assert.deepEqual(reportYears(new Date(2027, 0, 1)), ['2024', '2025', '2026', '2027']);
});

test('the invoice page uses the generated list', () => {
  const page = readFileSync(new URL('../src/app/invoice/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /reportYears\(\)\.map/);
  assert.doesNotMatch(page, /<option value="20\d\d">/);
});

test('the report starts on the current month', () => {
  assert.equal(currentPeriod(new Date(2026, 11, 25)), '2026-12');
  assert.equal(currentPeriod(new Date(2027, 0, 1)), '2027-01');
  const page = readFileSync(new URL('../src/app/invoice/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /2025-10/);
});
