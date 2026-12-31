import test from 'node:test';
import assert from 'node:assert/strict';
import { search, searchWide } from '../src/lib/jobs.js';
const jobs = (...titles) => titles.map((t, i) => ({ t, c: `C${i}`, r: 'Other', m: 'Pune', p: '2026-12-20', a: 10 }));
const find = (q, ...titles) => search(jobs(...titles), { q }).map((j) => j.t).sort();

test('typing a job title keeps only the jobs with every word in the title', () => {
  assert.deepEqual(find('product manager', 'Senior Product Manager', 'Product Designer', 'Sales Manager'), ['Senior Product Manager']);
  assert.deepEqual(find('  DESIGNER ', 'Senior Product Manager', 'Product Designer'), ['Product Designer']);
  assert.deepEqual(find('chef', 'Product Designer'), []);
});
test('half a word already finds jobs, but letters inside a word do not', () => {
  assert.deepEqual(find('desig', 'Product Designer', 'Accountant'), ['Product Designer']);
  assert.deepEqual(find('hr', 'HR Executive', 'Threat Analyst'), ['HR Executive']);
});
test('different spellings of the same job find each other', () => {
  for (const q of ['frontend developer', 'front end developer', 'front-end engineer']) assert.equal(find(q, 'Frontend Developer', 'Front End Engineer', 'Front-end Developer', 'Backend Developer').length, 3, q);
  for (const q of ['sde', 'software engineer', 'software developer']) assert.equal(find(q, 'SDE 2', 'Software Engineer', 'Software Developer', 'Sales Lead').length, 3, q);
  assert.deepEqual(find('fullstack', 'Full Stack Developer', 'MERN Developer'), ['Full Stack Developer']);
  assert.deepEqual(find('machine learning', 'ML Engineer', 'Data Analyst'), ['ML Engineer']);
  assert.deepEqual(find('pm', 'Product Manager', 'Software Development Lead'), ['Product Manager']);
});
test('plurals, punctuation and the word jobs do not get in the way', () => {
  assert.deepEqual(find('designers', 'Product Designer'), ['Product Designer']);
  assert.deepEqual(find('designer jobs', 'Product Designer', 'Accountant'), ['Product Designer']);
  assert.deepEqual(find('ui/ux', 'UI UX Designer', 'Accountant'), ['UI UX Designer']);
  assert.deepEqual(find("founder's office", 'Founders Office Associate', 'Office Boy'), ['Founders Office Associate']);
  assert.deepEqual(find('c++', 'C++ Developer', 'Customer Executive'), ['C++ Developer']);
});
test('titles with the exact words come before looser matches, even from funded startups', () => {
  const funded = { usd: 1e6, month: '2026-11' };
  const list = jobs('International Sales Lead', 'Design Intern', 'Product Marketing Manager', 'Product Manager').map((j) => (/Sales|Marketing/.test(j.t) ? { ...j, f: funded } : j));
  assert.deepEqual(search(list, { q: 'intern' }).map((j) => j.t), ['Design Intern', 'International Sales Lead']);
  assert.deepEqual(search(list, { q: 'product manager' }).map((j) => j.t), ['Product Manager', 'Product Marketing Manager']);
});
test('the search works together with the other filters, and an empty one changes nothing', () => {
  const list = [...jobs('Product Manager', 'Product Manager'), { t: 'Product Manager', c: 'D', m: 'Mumbai', p: '2026-12-20', a: 900 }];
  assert.deepEqual(search(list, { q: 'product manager', city: 'Mumbai' }).map((j) => j.c), ['D']);
  assert.equal(search(list, { q: 'product manager', few: '1' }).length, 2);
  for (const q of ['', '   ', undefined, 'jobs']) assert.deepEqual(search(list, { q }), search(list, {}));
});
test('funded startups only, every company, and a search no funded startup matches', () => {
  const f = { usd: 1e6, month: '2026-11' };
  const list = [{ t: 'Cook', c: 'A', m: 'Pune', p: '2026-12-20', f }, { t: 'Cook', c: 'B', m: 'Pune', p: '2026-12-20' }, { t: 'Cook', c: 'C', n: 'US', p: '2026-12-20' }];
  const got = (q) => { const { hits, wider } = searchWide(list, q); return [hits.map((j) => j.c).sort().join(''), wider]; };
  assert.deepEqual(got({ funded: '1' }), ['A', null]);
  assert.deepEqual(got({ funded: 'all' }), ['ABC', null]);
  assert.deepEqual(got({}), ['ABC', null]);
  assert.deepEqual(got({ funded: '1', city: 'United States' }), ['C', 'none']);
  assert.deepEqual(got({ funded: '1', city: 'Canada' }), ['', null]);
});
const at = (c, t = 'Cook', more = {}) => ({ t, c, r: 'Other', m: 'Pune', p: '2026-12-20', a: 10, ...more });
const who = (q, list) => search(list, { q }).map((j) => j.c);
test('a company is found by its name, however it is typed', () => {
  const list = [at('Supply6'), at('JPMorganChase'), at('LambdaTest is now TestMu AI'), at('Avanse Financial Services Ltd.'), at('AT&T'), at('snooplay.in')];
  for (const [q, c] of [['Supply6', 0], ['supply 6', 0], ['supply6 jobs', 0], ['jobs at Supply6', 0], ['JP Morgan', 1], ['testmu', 2], ['avanse', 3], ['at&t', 4], ['snooplay', 5]]) assert.deepEqual(who(q, list), [list[c].c], q);
  assert.deepEqual(who('zomato', list), []);
});
test('a company and a title can be typed together', () => {
  const list = [at('Supply6', 'R&D Intern'), at('Supply6', 'Accountant'), at('Acme', 'Marketing Intern')];
  for (const q of ['supply6 intern', 'intern at supply6']) assert.deepEqual(search(list, { q }).map((j) => j.t), ['R&D Intern'], q);
});
test('company names do not crowd out a title search', () => {
  const list = [at('Acme', 'Sales Lead'), at('Salesforce', 'Accountant'), at('Get Rank Digital Marketing', 'Video Editor')];
  assert.deepEqual(who('sales', list), ['Acme']); assert.deepEqual(who('salesforce', list), ['Salesforce']); assert.deepEqual(who('marketing', list.slice(0, 2)), []);
});
test('the exact name of a company without known funding is not hidden by the funded filter', () => {
  const f = { usd: 1e6, month: '2026-11' }; const list = [at('Acme', 'Google Ads Lead', { f }), at('Google', 'Engineer'), at('Citify', 'Cook', { f }), at('Citi')];
  const wide = (q) => { const { hits, wider } = searchWide(list, { q, funded: '1' }); return [hits.map((j) => j.c).sort().join(','), wider]; };
  assert.deepEqual(who('google', list), ['Google', 'Acme']);
  assert.deepEqual([wide('google'), wide('citi'), wide('citify'), wide('ads')], [['Acme,Google', 'name'], ['Citi', 'name'], ['Citify', null], ['Acme', null]]);
});
