import test from 'node:test';
import assert from 'node:assert/strict';
import { group, keep, merge, nextGroups, windowFor } from './startup-jobs.mjs';
const today = '2026-12-28';
const startups = [{ companyId: 'neo', company: 'Neo', companyLinkedin: 'https://www.linkedin.com/company/neo-asset', website: 'https://neo.example' }];
const row = (o) => ({ jobTitle: 'Risk Manager', companyName: 'Neo', companyUrl: 'https://www.linkedin.com/company/neo-asset/', companyWebsite: null, jobUrl: 'https://www.linkedin.com/jobs/view/1/', applyUrl: 'https://neo.example/jobs/1', city: 'Mumbai', posted: '2026-12-20T00:00:00Z', expires: '2027-06-01T00:00:00Z', description: 'long', recruiterName: 'A Person', recruiterUrl: 'https://x.example', ...o });

test('each startup always lands in the same one of 7 groups', () => {
  const seen = new Set(Array.from({ length: 200 }, (_, i) => group(`startup-${i}`)));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5, 6]); assert.equal(group('neo'), group('neo'));
});
test('a missed day asks for a longer window, so nothing is skipped', () => {
  assert.deepEqual([undefined, '2026-12-20', '2026-12-21', '2026-12-26', '2026-12-27'].map((d) => windowFor(d, today)), ['month', 'month', 'week', 'week', '24h']);
});
test('every group is checked every day, the one that waited longest first', () => {
  const checks = { 0: '2026-12-24', 1: '2026-12-22', 2: '2026-12-23', 3: '2026-12-25', 4: '2026-12-26', 5: '2026-12-27', 6: '2026-12-21' };
  assert.deepEqual(nextGroups(checks, today), [6, 1, 2, 0, 3, 4, 5]);
  assert.deepEqual(nextGroups({ ...checks, 6: today }, today), [1, 2, 0, 3, 4, 5]);
  assert.deepEqual(nextGroups(Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((g) => [g, today])), today), []);
});
test('a similar name with another LinkedIn page is dropped, and no personal details are saved', () => {
  const jobs = keep([row(), row({ jobUrl: 'https://www.linkedin.com/jobs/view/2/', companyName: 'Neo Wealth', companyUrl: 'https://www.linkedin.com/company/neo-wealth' })], startups);
  assert.equal(jobs.length, 1);
  assert.deepEqual(Object.keys(jobs[0]).sort(), ['applicants', 'applyUrl', 'city', 'companyName', 'companyUrl', 'companyWebsite', 'expiresAt', 'experienceLevel', 'jobTitle', 'jobUrl', 'postedAt', 'workplaceType'].sort());
});
test('unsafe links are never saved', () => {
  assert.equal(keep([row({ jobUrl: 'javascript:alert(1)' })], startups).length, 0);
  assert.equal(keep([row({ applyUrl: 'javascript:alert(1)' })], startups)[0].applyUrl, null);
});
test('old and expired jobs go, and the newer copy of a job wins', () => {
  const j = (n, o) => ({ jobUrl: `u${n}`, jobTitle: 'Old', postedAt: '2026-12-20T00:00:00Z', expiresAt: null, ...o });
  const out = merge([j(1), j(2, { postedAt: '2026-11-20T00:00:00Z' }), j(3, { expiresAt: '2026-12-27T00:00:00Z' })], [j(1, { jobTitle: 'New' })], new Date('2026-12-28T06:00:00Z'));
  assert.deepEqual(out.map((x) => [x.jobUrl, x.jobTitle]), [['u1', 'New']]);
});
