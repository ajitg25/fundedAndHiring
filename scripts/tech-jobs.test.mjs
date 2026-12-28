import test from 'node:test';
import assert from 'node:assert/strict';
import { combine, metroOf, tidyTech, usable } from './tech-jobs.mjs';
const row = (o) => ({ jobTitle: 'Java Developer', companyName: 'Acme', jobUrl: 'https://in.indeed.com/viewjob?jk=1', applyUrl: 'https://acme.example/apply', fullAddress: 'Pune, Maharashtra', posted: '2026-12-20', salaryText: '₹10,00,000 a year', occupation: 'Software Developers', company: { sectors: [] }, ...o });
const titles = (rows) => tidyTech(rows).map((j) => j.jobTitle);

test('only tech and product jobs stay, once per company', () => {
  assert.deepEqual(titles([row(), row({ jobUrl: 'https://in.indeed.com/viewjob?jk=2' }), row({ jobTitle: 'Sales Manager' }), row({ jobTitle: 'QA Engineer' })]).sort(), ['Java Developer', 'QA Engineer']);
});
test('pharma and shop product managers are not tech jobs', () => {
  const pm = (occupation) => row({ jobTitle: 'Product Manager', companyName: occupation, occupation });
  assert.deepEqual(tidyTech([pm('Technical Product Managers & Owners'), pm('Product Marketing Occupations'), pm('Retail Merchandising Occupations')]).map((j) => j.companyName), ['Technical Product Managers & Owners']);
});
test('recruiting firms are left out', () => {
  const at = (companyName, sectors = []) => row({ companyName, company: { sectors } });
  assert.deepEqual(tidyTech([at('Aegis Consultants'), at('Bright Staffing'), at('Quiet Co', ['Staffing & Recruiting']), at('HCLTech'), at('Hirezy.ai')]).map((j) => j.companyName), ['HCLTech']);
});
test('unsafe links are dropped, and an Indeed apply link is not a direct one', () => {
  assert.equal(tidyTech([row({ jobUrl: 'javascript:alert(1)' })]).length, 0);
  assert.deepEqual(['http://in.indeed.com/job/1', 'https://in.indeed.com/job/1', 'https://acme.example/apply'].map((applyUrl) => tidyTech([row({ applyUrl })])[0].applyUrl), [null, null, 'https://acme.example/apply']);
});
test('addresses become the cities used on the site', () => {
  assert.deepEqual(['Gurgaon', 'Goregaon East, Mumbai, Maharashtra', 'Bangalore, Karnataka', 'Greater Noida, Uttar Pradesh', 'Remote', 'Hyderābād', 'Jaipur, Rajasthan', null].map(metroOf), ['Delhi NCR', 'Mumbai', 'Bengaluru', 'Delhi NCR', 'Remote', 'Hyderabad', 'Other', 'Other']);
});
test('a failed search keeps its earlier jobs, a working one replaces them', () => {
  const old = (search, n, postedAt = '2026-12-20') => ({ search, jobTitle: 'Old', companyName: `Old ${n}`, jobUrl: `https://in.indeed.com/viewjob?jk=old${n}`, postedAt });
  const saved = [old('qa engineer', 1), old('qa engineer', 2, '2026-12-01'), old('java', 3)];
  assert.deepEqual(combine(saved, { 'qa engineer': null, java: [row()] }, '2026-12-28').map((j) => j.companyName), ['Acme', 'Old 1']);
});
test('a list that shrinks too much never replaces the old one', () => {
  assert.deepEqual([usable(60, 100), usable(59, 100), usable(0, 0), usable(5, 0)], [true, false, false, true]);
});
