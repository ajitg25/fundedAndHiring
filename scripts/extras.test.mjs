import test from 'node:test';
import assert from 'node:assert/strict';
import { cost, directories, dropEmails, ycCompanies } from './extras.mjs';
import { blocked, merge } from './buzz.mjs';
const founder = { email: 'a@b.co', companyUrl: 'https://yc/x', currentCompany: 'X', companyBatchName: 'Fall 2026', companyWebsite: 'https://x.ai', companyCountry: 'IN' };
test('founder emails never survive', () => {
  assert.ok(!JSON.stringify(dropEmails([founder])).includes('a@b.co'));
  assert.ok(!JSON.stringify(ycCompanies([founder], [])).includes('a@b.co'));
});
test('founders of one company become one row, with matching jobs only', () => {
  const [x, ...rest] = ycCompanies([founder, founder], [{ jobTitle: 'ML', domain_key: 'x.ai' }, { jobTitle: 'No', domain_key: 'y.ai' }, { jobTitle: 'None' }]);
  assert.equal(rest.length, 0); assert.deepEqual(x.jobs.map((j) => j.title), ['ML']); assert.equal(x.india, true);
});
test('directory costs read plainly and borrowed traffic is dropped', () => {
  assert.deepEqual(['free', 'freemium ($19)', 'paid ($29)', 'paid', null].map(cost), ['Free', 'Free, or $19', '$29', 'Paid', null]);
  const d = { name: 'A', domain: 'a.co', category: 'launch platform', metricsFor: 'this site', monthlyVisits: 5000, submitUrl: 'https://a.co/submit' };
  assert.equal(directories([d, d, { ...d, domain: 'b.co', metricsFor: 'parent platform' }, { ...d, domain: 'c.co', submitUrl: 'https://c.co/' }])[0].list.length, 1);
});
test('paid posts stop at the date window, once a day, and the limit', () => {
  const o = { start: '2026-12-24', end: '2027-01-25', limit: 15 };
  assert.equal(blocked('2026-12-26', {}, o), null);
  assert.match(blocked('2026-12-23', {}, o), /outside/); assert.match(blocked('2027-01-26', {}, o), /outside/);
  assert.match(blocked('2026-12-26', { '2026-12-26': 0.1 }, o), /already/);
  assert.match(blocked('2026-12-26', { a: 14.6 }, o), /used/); assert.equal(blocked('2026-12-26', { a: 14.5 }, o), null);
  assert.match(blocked('2026-12-26', {}, { ...o, limit: NaN }), /number/);
});
test('old, adult, removed and off-site posts are left out', () => {
  const p = { redditId: '1', title: 'Hi', subreddit: 'r/x', redditUrl: 'https://www.reddit.com/r/x/1', upvotes: 9, posted: '2026-12-24T00:00:00Z' };
  const rows = [p, { ...p, redditId: '2', over18: true }, { ...p, redditId: '3', title: '[removed]' }, { ...p, redditId: '4', redditUrl: 'https://evil.co' }, { ...p, redditId: '5', posted: '2026-12-01T00:00:00Z' }];
  assert.deepEqual(merge([], rows, '2026-12-24').map((r) => r.id), ['1']);
  assert.equal(merge([], [{ ...p, title: 'A &amp; B' }], '2026-12-24')[0].title, 'A & B');
});
