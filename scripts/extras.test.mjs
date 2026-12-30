import test from 'node:test';
import assert from 'node:assert/strict';
import { cost, directories, dropEmails, ycCompanies } from './extras.mjs';
import { merge } from './buzz.mjs';
import { isLatest, isRecent, markNew } from '../src/lib/fresh.js';
import { rank } from '../src/lib/jobs.js';
import { byTime, byVotes } from '../src/lib/threads.js';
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
test('old, adult, removed and off-site posts are left out', () => {
  const p = { redditId: '1', title: 'Hi', subreddit: 'r/x', redditUrl: 'https://www.reddit.com/r/x/1', upvotes: 9, posted: '2026-12-24T00:00:00Z' };
  const rows = [p, { ...p, redditId: '2', over18: true }, { ...p, redditId: '3', title: '[removed]' }, { ...p, redditId: '4', redditUrl: 'https://evil.co' }, { ...p, redditId: '5', posted: '2026-12-01T00:00:00Z' }];
  assert.deepEqual(merge([], rows, '2026-12-24').map((r) => r.id), ['1']);
  assert.equal(merge([], [{ ...p, title: 'A &amp; B' }], '2026-12-24')[0].title, 'A & B');
});
test('threads stay 7 days, and count as latest for 48 hours after we first download them', () => {
  const now = '2026-12-30T00:00:00Z';
  assert.deepEqual(['2026-12-23T00:00:00Z', '2026-12-22T23:59:59Z'].map((at) => isRecent({ at }, now)), [true, false]);
  assert.deepEqual(['2026-12-28T00:00:00Z', '2026-12-27T23:59:59Z', undefined].map((seen) => isLatest({ seen }, now)), [true, false, false]);
});
test('a thread keeps its first download time when it is downloaded again', () => {
  const p = { redditId: '1', title: 'Hi', subreddit: 'r/x', redditUrl: 'https://www.reddit.com/r/x/1', upvotes: 9, posted: '2026-12-24T00:00:00Z' };
  const first = merge([], [p], '2026-12-24T08:00:00Z'); const again = merge(first, [{ ...p, upvotes: 50 }], '2026-12-25T08:00:00Z');
  assert.deepEqual([again[0].seen, again[0].up], ['2026-12-24T08:00:00Z', 50]);
  assert.deepEqual(merge(first, [], '2027-01-05T08:00:00Z'), []);
});
test('new threads are kept next to the 100 with the most votes', () => {
  const old = Array.from({ length: 120 }, (_, i) => ({ id: `o${i}`, up: 1000 + i, comments: 0, at: '2026-12-26T00:00:00Z', seen: '2026-12-26T08:00:00Z' }));
  const row = { redditId: 'new', title: 'Hi', subreddit: 'r/x', redditUrl: 'https://www.reddit.com/r/x/1', upvotes: 5, posted: '2026-12-29T20:00:00Z' };
  const kept = merge(old, [row], '2026-12-30T08:00:00Z');
  assert.equal(kept.length, 101); assert.equal(kept[0].up, 1119); assert.equal(kept.at(-1).id, 'new');
});
test('threads sort by votes or by time', () => {
  const list = [{ id: 'a', up: 5, at: '2026-12-29T00:00:00Z' }, { id: 'b', up: 90, at: '2026-12-25T00:00:00Z' }, { id: 'c', up: 5, at: '2026-12-30T00:00:00Z' }];
  assert.deepEqual([byVotes, byTime].map((by) => [...list].sort(by).map((p) => p.id).join('')), ['bca', 'cab']);
});
test('a job is new when it is recent, was not listed before and is not a repost', () => {
  const now = '2026-12-30T08:00:00Z'; const j = (u, t, p = '2026-12-29', more = {}) => ({ u, t, c: 'Acme', m: 'Pune', p, ...more });
  const before = [j('1', 'Old one'), j('2', 'Yesterday', '2026-12-28', { seen: '2026-12-29T08:00:00Z' }), j('3', 'Three days', '2026-12-26', { seen: '2026-12-27T07:00:00Z' })];
  const got = markNew(before, [j('1', 'Old one'), j('2', 'Yesterday'), j('3', 'Three days'), j('4', 'Fresh'), j('5', 'Posted long ago', '2026-12-10'), j('6', 'old ONE'), j('7', 'No date', null)], now);
  assert.deepEqual(got.map((x) => x.seen), [undefined, '2026-12-29T08:00:00Z', undefined, now, undefined, undefined, undefined]);
  assert.ok(markNew([], [j('4', 'Fresh')], now).every((x) => !x.seen));
});
test('new jobs lead every list, funded startups first among them', () => {
  const now = '2026-12-30T08:00:00Z'; const f = { usd: 1e6, month: '2026-10' };
  const list = [{ t: 'A', c: 'A', p: '2026-12-29', f }, { t: 'B', c: 'B', p: '2026-12-29', seen: '2026-12-29T08:00:00Z' }, { t: 'C', c: 'C', p: '2026-12-29', f, seen: '2026-12-29T08:00:00Z' }];
  assert.deepEqual(rank(list, now).map((j) => j.t), ['C', 'B', 'A']); assert.deepEqual(rank(list, '2027-01-09T00:00:00Z').map((j) => j.t), ['A', 'C', 'B']);
});
