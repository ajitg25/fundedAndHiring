import test from 'node:test';
import assert from 'node:assert/strict';
import { jobAnswers, soft, startupAnswers } from '../src/lib/answers.js';
const text = ({ a }) => a.map((x) => (Array.isArray(x) ? x[0] : x)).join('');
const find = (list, word) => list.find(({ q }) => q.includes(word));
const job = (c, m, o) => ({ t: 'Product Manager', c, m, r: 'Product management', ...o });
const acme = { s: 'acme', f: { usd: 14e6, month: '2026-11' } }; const beta = { s: 'beta', f: { usd: null, month: '2026-10' } };
const hits = [job('Beta', 'Pune', beta), job('Acme', 'Bengaluru', { ...acme, x: 'Entry level' }), job('Acme', 'Bengaluru', acme), job('Big Co', 'Other')];
const role = { kind: 'role', name: 'Product management', title: 'Product manager jobs in India' };

test('titles read naturally inside a question', () => {
  assert.deepEqual(['Product manager jobs in India', 'AI jobs in Pune', 'Remote AI jobs in India', 'DevOps and cloud jobs in Pune', 'GenAI and LLM jobs in India'].map(soft),
    ['product manager jobs in India', 'AI jobs in Pune', 'remote AI jobs in India', 'DevOps and cloud jobs in Pune', 'GenAI and LLM jobs in India']);
});
test('role pages answer who is hiring, where, and whether freshers can apply', () => {
  const list = jobAnswers(role, hits, { links: new Map([['Product management|Pune', '/jobs/product-manager-jobs-in-pune']]), companies: new Set() });
  assert.equal(text(find(list, 'funded startups')), 'Acme ($14M, Nov 2026) and Beta (Oct 2026) raised money most recently.');
  assert.deepEqual(find(list, 'funded startups').a[0], ['Acme', '/startups/acme']);
  assert.equal(text(find(list, 'companies')), 'Acme (2 jobs).');
  assert.equal(text(find(list, 'cities')), 'Bengaluru (2) and Pune (1).');
  assert.ok(find(list, 'cities').a.some((x) => Array.isArray(x) && x[1] === '/jobs/product-manager-jobs-in-pune'));
  assert.equal(text(find(list, 'freshers')), 'Yes. 1 of the 4 is marked as an internship or entry level. Many listings do not state a level, so check the others too.');
});
test('questions without a real answer are left out', () => {
  const list = jobAnswers(role, [job('Big Co', 'Other')], { links: new Map(), companies: new Set() });
  assert.deepEqual(list.map(({ q }) => q), ['Are there product manager jobs in India for freshers?']);
  assert.match(text(list[0]), /^None are marked/);
});
test('startup pages say what was raised, who invested and whether it is hiring', () => {
  const giva = { name: 'GIVA', usd: 103e6, month: '2026-11', stage: 'Series C', facts: { total: 262e6, rounds: 10, first: '2022-01', backers: ['A', 'B', 'C'] }, jobs: [{ city: 'Pune' }, { city: 'Pune' }, { city: null }] };
  const [raised, backers, hiring] = startupAnswers(giva).map(text);
  assert.equal(raised, '$262M in disclosed funding across 10 rounds since Jan 2022. The latest was $103M (Series C) in Nov 2026.');
  assert.equal(backers, 'A, B and C.');
  assert.equal(hiring, 'Yes. We found 3 open jobs. Cities include Pune.');
  assert.equal(text(startupAnswers({ ...giva, jobs: [{ city: 'Pune' }] })[2]), 'Yes. We found 1 open job, in Pune.');
});
test('startup answers never invent an amount, an investor or a job', () => {
  const quiet = { name: 'Quiet', usd: null, month: '2026-10', stage: null, facts: { total: null, rounds: 1, first: '2026-10', backers: [] }, jobs: [] };
  assert.deepEqual(startupAnswers(quiet).map(text), ['The amount was not shared. Its latest known round was in Oct 2026.', 'We have not found any open jobs right now.']);
});
