import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, groupOf, isProduct, roleOf, techRole } from '../src/lib/roles.js';
import { ROLES } from '../src/lib/catalog.js';
import { abroad, search } from '../src/lib/jobs.js';

const EXPECTED = {
  'Product management': ['AI Product Manager', 'Head of Product', 'Senior Technical Product Owner', 'Director - Product', 'Associate Product Manager', 'Product Internship (6 Month)'],
  'Software engineer': ['Backend Engineer - Payments', 'Software Engineer, Growth', 'SDE II', 'Java Developer', 'Ruby on Rails Internship'],
  'Frontend and full stack': ['Full Stack Developer', 'Senior Frontend Engineer'],
  Mobile: ['Android Developer', 'React Native Engineer'],
  'DevOps and cloud': ['DevOps Engineer', 'Site Reliability Engineer'],
  'QA and testing': ['QA Engineer', 'SDET II'],
  Security: ['Cyber Security Analyst'],
  Design: ['Product Designer', 'UI/UX Designer'],
  'Hardware and manufacturing': ['Mechanical Design Engineer', 'Embedded Systems Engineer', 'Field Service Engineer - LV', 'NVH- Engineer', 'Axle Design', 'Steering Dynamics Engineer', 'UAV Integration Engineer', 'ASIC Design Verification - IP Verification'],
  'Sales and business development': ['Area Manager -Business Development', 'Senior Account Executive', 'Sales Engineer', 'Cloud Sales Specialist', 'National Key Accounts Manager for Modern Trade', 'Customer Acquisition Executive in Bangalore'],
  'Marketing and growth': ['Performance Marketing Specialist', 'Growth Associate', 'Product Marketing Manager', 'Head of Product Marketing', 'YouTube Strategist', 'Communication Manager', 'Category & Growth Lead'],
  'Customer success': ['Customer Support Engineer', 'Senior Implementation Manager'],
  Operations: ['Supply Chain Manager', 'Cloud Kitchen Operations Manager', 'Fulfilment Associate', 'Cluster Manager', 'Project Management Intern'],
  'HR and recruiting': ['Talent Acquisition Partner', 'HR Operations Executive'],
  'Finance and legal': ['Senior Legal Engineer', 'Accounts Executive', 'Finance And Growth Intern'],
  'ML and AI engineer': ['Applied AI Systems Engineer', 'AI Software Engineer'],
  'GenAI, LLM and agents': ['Generative AI Engineer'],
  'Data and analytics': ['Data Analyst', 'Business Analyst'],
  Other: ['Chief of Staff'],
};
for (const [role, titles] of Object.entries(EXPECTED)) test(`titles for ${role}`, () => {
  assert.deepEqual(titles.map((t) => [t, roleOf(t)]), titles.map((t) => [t, role]));
});
test('only tech and product jobs count as tech', () => {
  assert.deepEqual(['Sales Manager', 'Chief of Staff', 'Interior Designer', 'Mechanical Engineer', 'Civil Site Engineer', 'QA/QC Engineer', 'Cyber Security Trainer'].map(techRole), Array(7).fill(null));
  assert.deepEqual(['Product Manager', 'QA Engineer', 'Java Developer'].map(techRole), ['Product management', 'QA and testing', 'Software engineer']);
  assert.equal(isProduct('Product Marketing Manager'), false);
});
test('every role is in one group and has a page', () => {
  const all = GROUPS.flatMap((g) => g.roles);
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual(ROLES.map((r) => r.name).sort(), [...all].sort());
  assert.equal(new Set(ROLES.map((r) => r.slug)).size, ROLES.length);
  assert.ok(ROLES.some((r) => r.slug === 'ai-product-and-consulting-jobs'), 'the old page address stays');
});
test('jobs can be filtered by one role or a whole group', () => {
  const list = [{ t: 'a', c: 'A', r: 'Operations' }, { t: 'b', c: 'B', r: 'Security' }, { t: 'c', c: 'C', r: 'AI product, consulting and sales' }];
  const find = (role) => search(list.map((j) => ({ ...j, p: '2026-12-20' })), { role }).map((j) => j.c);
  assert.deepEqual([find('Business'), find('Tech and product'), find('Security'), find('AI product, consulting and sales')], [['A'], ['B'], ['B'], ['C']]);
  assert.equal(groupOf('Data scientist'), 'AI and data');
});
test('product managers abroad are product managers', () => {
  assert.equal(abroad({ t: 'AI Product Manager', c: 'A', n: 'SG' }).r, 'Product management');
  assert.equal(abroad({ t: 'AI Strategist', c: 'A', n: 'SG' }).r, 'ML and AI engineer');
});
