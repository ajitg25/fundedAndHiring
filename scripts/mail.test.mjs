import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmMail, jobsMail, markRounds, pickJobs, pickRounds } from '../src/lib/mail.js';
import { resend } from '../src/lib/resend.js';
import { onRequestPost as subscribe, readSignup } from '../functions/api/subscribe.js';
import { onRequestPost as confirm } from '../functions/api/confirm.js';
const now = '2026-12-31T04:00:00Z'; const ago = (h) => new Date(Date.parse(now) - h * 36e5).toISOString();
const job = (c, o = {}) => ({ t: 'Cook', c, m: 'Pune', u: 'https://x.test/1', p: ago(5).slice(0, 10), seen: ago(1), ...o });
const token = '3f2b8c1e-5a4d-4e6f-8a7b-1c2d3e4f5a6b'; const BROWSER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1';
const post = (path, body, headers = {}) => new Request(`https://a.test${path}`, { method: 'POST', headers: { origin: 'https://a.test', 'user-agent': BROWSER, ...headers }, body });

test('the daily email has 5 jobs found today, one per company', () => {
  const list = [...'ABCDEF'].map((c) => job(c)).concat(job('A', { u: 'https://x.test/2' }), job('Old', { seen: ago(23) }), job('Unseen', { seen: undefined }), job('Bad', { u: 'javascript:alert(1)' }));
  const got = pickJobs(list, 'daily', now).map((j) => j.c);
  assert.equal(got.length, 5); assert.equal(new Set(got).size, 5); assert.ok(!got.some((c) => ['Old', 'Unseen', 'Bad'].includes(c)));
});
test('the weekly email covers jobs posted in 7 days', () => assert.deepEqual(pickJobs([job('A', { p: '2026-12-26', seen: undefined }), job('B', { p: '2026-12-10' })], 'weekly', now).map((j) => j.c), ['A']));
test('a round is new only the first time we see it', () => {
  const a = { id: 'a', month: '2026-11', usd: 1 }; const b = { id: 'b', month: '2026-12', usd: 2 }; const late = { id: 'c', month: '2025-01', usd: 3 };
  const first = markRounds(null, [a], ago(48)); assert.deepEqual(first.recent, []);
  const second = markRounds(first, [a, b, late], ago(1)); assert.deepEqual(second.recent.map((r) => r.id), ['b']);
  assert.deepEqual(pickRounds(second.recent, 'daily', now).map((r) => r.id), ['b']);
  const third = markRounds(second, [a, b, late], now); assert.deepEqual(third.recent.map((r) => r.id), ['b']);
  assert.deepEqual(markRounds(third, [a, b, late], new Date(Date.parse(now) + 9 * 864e5).toISOString()).recent, []);
});
test('text from job listings cannot add code or Resend fields to the email', () => {
  const { html, subject } = jobsMail({ jobs: [job('<b>Co</b>', { t: '{{{contact.email}}} <script>x</script>' })], rounds: [{ id: 'z', name: '<i>Z', month: '2026-12', usd: 5e6 }], pages: new Map([['z', 2]]), often: 'daily', base: 'https://a.test' });
  assert.ok(!/<script|<i>|<b>Co|contact\.email\}/.test(html)); assert.ok(!subject.includes('{')); assert.equal(html.match(/\{\{\{/g).length, 1);
  assert.ok(html.includes('RESEND_UNSUBSCRIBE_URL') && html.includes('2 open jobs') && html.indexOf('Newly funded') < html.indexOf('1 new job today'));
});
test('only a real email address and a known choice are accepted', () => {
  assert.deepEqual(readSignup(JSON.stringify({ email: ' Me@Example.com ', often: 'daily', list: 'city=Pune&evil=1' })), { email: 'me@example.com', often: 'daily', list: 'city=Pune' });
  for (const email of ['', 'me', 'me@x', 'a b@x.com', 'a@x.com,b@x.com', 'a@x.com\nbcc:b@x.com', '<a@x.com>', 5]) assert.equal(readSignup(JSON.stringify({ email, often: 'daily' })), null, String(email));
  assert.equal(readSignup(JSON.stringify({ email: 'a@x.com', often: 'hourly' })), null);
});
test('signing up sends one link, and says so when the day is full', async () => {
  const run = async (result, headers) => { const sent = []; const r = await subscribe({ request: post('/api/subscribe', JSON.stringify({ email: 'a@x.com', often: 'weekly' }), headers), env: {} }, { sql: async () => [{ token, result }], api: { call: async (...c) => sent.push(c) } }); return [r.status, sent]; };
  const [status, sent] = await run('ok'); assert.equal(status, 200); assert.deepEqual(sent[0][2].to, ['a@x.com']); assert.ok(sent[0][2].text.includes(`https://a.test/subscribed#${token}`));
  assert.deepEqual(await run('again'), [200, []]); assert.deepEqual(await run('full'), [429, []]); assert.deepEqual(await run('ok', { origin: 'https://b.test' }), [403, []]);
});
test('a link joins the list once, and never again after that', async () => {
  const run = async (row, body = token) => { const did = []; const r = await confirm({ request: post('/api/confirm', body), env: {} }, { sql: async (q) => { did.push(q.join('').match(/\.(\w+)\(/)[1]); return row ? [row] : []; }, api: { join: async (...a) => did.push(a.join()) } }); return [r.status, did]; };
  assert.deepEqual(await run({ email: 'a@x.com', often: 'daily', done: false }), [200, ['find_signup', 'a@x.com,daily', 'confirm_signup']]);
  assert.deepEqual(await run({ email: 'a@x.com', often: 'daily', done: true }), [200, ['find_signup']]);
  assert.deepEqual(await run(null), [404, ['find_signup']]); assert.deepEqual(await run(null, 'x'), [404, []]);
});
test('joining moves a person between lists and adds new people', async () => {
  const calls = []; const lists = { data: [{ id: 'D', name: 'Funded & Hiring daily' }, { id: 'W', name: 'Funded & Hiring weekly' }] };
  const api = resend('k', async (url, { method }) => { const path = url.replace('https://api.resend.com', ''); calls.push(`${method} ${path}`); return method === 'PATCH' ? Response.json({}, { status: 404 }) : Response.json(path.startsWith('/segments') ? lists : {}); });
  await api.join('a+b@x.com', 'weekly');
  assert.deepEqual(calls, ['GET /segments?limit=100', 'PATCH /contacts/a%2Bb%40x.com', 'POST /contacts', 'POST /contacts/a%2Bb%40x.com/segments/W', 'DELETE /contacts/a%2Bb%40x.com/segments/D']);
});
test('the confirmation email carries the link', () => assert.ok(confirmMail('https://a.test/subscribed#x', 'daily').html.includes('href="https://a.test/subscribed#x"')));
