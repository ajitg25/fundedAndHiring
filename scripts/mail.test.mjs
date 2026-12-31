import test from 'node:test';
import assert from 'node:assert/strict';
import { ALERT_GROUPS, confirmMail, forPerson, jobsMail, markRounds, pickJobs, pickRounds } from '../src/lib/mail.js';
import { FIELDS, LIST, resend } from '../src/lib/resend.js';
import { onRequestPost as subscribe, readSignup } from '../functions/api/subscribe.js';
import { onRequestGet as subscribers } from '../functions/api/subscribers.js';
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
test('a daily email needs a job in a chosen role that was found that same day', () => {
  const late = '2026-12-30T15:00:00Z'; const next = '2026-12-31T03:00:00Z'; // 12 hours apart, but two different days
  const list = [job('Yesterday', { seen: late, p: '2026-12-30' }), job('Today', { r: 'Design', seen: next, p: '2026-12-31' })];
  assert.deepEqual(pickJobs(list, 'daily', [DEV], late).map((j) => j.c), ['Yesterday']);
  assert.deepEqual(pickJobs(list, 'daily', [DEV], next), []); assert.deepEqual(pickJobs(list, 'daily', ['design'], next).map((j) => j.c), ['Today']);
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
const person = (all, o = {}) => forPerson({ all, recent: [], pages: new Map(), often: 'daily', codes: [DEV], base: 'https://a.test', now, ...o });
test('text from job listings cannot add code or Resend fields to the email', () => {
  const f = person([job('<b>Co</b>', { t: '{{{contact.email}}} <script>x</script>' })], { recent: [{ id: 'z', name: '<i>Z', month: '2026-12', usd: 5e6, seen: ago(1) }], pages: new Map([['z', 2]]) });
  assert.ok(!/<script|<i>|<b>Co|[{}]/.test(f.fh_job1 + f.fh_rounds + f.fh_heading)); assert.ok(!/[{}]/.test(f.fh_subject));
  assert.ok(f.fh_rounds.includes('2 open jobs') && f.fh_heading.includes('1 new job for you today'));
});
test('no match means no email, even when a startup just raised', () => assert.equal(person([job('A', { r: 'Design' })], { recent: [{ id: 'z', name: 'Z', month: '2026-12', seen: ago(1) }] }), null));
test('every field fits in Resend, and a job that is too long makes room for the next', () => {
  const recent = Array.from({ length: 5 }, (_, i) => ({ id: `startup-${i}`.repeat(12), name: `Ü${'x'.repeat(150)}${i}`, month: '2026-12', usd: 1e6, seen: ago(1) }));
  const f = person([job('Long', { u: `https://x.test/${'a'.repeat(2100)}`, a: 1 }), ...[...'ABCDEF'].map((c) => job(c))], { recent, pages: new Map(recent.map((r) => [r.id, 3])) });
  for (const [k, v] of Object.entries(f)) { assert.ok(Buffer.byteLength(v) <= 2048, k); assert.ok(FIELDS.includes(k), k); }
  assert.ok(f.fh_job5 && f.fh_rounds && !Object.values(f).some((v) => v.includes('aaaa')));
});
test('the shared email uses every field and can be unsubscribed from', () => { const m = jobsMail('https://a.test'); for (const f of FIELDS) assert.ok((m.subject + m.html).includes(`{{{contact.${f}}}}`), f); assert.ok(m.html.includes('RESEND_UNSUBSCRIBE_URL') && m.text.includes('RESEND_UNSUBSCRIBE_URL')); });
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
// A small stand-in for Resend with the free plan's limit of 3 lists.
function fake() {
  const db = { segments: [{ id: 'general', name: 'General' }], props: [], people: [], mails: [] }; let n = 0; let busy = 1;
  const J = (d, status = 200) => Response.json(d, { status }); const page = (l, q) => { const from = q.get('after') ? l.findIndex((x) => x.id === q.get('after')) + 1 : 0; return J({ data: l.slice(from, from + 100), has_more: from + 100 < l.length }); };
  const api = resend('k', async (url, { method, body }) => {
    const u = new URL(url); const [, kind, id, more, seg] = u.pathname.split('/').map(decodeURIComponent); const b = body && JSON.parse(body); const p = db.people.find((x) => x.id === id || x.email === id);
    if (busy-- === 1) return J({ name: 'rate_limit_exceeded' }, 429);
    if (kind === 'segments' && more) return page(db.people.filter((x) => x.on.has(id)), u.searchParams);
    if (kind === 'contacts' && more) { if (method === 'DELETE') p.on.delete(seg); else p.on.add(seg); return J({}); }
    if (kind === 'contacts' && id) { if (!p) return J({}, 404); if (method === 'PATCH') { Object.assign(p.properties, b.properties); if ('unsubscribed' in b) p.unsubscribed = b.unsubscribed; } return J({ ...p, properties: Object.fromEntries(Object.entries(p.properties).map(([k, value]) => [k, { value }])) }); }
    const list = { segments: db.segments, contacts: db.people, broadcasts: db.mails, 'contact-properties': db.props }[kind]; if (method === 'GET') return page(list, u.searchParams);
    if (kind === 'segments' && list.length >= 3) return J({ name: 'validation_error' }, 400);
    const made = { id: `n${++n}`, created_at: new Date().toISOString(), ...b, ...(kind === 'contacts' && { on: new Set() }) }; if (kind === 'broadcasts') { made.to = db.people.filter((x) => x.on.has(b.segment_id) && !x.unsubscribed).map((x) => x.email); list.unshift(made); } else list.push(made); return J(made);
  }, async () => {});
  return { api, db };
}
const mail = { subject: 's', html: 'h' }; const today = new Date().toISOString().slice(0, 10); const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
test('only people with new jobs get an email, once a day, weekly readers on Mondays', async () => {
  const { api, db } = fake(); await api.setup(); await api.setup(); assert.deepEqual([db.segments.length, db.props.length], [2, FIELDS.length + 1]);
  for (let i = 0; i < 110; i++) await api.join(`p${i}@x.com`, 'daily', PM);
  await api.join('dev+1@x.com', 'daily', DEV); await api.join('week@x.com', 'weekly', DEV); await api.join('gone@x.com', 'daily', DEV); db.people.find((p) => p.email === 'gone@x.com').unsubscribed = true;
  const write = (_, codes) => (codes.includes(DEV) ? { fh_subject: 'Hi', fh_job1: 'One' } : null);
  assert.deepEqual(await api.sendDay({ write, mail, today, monday: false }), { sent: 1, noNewJobs: 110, notToday: 1, failed: 0 }); assert.deepEqual(db.mails[0].to, ['dev+1@x.com']);
  assert.equal((await api.sendDay({ write, mail, today, monday: false })).already, true); assert.equal(db.mails.length, 1);
  await api.join('dev+1@x.com', 'daily', PM); await api.join('gone@x.com', 'daily', DEV);
  assert.equal((await api.sendDay({ write, mail, today: tomorrow, monday: true })).sent, 2); assert.deepEqual(db.mails[0].to.sort(), ['gone@x.com', 'week@x.com']); assert.equal(db.people.length, 113);
});
test('the subscriber count leaves out people who unsubscribed, and is reused', async () => {
  const { api, db } = fake(); for (let i = 0; i < 103; i++) await api.join(`p${i}@x.com`, 'daily', DEV); db.people[0].unsubscribed = true;
  const kept = new Map(); const cache = { match: async (k) => kept.get(k.url)?.clone(), put: async (k, r) => { kept.set(k.url, r); } }; const jobs = [];
  const get = async () => (await subscribers({ request: new Request('https://a.test/api/subscribers?x=1'), env: {}, waitUntil: (p) => jobs.push(p) }, { api, cache })).json();
  assert.deepEqual(await get(), { subscribers: 102 }); await Promise.all(jobs); db.people[1].unsubscribed = true; assert.deepEqual(await get(), { subscribers: 102 });
});
test("yesterday's jobs do not stay in an email with fewer jobs today", async () => {
  const { api, db } = fake(); await api.setup(); await api.join('a@x.com', 'daily', DEV);
  await api.sendDay({ write: () => ({ fh_job1: 'A', fh_job2: 'B' }), mail, today, monday: false }); await api.sendDay({ write: () => ({ fh_job1: 'C' }), mail, today: tomorrow, monday: false });
  assert.deepEqual([db.people[0].properties.fh_job1, db.people[0].properties.fh_job2], ['C', '']); assert.equal(db.segments.filter((s) => s.name === LIST).length, 1);
});
test('the confirmation email carries the link', () => assert.ok(confirmMail('https://a.test/subscribed#x', 'daily', [DEV]).html.includes('href="https://a.test/subscribed#x"')));
