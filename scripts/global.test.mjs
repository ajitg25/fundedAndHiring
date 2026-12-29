import test from 'node:test';
import assert from 'node:assert/strict';
import { tidy } from './global.mjs';
import { abroad, search } from '../src/lib/jobs.js';
const job = (o) => ({ jobTitle: 'AI Engineer', companyName: 'Acme', jobUrl: 'https://www.indeed.com/viewjob?jk=1', applyUrl: 'https://acme.example/apply', posted: '2026-12-20', ...o });
test('global jobs keep AI titles with safe links, once per company', () => {
  const jobs = tidy({ US: [job(), job(), job({ jobTitle: 'Chef' }), job({ companyName: 'B', jobUrl: 'javascript:alert(1)' })], UK: [job({ companyName: 'C', applyUrl: 'https://uk.indeed.com/apply', posted: '2026-12-22' })] });
  assert.deepEqual(jobs.map((j) => [j.c, j.n, j.a]), [['C', 'UK', null], ['Acme', 'US', 'https://acme.example/apply']]);
});
test('jobs from every country share one list and can be filtered by location', () => {
  const list = [{ t: 'ML Engineer', c: 'A', m: 'Pune', p: '2026-12-20' }, abroad({ t: 'Data Scientist', c: 'B', n: 'DE', u: 'https://x.example', p: '2026-12-20' })];
  assert.deepEqual(search(list, {}).map((j) => j.c), ['A', 'B']);
  assert.deepEqual(search(list, { city: 'Germany', role: 'Data scientist', remote: '1' }).map((j) => j.c), ['B']);
  assert.deepEqual(search(list, { city: 'India' }).map((j) => j.c), ['A']);
});
