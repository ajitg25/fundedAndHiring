import test from 'node:test';
import assert from 'node:assert/strict';
import { ALERT_GROUPS, confirmMail, jobsMail, markRounds, pickJobs, pickRounds } from '../src/lib/mail.js';
import { resend } from '../src/lib/resend.js';
import { onRequestPost as subscribe, readSignup } from '../functions/api/subscribe.js';
import { onRequestPost as confirm } from '../functions/api/confirm.js';
const now = '2026-12-31T04:00:00Z'; const ago = (h) => new Date(Date.parse(now) - h * 36e5).toISOString();
const DEV = 'software-engineer'; const PM = 'product-management';
const job = (c, o = {}) => ({ t: 'Cook', r: 'Software engineer', c, m: 'Pune', u: 'https://x.test/1', p: ago(5).slice(0, 10), seen: ago(1), ...o });
const token = '3f2b8c1e-5a4d-4e6f-8a7b-1c2d3e4f5a6b'; const BROWSER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1';
const post = (path, body, headers = {}) => new Request(`https://a.test${path}`, { method: 'POST', headers: { origin: 'https://a.test', 'user-agent': BROWSER, ...headers }, body });

test('the daily email has 5 jobs found today, one per company', () => {
  const list = [...'ABCDEF'].map((c) => job(c)).concat(job('A', { u: 'https://x.test/2' }), job('Old', { seen: ago(23) }), job('Unseen', { seen: undefined }), job('Bad', { u: 'javascript:alert(1)' }));
  const got = pickJobs(list, 'daily', [DEV], now).map((j) => j.c);
  assert.equal(got.length, 5); assert.equal(new Set(got).size, 5); assert.ok(!got.some((c) => ['Old', 'Unseen', 'Bad'].includes(c)));
});
test('the weekly email covers jobs posted in 7 days', () => assert.deepEqual(pickJobs([job('A', { p: '2026-12-26', seen: undefined }), job('B', { p: '2026-12-10' })], 'weekly', [DEV], now).map((j) => j.c), ['A']));
test('a round is new only the first time we see it', () => {
  const a = { id: 'a', month: '2026-11', usd: 1 }; const b = { id: 'b', month: '2026-12', usd: 2 }; const late = { id: 'c', month: '2025-01', usd: 3 };
  const first = markRounds(null, [a], ago(48)); assert.deepEqual(first.recent, []);
  const second = markRounds(first, [a, b, late], ago(1)); assert.deepEqual(second.recent.map((r) => r.id), ['b']);
  assert.deepEqual(pickRounds(second.recent, 'daily', now).map((r) => r.id), ['b']);
  const third = markRounds(second, [a, b, late], now); assert.deepEqual(third.recent.map((r) => r.id), ['b']);
  assert.deepEqual(markRounds(third, [a, b, late], new Date(Date.parse(now) + 9 * 864e5).toISOString()).recent, []);
});
test('text from job listings cannot add code or Resend fields to the email', () => {
  const { html, subject } = jobsMail({ jobs: [job('<b>Co</b>', { t: '{{{contact.email}}} <script>x</script>' })], rounds: [{ id: 'z', name: '<i>Z', month: '2026-12', usd: 5e6 }], pages: new Map([['z', 2]]), often: 'daily', codes: [DEV], base: 'https://a.test' });
  assert.ok(!/<script|<i>|<b>Co|contact\.email\}/.test(html)); assert.ok(!subject.includes('{')); assert.equal(html.match(/\{\{\{/g).length, 1);
  assert.ok(html.includes('RESEND_UNSUBSCRIBE_URL') && html.includes('2 open jobs') && html.indexOf('Newly funded') < html.indexOf('1 new job for you today'));
});
test('only a real email address and a known choice are accepted', () => {
  assert.deepEqual(readSignup(JSON.stringify({ email: ' Me@Example.com ', often: 'daily', roles: [DEV, PM, 'nope'], list: 'city=Pune&evil=1' })), { email: 'me@example.com', often: 'daily', roles: [PM, DEV], list: 'city=Pune' });
  for (const email of ['', 'me', 'me@x', 'a b@x.com', 'a@x.com,b@x.com', 'a@x.com\nbcc:b@x.com', '<a@x.com>', 5]) assert.equal(readSignup(JSON.stringify({ email, often: 'daily', roles: [DEV] })), null, String(email));
  const six = ALERT_GROUPS[0].roles.slice(0, 6).map((x) => x.code);
  for (const bad of [{ often: 'hourly', roles: [DEV] }, { often: 'daily' }, { often: 'daily', roles: [] }, { often: 'daily', roles: ['other'] }, { often: 'daily', roles: six }]) assert.equal(readSignup(JSON.stringify({ email: 'a@x.com', ...bad })), null);
});
test('signing up sends one link, and says so when the day is full', async () => {
  const run = async (result, headers) => { const sent = []; const r = await subscribe({ request: post('/api/subscribe', JSON.stringify({ email: 'a@x.com', often: 'weekly', roles: [DEV] }), headers), env: {} }, { sql: async () => [{ token, result }], api: { call: async (...c) => sent.push(c) } }); return [r.status, sent]; };
  const [status, sent] = await run('ok'); assert.equal(status, 200); assert.deepEqual(sent[0][2].to, ['a@x.com']); assert.ok(sent[0][2].text.includes(`https://a.test/subscribed#${token}`));
  assert.deepEqual(await run('again'), [200, []]); assert.deepEqual(await run('full'), [429, []]); assert.deepEqual(await run('ok', { origin: 'https://b.test' }), [403, []]);
});
test('a link joins the list once, and never again after that', async () => {
  const run = async (row, body = token) => { const did = []; const r = await confirm({ request: post('/api/confirm', body), env: {} }, { sql: async (q) => { did.push(q.join('').match(/\.(\w+)\(/)[1]); return row ? [row] : []; }, api: { join: async (...a) => did.push(a.join()) } }); return [r.status, did]; };
  assert.deepEqual(await run({ email: 'a@x.com', often: 'daily', roles: DEV, done: false }), [200, ['find_signup', 'a@x.com,daily,software-engineer', 'confirm_signup']]);
  assert.deepEqual(await run({ email: 'a@x.com', often: 'daily', roles: DEV, done: true }), [200, ['find_signup']]);
  assert.deepEqual(await run(null), [404, ['find_signup']]); assert.deepEqual(await run(null, 'x'), [404, []]);
});
test('only jobs in the chosen roles are picked, and no match means no jobs', () => {
  const list = [job('A'), job('B', { r: 'Design' }), job('C', { r: 'Product management' })];
  assert.deepEqual(pickJobs(list, 'daily', [DEV, PM], now).map((j) => j.c).sort(), ['A', 'C']); assert.deepEqual(pickJobs(list, 'daily', ['mobile'], now), []); assert.deepEqual(pickJobs(list, 'daily', ['gone'], now), []);
});
// A small stand-in for Resend that remembers lists, people and emails.
function fake({ segments = [], people = {}, mails = [] } = {}) {
  const page = (l, q) => { const from = q.get('after') ? l.findIndex((x) => x.id === q.get('after')) + 1 : 0; return { data: l.slice(from, from + 100), has_more: from + 100 < l.length }; };
  let n = 0; let busy = 1;
  const api = resend('k', async (url, { method, body }) => {
    const u = new URL(url); const [, kind, id, more, seg] = u.pathname.split('/').map(decodeURIComponent); const b = body && JSON.parse(body); const J = (d, status = 200) => Response.json(d, { status });
    if (busy-- === 1) return J({ name: 'rate_limit_exceeded' }, 429);
    if (kind === 'segments') { if (method === 'POST') { segments.push({ id: `new${++n}`, ...b }); return J(segments.at(-1)); } return more ? J({ data: Object.values(people).filter((p) => p.includes(id)).map(() => ({})) }) : J(page(segments, u.searchParams)); }
    if (kind === 'broadcasts') { if (method === 'POST') { mails.unshift({ id: `m${++n}`, created_at: new Date().toISOString(), ...b }); return J({}); } return J(page(mails, u.searchParams)); }
    if (method === 'PATCH') return people[id] ? J({}) : J({}, 404);
    if (method === 'POST' && !id) { people[b.email] = []; return J({}); }
    if (method === 'GET') return J({ data: segments.filter((x) => people[id].includes(x.id)), has_more: false });
    people[id] = method === 'DELETE' ? people[id].filter((x) => x !== seg) : [...people[id], seg]; return J({});
  }, async () => {});
  return { api, segments, people, mails };
}
test('a person is only on the list for their latest choice, and other lists are left alone', async () => {
  const f = fake({ segments: [{ id: 'mine', name: 'Friends' }] }); await f.api.join('a+b@x.com', 'daily', DEV); f.people['a+b@x.com'].push('mine');
  await f.api.join('a+b@x.com', 'weekly', `${PM},${DEV}`); await f.api.join('c@x.com', 'weekly', `${PM},${DEV}`);
  assert.deepEqual(f.segments.map((x) => x.name), ['Friends', `FH daily: ${DEV}`, `FH weekly: ${PM},${DEV}`]); const last = f.segments[2].id;
  assert.deepEqual(f.people, { 'a+b@x.com': ['mine', last], 'c@x.com': [last] });
});
test('only lists with matching jobs get an email, once a day, weekly ones on Mondays', async () => {
  const segments = [{ id: 'x', name: 'Friends' }, ...Array.from({ length: 120 }, (_, i) => ({ id: `e${i}`, name: 'Old' })), { id: 'd', name: `FH daily: ${DEV}` }, { id: 'p', name: `FH daily: ${PM}` }, { id: 'w', name: `FH weekly: ${DEV}` }, { id: 'z', name: `FH daily: mobile,${DEV}` }];
  const f = fake({ segments, people: { a: ['d', 'x'], b: ['p'], c: ['w'] } }); const today = new Date().toISOString().slice(0, 10);
  const write = (_, codes) => (codes.includes(DEV) ? { subject: 's', html: 'h' } : null);
  assert.deepEqual(await f.api.sendDay({ write, today, monday: false }), { sent: 1, noNewJobs: 1, empty: 1, already: 0, failed: 0 }); assert.deepEqual(f.mails.map((m) => m.segment_id), ['d']);
  assert.deepEqual(await f.api.sendDay({ write, today, monday: true }), { sent: 1, noNewJobs: 1, empty: 1, already: 1, failed: 0 }); assert.deepEqual(f.mails.map((m) => m.segment_id), ['w', 'd']);
});
test('the confirmation email carries the link', () => assert.ok(confirmMail('https://a.test/subscribed#x', 'daily', [DEV]).html.includes('href="https://a.test/subscribed#x"')));
