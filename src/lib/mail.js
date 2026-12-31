// What the emails say. No network or files here, so it can be tested.
import { roleLabel, slug } from './catalog.js';
import { GROUPS } from './roles.js';
import { rank, raised, money, month, applicants, posted, raisedSince } from './jobs.js';
const since = (iso, days, now) => +new Date(now) - Date.parse(iso) <= days * 864e5;
// The same calendar day as the daily update, which runs on India time.
const day = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const sameDay = (iso, now) => Boolean(iso) && day(iso) === day(now);
// Braces are removed because Resend fills in {{{names}}} it finds in the text.
const esc = (s) => String(s ?? '').replace(/[{}]/g, '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const link = (u) => (/^https?:\/\//i.test(u ?? '') ? esc(u) : null);

// The roles people can choose, by short code. "Other" is left out because it says nothing about the job.
export const ALERT_GROUPS = GROUPS.map((g) => ({ name: g.name, roles: g.roles.filter((r) => r !== 'Other').map((name) => ({ name, code: slug(name), label: roleLabel(name) })) }));
const ROLES = ALERT_GROUPS.flatMap((g) => g.roles); export const MOST = 5;
// Always in the same order, so two people with the same roles share a list.
export const readRoles = (codes) => ROLES.filter((r) => codes.includes(r.code)).map((r) => r.code);
const names = (codes) => ROLES.filter((r) => codes.includes(r.code));
export const say = (codes) => names(codes).map((r) => r.label).join('; ');

// Only jobs in the chosen roles, one per company. Daily: only jobs we first found today, so a day without a match means no email. Weekly: jobs posted in the last 7 days.
export function pickJobs(all, often, codes, now = Date.now(), most = 5) {
  const companies = new Set(); const roles = new Set(names(codes).map((r) => r.name));
  return rank(all.filter((j) => roles.has(j.r) && link(j.d?.url ?? j.u) && (often === 'daily' ? sameDay(j.seen, now) : since(j.p, 7, now))), now)
    .filter((j) => !companies.has(j.c) && companies.add(j.c)).slice(0, most);
}
export const pickRounds = (recent, often, now = Date.now()) => recent.filter((r) => (often === 'daily' ? sameDay(r.seen, now) : since(r.seen, 7, now)))
  .sort((a, b) => b.month.localeCompare(a.month) || (b.usd ?? 0) - (a.usd ?? 0)).slice(0, 5);

// Remembers every round, so only rounds we had not seen before count as new. Old rounds added late are not news.
export function markRounds(memory, rounds, now) {
  const key = (r) => `${r.id}|${r.month}`; const known = new Set(memory?.known);
  const fresh = memory ? rounds.filter((r) => !known.has(key(r)) && r.month >= raisedSince(3, now)).map((r) => ({ ...r, seen: now })) : [];
  return { known: [...new Set([...known, ...rounds.map(key)])].sort(), recent: [...(memory?.recent ?? []).filter((r) => since(r.seen, 8, now)), ...fresh] };
}

const INK = '#1d2a6b'; const MUTE = '#59608a';
const shell = (preview, body, foot) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;background:#f7f9fc;color:#20264a;font:16px/1.5 -apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="text-align:left">
<p style="margin:0 0 20px;font-weight:700;font-size:18px;color:${INK}">Funded &amp; Hiring</p>${body}
<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #cdd4e6;font-size:13px;color:${MUTE}">${foot}</p></td></tr></table></td></tr></table></body></html>`;
const button = (href, text) => `<a href="${href}" style="display:inline-block;padding:11px 20px;border-radius:6px;background:${INK};color:#ffffff;font-weight:600;text-decoration:none">${text}</a>`;
const heading = (t) => `<h2 style="margin:28px 0 4px;font-size:20px;line-height:1.25;color:${INK}">${t}</h2>`;
const item = (title, sub, extra = '') => `<div style="padding:12px 0;border-bottom:1px solid #cdd4e6"><div style="font-weight:600">${title}</div><div style="font-size:14px;color:${MUTE}">${sub}</div>${extra}</div>`;
const a = (href, text) => `<a href="${href}" style="color:${INK}">${text}</a>`;

export function confirmMail(url, often, codes) {
  const when = often === 'daily' ? 'once a day' : 'on Mondays'; const roles = say(codes);
  return { subject: 'Confirm your job emails', html: shell('One tap and you are on the list.', `<h1 style="margin:0 0 12px;font-size:24px;line-height:1.2;color:${INK}">Confirm your email</h1>
<p style="margin:0 0 20px">You asked Funded &amp; Hiring to email you ${when} when there are new jobs in: <b>${esc(roles)}</b>.</p>${button(esc(url), 'Yes, send me jobs')}`, 'Did not ask for this? Ignore this email and you will not hear from us again. The link works for 7 days.'),
  text: `You asked Funded & Hiring to email you ${when} when there are new jobs in: ${roles}.\n\nConfirm your email: ${url}\n\nDid not ask for this? Ignore this email. The link works for 7 days.` };
}
// Resend fills these in for each person. See FIELDS in resend.js.
const field = (name) => `{{{contact.${name}}}}`;
// The same email for everyone. Empty fields show nothing.
export const jobsMail = (base) => ({
  subject: field('fh_subject'),
  html: shell('New jobs in your roles.', `${field('fh_rounds')}${field('fh_heading')}${[1, 2, 3, 4, 5].map((n) => field(`fh_job${n}`)).join('')}<p style="margin:24px 0 0">${button(`${base}/jobs`, 'See all jobs')}</p>`,
    `Check each listing for location and work permit rules, and never pay to apply. To change your roles, sign up again at ${a(base, 'Funded &amp; Hiring')}. <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:${MUTE}">Unsubscribe</a>`),
  text: `${field('fh_subject')}\n\nSee all new jobs: ${base}/jobs\n\nUnsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}`,
});
// Resend keeps at most 2,048 bytes in a field.
const fits = (html) => new TextEncoder().encode(html).length <= 2048;

// One person's part of the email, or null when there are no new jobs in their roles.
// `pages` is the startups that have a page, with their number of open jobs.
export function forPerson({ all, recent, pages, often, codes, base, now = Date.now() }) {
  const job = (j) => item(a(link(j.d?.url ?? j.u), esc(j.t)), `${j.s ? a(`${base}/startups/${esc(j.s)}`, esc(j.c)) : esc(j.c)}, ${esc(j.m ?? 'India')}`,
    `<div style="font-size:14px">${[j.f && `<b>${esc(raised(j.f))}</b>`, j.pay && `<b>${esc(j.pay)}</b>`, j.a != null && applicants(j.a), j.p && posted(j.p)].filter(Boolean).join(' &middot; ')}</div>`);
  const jobs = pickJobs(all, often, codes, now, 20).map((j) => ({ j, html: job(j) })).filter((x) => fits(x.html)).slice(0, 5);
  if (!jobs.length) return null;
  const round = (r) => {
    const open = pages.get(r.id); const n = open === 1 ? '1 open job' : `${open} open jobs`;
    return `<p style="margin:8px 0">${open === undefined ? esc(r.name) : a(`${base}/startups/${esc(r.id)}`, esc(r.name))}: ${[r.usd ? `raised ${money(r.usd)}` : 'raised an undisclosed amount', month(r.month), open > 0 && n].filter(Boolean).join(', ')}</p>`;
  };
  let rounds = '';
  for (const r of pickRounds(recent, often, now)) { const next = (rounds || heading('Newly funded startups')) + round(r); if (fits(next)) rounds = next; }
  const n = jobs.length; const title = `${n} new job${n === 1 ? '' : 's'} for you ${often === 'daily' ? 'today' : 'this week'}`; const { t, c } = jobs[0].j;
  return { fh_subject: `${title}: ${t} at ${c}`.replace(/[{}\r\n]/g, '').slice(0, 120), fh_heading: `${heading(title)}<p style="margin:4px 0 0;font-size:14px;color:${MUTE}">Your roles: ${esc(say(codes))}</p>`, fh_rounds: rounds,
    ...Object.fromEntries(jobs.map((x, i) => [`fh_job${i + 1}`, x.html])) };
}
