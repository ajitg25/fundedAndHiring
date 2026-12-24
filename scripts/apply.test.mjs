import test from 'node:test';
import assert from 'node:assert/strict';
import { directApply } from './apply.mjs';
const label = (applyUrl, companyWebsite) => directApply({ applyUrl, companyWebsite })?.label ?? null;
test('direct links are labelled by where they lead', () => {
  assert.equal(label('https://jobs.ashbyhq.com/lyzr/1', 'https://lyzr.ai'), 'Careers page');
  assert.equal(label('https://careers.acme.in/1', 'http://www.acme.in'), 'Careers page');
  assert.equal(label('https://forms.gle/x'), 'Google Form');
  assert.equal(label('https://www.hirist.com/j/1'), 'Apply on Hirist');
  assert.equal(label('https://notlever.co/1'), 'Apply direct');
});
test('LinkedIn, missing and unsafe links give no direct button', () => {
  for (const u of ['https://in.linkedin.com/job-apply/1', null, '', 'javascript:alert(1)']) assert.equal(label(u), null);
});
