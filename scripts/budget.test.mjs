import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { budget } from './budget.mjs';
const file = (days = {}) => { const f = join(mkdtempSync(join(tmpdir(), 'budget-')), 'spend.json'); writeFileSync(f, JSON.stringify(days)); return f; };
const today = '2026-12-28'; const paid = (usd) => async () => ({ usd, rows: [1] });

test('the real charge replaces the highest price', async () => {
  const f = file(); const b = budget(f, { limit: 1, today });
  assert.deepEqual((await b.pay('tech', 0.5, paid(0.1))).rows, [1]);
  assert.deepEqual(JSON.parse(readFileSync(f, 'utf8')), { [today]: { tech: 0.1 } });
  assert.equal(b.ran('tech'), true); assert.equal(b.ran('startups'), false);
});
test('nothing is bought past the monthly limit, and last month does not count', async () => {
  const b = budget(file({ '2026-11-30': { tech: 9 }, '2026-12-01': { tech: 0.6 } }), { limit: 1, today });
  let called = false;
  assert.equal(await b.pay('tech', 0.5, async () => { called = true; return { usd: 0, rows: [] }; }), null);
  assert.equal(called, false); assert.equal(b.spent(), 0.6);
});
test('a failed search keeps its highest price on record', async () => {
  const f = file(); const b = budget(f, { limit: 1, today });
  await assert.rejects(b.pay('tech', 0.3, async () => { throw new Error('down'); }), /down/);
  assert.equal(JSON.parse(readFileSync(f, 'utf8'))[today].tech, 0.3);
});
test('searches at the same time cannot pass the limit together', async () => {
  const b = budget(file(), { limit: 1, today });
  const got = await Promise.all([1, 2, 3].map(() => b.pay('tech', 0.4, () => new Promise((r) => setTimeout(() => r({ usd: 0.4, rows: [] }), 5)))));
  assert.equal(got.filter(Boolean).length, 2);
});
test('a limit that is not a number buys nothing', async () => {
  assert.equal(await budget(file(), { limit: NaN, today }).pay('tech', 0.01, paid(0)), null);
});
