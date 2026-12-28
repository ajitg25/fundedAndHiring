import test from 'node:test';
import assert from 'node:assert/strict';
import { update } from './pages.mjs';
import { stays } from '../src/lib/data.js';
const day1 = '2026-12-28'; const day2 = '2026-12-29';
const page = (path, data, index = true) => ({ path, data, index });

test('a page only gets a new date when its content changes', () => {
  const first = update({}, [page('/about', 'hello'), page('/jobs', ['a', 'b'])], day1);
  assert.deepEqual([first['/about'].first, first['/about'].last], [day1, day1]);
  const next = update(first, [page('/about', 'hello'), page('/jobs', ['a', 'c'])], day2);
  assert.deepEqual([next['/about'].last, next['/jobs'].first, next['/jobs'].last], [day1, day1, day2]);
});
test('a page hidden from search is only recorded if it was listed before', () => {
  assert.deepEqual(update({}, [page('/jobs/small', [], false)], day1), {});
  const known = update({}, [page('/jobs/small', ['a'])], day1);
  assert.equal(update(known, [page('/jobs/small', [], false)], day2)['/jobs/small'].first, day1);
});
test('a page that is no longer built leaves the record', () => {
  assert.deepEqual(update(update({}, [page('/x', 1)], day1), [], day2), {});
});
test('a published page needs fewer jobs to stay than a new one needs to start', () => {
  assert.deepEqual([stays(false, 4, 5, 1), stays(true, 4, 5, 1), stays(true, 0, 5, 1), stays(false, 5, 5, 1)], [false, true, false, true]);
});
