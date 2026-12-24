import test from 'node:test';
import assert from 'node:assert/strict';
import { dropRepeats } from './rounds.mjs';
const round = (companyId, amountUsd, investors, date = '2026-11') => ({ companyId, company: companyId, amountUsd, investors, leadInvestors: [], date });
test('a checked pair is kept once, with the fuller record', () => {
  const { kept, dropped } = dropRepeats([round('indiejewel-fashions', 100e6, ['Multiples Alternate']), round('giva', 103e6, ['Multiples Alternate Asset Management', 'Epiq'])]);
  assert.deepEqual(kept.map((r) => r.company), ['giva']); assert.deepEqual(dropped, [['indiejewel-fashions', 'giva']]);
});
test('different months, investors, amounts or small rounds are left alone', () => {
  for (const other of [round('b', 100e6, ['Accel'], '2026-10'), round('b', 100e6, ['Blume']), round('b', 80e6, ['Accel'])])
    assert.equal(dropRepeats([round('a', 100e6, ['Accel']), other]).kept.length, 2);
  assert.equal(dropRepeats([round('a', 1e6, ['Accel']), round('b', 1e6, ['Accel'])]).kept.length, 2);
});
test('an unchecked lookalike stays in and is listed for review', () => {
  const { kept, review } = dropRepeats([round('a', 100e6, ['Accel']), round('b', 101e6, ['Accel'])]);
  assert.equal(kept.length, 2); assert.equal(review.length, 1);
});
