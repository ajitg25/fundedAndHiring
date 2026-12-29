import test from 'node:test';
import assert from 'node:assert/strict';
import { after, companyAnswers, faq, homeAnswers, investorAnswers, jobAnswers, moneyAnswers, soft, startupAnswers, startupsAnswers } from '../src/lib/answers.js';
const text = ({ a }) => a.map((x) => (Array.isArray(x) ? x[0] : x)).join('');
const find = (list, word) => list.find(({ q }) => q.includes(word));
const job = (c, m, o) => ({ t: 'Product Manager', c, m, r: 'Product management', ...o });
const acme = { s: 'acme', f: { usd: 14e6, month: '2026-11' } }; const beta = { s: 'beta', f: { usd: null, month: '2026-10' } };
const hits = [job('Beta', 'Pune', beta), job('Acme', 'Bengaluru', { ...acme, x: 'Entry level' }), job('Acme', 'Bengaluru', acme), job('Big Co', 'Other')];
const role = { kind: 'role', name: 'Product management', title: 'Product manager jobs' };

test('titles read naturally inside a question', () => {
  assert.deepEqual(['Product manager jobs', 'AI jobs in Pune', 'Remote AI jobs', 'DevOps and cloud jobs in Pune', 'GenAI and LLM jobs'].map(soft),
    ['product manager jobs', 'AI jobs in Pune', 'remote AI jobs', 'DevOps and cloud jobs in Pune', 'GenAI and LLM jobs']);
});
test('role pages answer who is hiring, where, and whether any are entry level', () => {
  const list = jobAnswers(role, hits, { links: new Map([['Product management|Pune', '/jobs/product-manager-jobs-in-pune']]), companies: new Set() });
  assert.equal(text(find(list, 'funded startups')), 'Acme ($14M, Nov 2026) and Beta (Oct 2026) raised money most recently.');
  assert.deepEqual(find(list, 'funded startups').a[0], ['Acme', '/startups/acme']);
  assert.equal(text(find(list, 'companies')), 'Acme (2 jobs).');
  assert.equal(text(find(list, 'cities')), 'Bengaluru (2) and Pune (1).');
  assert.ok(find(list, 'cities').a.some((x) => Array.isArray(x) && x[1] === '/jobs/product-manager-jobs-in-pune'));
  assert.equal(text(find(list, 'entry level')), 'Yes. 1 of the 4 is marked as an internship or entry level. Many listings do not state a level, so check the others too.');
});
test('questions without a real answer are left out', () => {
  const list = jobAnswers(role, [job('Big Co', 'Other')], { links: new Map(), companies: new Set() });
  assert.deepEqual(list.map(({ q }) => q), ['Are any product manager jobs entry level?']);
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
test('investor pages say which of their startups are hiring, linked', () => {
  const i = { name: '8i', rounds: [{ id: 'a', name: 'A', sector: 'Fintech', usd: 10e6, month: '2026-11' }, { id: 'b', name: 'B', sector: 'Foodtech', usd: null, month: '2026-03' }, { id: 'a', name: 'A', sector: 'Fintech', usd: 1e6, month: '2026-01' }] };
  const list = investorAnswers(i, { hiring: new Map([['a', { id: 'a', name: 'A', jobs: [1, 2] }]]), sectors: new Map([['Fintech', '/sectors/fintech']]) });
  assert.deepEqual(list.map(text), ['A (2 jobs).', 'Fintech (2) and Foodtech (1).', '$10M for A, in Nov 2026. That is the whole round, not only what 8i put in.']);
  assert.deepEqual([list[0].a[0], list[1].a[0]], [['A', '/startups/a'], ['Fintech', '/sectors/fintech']]);
  assert.deepEqual(investorAnswers({ name: 'X', rounds: [{ id: 'z', name: 'Z', sector: null, usd: null, month: '2026-01' }] }, { hiring: new Map(), sectors: new Map() }), []);
});
test('company pages say which roles and cities are open and how to apply', () => {
  const c = { name: 'Big Co', hits: [{ r: 'Data scientist', m: 'Pune', d: { url: 'x' } }, { r: 'Data scientist', m: 'Other' }, { r: 'AI architect', m: 'Pune', x: 'Internship' }] };
  assert.deepEqual(companyAnswers(c, { roles: new Map([['Data scientist', '/jobs/ds']]), cities: new Map() }).map(text),
    ['Data scientist (2) and AI architect (1).', 'Pune (2).', '1 of the 3 has a direct apply link. The others open on LinkedIn.', 'Yes. 1 of the 3 is marked as an internship or entry level. Many listings do not state a level, so check the others too.']);
});
test('every page in a list gets links from the pages before it', () => {
  const list = ['a', 'b', 'c', 'd'];
  assert.deepEqual([after(list, 'a', 2), after(list, 'd', 2), after(['a'], 'a', 2)], [['b', 'c'], ['a', 'b'], []]);
  for (const x of list) assert.equal(list.filter((y) => after(list, y, 2).includes(x)).length, 2);
});
test('the main pages answer common questions from our own counts', () => {
  const home = homeAnswers({ total: 6219, funded: 1298, countries: ['Canada', 'India'], updated: '29 December 2026' });
  assert.equal(text(find(home, 'How many')), '6,219 jobs on 29 December 2026. 1,298 of them are at startups that raised money since 2024.');
  assert.match(text(find(home, 'countries')), /^Canada and India\. Most are in India today/);
  const cheques = [{ id: 'a', name: 'A', usd: 1e6, month: '2026-10', sector: 'Fintech', jobs: [1, 2, 3] }, { id: 'b', name: 'B', usd: null, month: '2026-11', sector: 'Fintech', jobs: [1] }];
  const startups = startupsAnswers(cheques, { sectors: new Map([['Fintech', '/sectors/fintech']]), updated: '29 December 2026' });
  assert.deepEqual(startups.slice(0, 3).map(text), ['B (Nov 2026) and A ($1M, Oct 2026).', 'A (3 jobs) and B (1 job).', 'Fintech (2).']);
  const funds = moneyAnswers({ totals: { rounds: 10, disclosed: 9, usd: 5e9 }, sectors: [{ sector: 'Fintech', usd: 2e9 }], investors: [{ name: 'X Y', count: 3 }] }, new Map());
  assert.deepEqual(funds.map(text), ['$5B across the 9 rounds that shared an amount. 1 more round did not share one.', 'Fintech ($2B).', 'X Y (3 startups).']);
  assert.ok(funds.every(({ q }) => q.includes('India')));
});
test('structured data holds the same words as the page', () => {
  assert.deepEqual(faq([{ q: 'Who?', a: [['Acme', '/startups/acme'], ' and more.'] }]), [{ '@type': 'Question', name: 'Who?', acceptedAnswer: { '@type': 'Answer', text: 'Acme and more.' } }]);
});
