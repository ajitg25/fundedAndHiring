import test from 'node:test';
import assert from 'node:assert/strict';
import { moreJobs, relabel } from './more-jobs.mjs';
const now = '2026-12-28T06:00:00.000Z';
const startups = [{ id: 'acme', linkedin_key: 'acme', domain_key: 'acme.example' }];
const job = (n, o) => ({ jobTitle: 'Sales Manager', companyName: 'Acme', companyUrl: 'https://www.linkedin.com/company/acme', jobUrl: `https://www.linkedin.com/jobs/view/${n}/`, city: 'Gurgaon', postedAt: '2026-12-20T00:00:00Z', expiresAt: null, ...o });
const join = (o) => moreJobs({ free: [], startupJobs: [], techJobs: [], startups, now, ...o });

test('startup jobs get a role, a city and their startup', () => {
  assert.deepEqual(join({ startupJobs: [job(1), job(2, { jobTitle: 'Chief of Staff', city: 'Jaipur' }), job(3, { jobTitle: 'HR Manager', city: null, workplaceType: 'remote' })] }).map((j) => [j.roleType, j.metro, j.startup_id]),
    [['Sales and business development', 'Delhi NCR', 'acme'], ['Other', 'Other', 'acme'], ['HR and recruiting', 'Remote', 'acme']]);
});
test('a job already in the free list is shown once', () => {
  const free = [{ jobTitle: 'AI Engineer', companyName: 'Acme', metro: 'Pune', jobUrl: 'https://www.linkedin.com/jobs/view/ai-engineer-at-acme-1/' }];
  assert.equal(join({ free, startupJobs: [job(1)] }).length, 0);
  assert.equal(join({ free, startupJobs: [job(5, { jobTitle: 'AI Engineer', city: 'Pune' })], techJobs: [{ jobTitle: 'ai engineer', companyName: 'ACME', jobUrl: 'https://in.indeed.com/viewjob?jk=1' }] }).length, 0);
});
test('expired jobs and startups that left the funding list are dropped', () => {
  assert.equal(join({ startupJobs: [job(1, { expiresAt: '2026-12-27T00:00:00Z' }), job(2, { companyUrl: 'https://www.linkedin.com/company/gone' })] }).length, 0);
});
test('Indeed jobs are never tied to a startup', () => {
  const [j] = join({ techJobs: [{ jobTitle: 'Java Developer', companyName: 'Acme', companyWebsite: 'https://acme.example', metro: 'Pune', jobUrl: 'https://in.indeed.com/viewjob?jk=1' }] });
  assert.deepEqual([j.startup_id, j.source, j.roleType], [null, 'Indeed', 'Software engineer']);
});
test('AI product managers move to Product management, paid training gigs do not', () => {
  assert.equal(relabel({ jobTitle: 'AI Product Manager', roleType: 'AI product, consulting and sales' }), 'Product management');
  assert.equal(relabel({ jobTitle: 'Product Leader, Paid Consulting', roleType: 'AI training and annotation' }), 'AI training and annotation');
});
