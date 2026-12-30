import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blocked, budget, total } from './budget.mjs';
import { alert } from './credits.mjs';
const file = (days = {}) => { const f = join(mkdtempSync(join(tmpdir(), 'budget-')), 'spend.json'); writeFileSync(f, JSON.stringify(days)); return f; };
const today = '2026-12-28'; const paid = (usd) => async () => ({ usd, rows: [1] });

test('the real charge replaces the highest price', async () => {
  const f = file(); const b = budget(f, { limit: 1, today });
  assert.deepEqual((await b.pay('tech', 0.5, paid(0.1))).rows, [1]);
  assert.deepEqual(JSON.parse(readFileSync(f, 'utf8')), { [today]: { tech: 0.1 } });
  assert.equal(b.ran('tech'), true); assert.equal(b.ran('startups'), false);
});
test('nothing is bought past the credits, which every month and every source share', async () => {
  const b = budget(file({ '2026-11-30': { tech: 0.3 }, '2026-12-01': { tech: 0.1 } }), { limit: 1, today, others: 0.2 });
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
test('sources bought once a day run every day until the credits are used up', () => {
  const o = { max: 0.442, limit: 20, others: 5 };
  assert.equal(blocked('2026-12-26', {}, o), null); assert.equal(blocked('2027-06-01', { '2027-05-31': 1 }, o), null);
  assert.match(blocked('2026-12-26', { '2026-12-26': 0.1 }, o), /already/);
  assert.match(blocked('2027-01-26', { '2026-12-01': 14.6 }, o), /\$19\.60 of the \$20/); assert.equal(blocked('2027-01-26', { '2026-12-01': 14.5 }, o), null);
  assert.match(blocked('2026-12-26', {}, { ...o, limit: NaN }), /number/);
});
test('the owner is told once 75% of the credits are used', () => {
  const at = (usd) => [{ '2027-01-09': usd, '2027-01-10': 0.5 }, { '2027-01-10': { startups: 0.3, tech: 0.1 } }, {}];
  assert.equal(total(at(14)), 14.9); assert.equal(alert(at(14), 20), null);
  const say = alert(at(14.1), 20); assert.equal(say.title, 'Data credits: 75% of $20 used');
  assert.match(say.body, /\$15\.00 of the \$20 credits\. The last day cost \$0\.90, so the rest lasts about 5 more days/);
});
