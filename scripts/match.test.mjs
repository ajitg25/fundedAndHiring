import test from 'node:test';
import assert from 'node:assert/strict';
import { domainKey, linkedinKey, matchJobs } from './match.mjs';

test('keys ignore protocol, www, case and trailing parts', () => {
  assert.equal(linkedinKey('https://www.linkedin.com/company/WithPronto/about/'), 'withpronto');
  assert.equal(domainKey('http://www.Infosys.com/careers'), 'infosys.com');
  assert.equal(domainKey('withpronto.com'), 'withpronto.com');
});
test('shared hosts and junk give no key', () => {
  for (const v of ['https://linktr.ee/acme', 'https://acme.wixsite.com/home', '', null, 'n/a'])
    assert.equal(domainKey(v), null);
  assert.equal(linkedinKey('https://linkedin.com/in/someone'), null);
});
test('LinkedIn wins, website is the fallback, ambiguous keys and names never match', () => {
  const startups = [
    { id: 'a', name: 'Same', linkedin_key: 'a', domain_key: 'a.com' },
    { id: 'b', name: 'B', linkedin_key: 'b', domain_key: 'dup.com' },
    { id: 'c', name: 'C', linkedin_key: null, domain_key: 'dup.com' },
  ];
  const got = matchJobs([
    { linkedin_key: 'a', domain_key: 'dup.com' }, { linkedin_key: null, domain_key: 'a.com' },
    { linkedin_key: null, domain_key: 'dup.com' }, { company: 'Same', linkedin_key: null, domain_key: null },
  ], startups).map((j) => [j.startup_id, j.matched_by]);
  assert.deepEqual(got, [['a', 'linkedin'], ['a', 'website'], [null, null], [null, null]]);
});
