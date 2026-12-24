import test from 'node:test';
import assert from 'node:assert/strict';
import { problem } from './refresh.mjs';
const rows = (n, r = { id: 1, name: 'a' }) => Array.from({ length: n }, () => r);
test('a normal download is accepted', () => {
  assert.equal(problem('jobs', rows(100), ['id', 'name'], 120), null);
  assert.equal(problem('jobs', rows(100), ['id', 'name'], undefined), null);
});
test('empty, shrunken or broken downloads never replace good data', () => {
  assert.match(problem('jobs', [], ['id'], 100), /no rows/);
  assert.match(problem('jobs', { error: 1 }, ['id'], 100), /no rows/);
  assert.match(problem('jobs', rows(50), ['id'], 100), /only 50 rows/);
  assert.match(problem('jobs', rows(100, { id: 1 }), ['id', 'name'], 100), /required fields/);
});
