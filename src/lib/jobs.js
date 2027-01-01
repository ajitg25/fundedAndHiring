// Shared by the page build and the browser, so both rank and describe jobs the same way.
import { COUNTRIES } from './countries.js';
import { isLatest } from './fresh.js';
import { aiRole, groupOf, isProduct } from './roles.js';
import { companyFit, titleFit } from './titles.js';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const month = (m) => (m ? `${MONTHS[+m.slice(5, 7) - 1] ?? ''} ${m.slice(0, 4)}`.trim() : '');
export const money = (n) => (n >= 1e9 ? `$${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : `$${Math.round(n / 1e3)}K`);
export const count = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;
export const applicants = (n) => (n <= 25 ? '25 or fewer applicants' : `${n} applicants`);
export const posted = (d) => `Posted ${+d.slice(8, 10)} ${MONTHS[+d.slice(5, 7) - 1]}`;
export const raised = (f) => (f.usd ? `Raised ${money(f.usd)}, ${month(f.month)}` : `Funded ${month(f.month)}`);

const age = (d) => Math.max(0, Math.floor((Date.now() - Date.parse(d)) / 864e5));
const score = (j) => (j.f ? 40 : 0) + Math.max(0, 30 - age(j.p)) + (j.a == null ? 5 : Math.max(0, 30 - j.a / 4));

// Jobs that are new in the last 2 days, then the rest.
export const rank = (list, now = Date.now()) => [true, false].flatMap((fresh) => mix(list.filter((j) => isLatest(j, now) === fresh)));
// Funded startups first. Each company's best job before its second, so nobody fills the list.
function mix(list) {
  const home = order(list.filter((j) => !j.n)); const abroad = order(list.filter((j) => j.n));
  // Alternate the two, so the top of the list shows both funded startups and jobs abroad.
  return Array.from({ length: Math.max(home.length, abroad.length) }, (_, i) => [home[i], abroad[i]]).flat().filter(Boolean);
}
function order(list) {
  const sorted = [...list].sort((a, b) => score(b) - score(a));
  const seen = new Map(); const turn = new Map();
  for (const j of sorted) { const n = (seen.get(j.c) ?? 0) + 1; seen.set(j.c, n); turn.set(j, n); }
  return sorted.sort((a, b) => (a.f ? 0 : 1) - (b.f ? 0 : 1) || turn.get(a) - turn.get(b) || score(b) - score(a));
}
// Startups that raised most recently first, one job per company before a second. Companies without known funding come last.
function byFunding(list, now) {
  const months = new Map();
  for (const j of list) if (j.f) { const m = j.f.month ?? ''; months.set(m, [...(months.get(m) ?? []), j]); }
  return [...[...months.keys()].sort().reverse().flatMap((m) => order(months.get(m))), ...rank(list.filter((j) => !j.f), now)];
}
// The funding filter: raised in the last 3, 6 or 12 months, '1' for any known round, or 'all' for every company.
export const FUNDING = [['3', 'Raised in the last 3 months'], ['6', 'Raised in the last 6 months'], ['12', 'Raised in the last 12 months'], ['1', 'Raised since 2024'], ['all', 'Include other companies']];
export const START = '12';
// We know the month of a round, not the day. Counting this month as the first keeps older rounds out.
export function raisedSince(months, now = Date.now()) {
  const d = new Date(now); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - months + 1)).toISOString().slice(0, 7);
}
const fundedFit = (value) => {
  if (!value || value === 'all') return () => true;
  if (!['3', '6', '12'].includes(value)) return (j) => Boolean(j.f);
  const since = raisedSince(+value); return (j) => (j.f?.month ?? '') >= since;
};
// A role or location can be one value or several. A job has to match any one of them.
const several = (v) => [v ?? []].flat().filter(Boolean);
const filter = (jobs, q, funded = fundedFit(q.funded), roles = several(q.role), places = several(q.city)) => jobs.filter((j) => (!roles.length || roles.includes(j.r) || roles.includes(groupOf(j.r)))
  && (!places.length || places.some((p) => place(j, p))) && funded(j) && (!q.remote || Boolean(j.n) || j.m === 'Remote') && (!q.direct || j.d) && (!q.few || (j.a != null && j.a <= 25))
  && (!q.fresher || ['Internship', 'Entry level'].includes(j.x)));
// `q.q` is the job title or company a person typed. A whole company name comes first, then exact words in the title,
// then looser titles, then companies whose name starts with those words. Loose company matches only show when nothing else does.
function scan(jobs, q) {
  const left = filter(jobs, q); const title = titleFit(q.q);
  const sort = q.sort === 'funding' ? byFunding : rank;
  if (!title) return { hits: sort(left), sure: true };
  const company = companyFit(q.q);
  const scored = left.map((j) => { const t = title(j.t); const c = company(j.c, j.t); return { j, named: c === 3, tier: c === 3 ? 4 : t === 2 ? 3 : t ? 2 : c === 2 ? 1 : c ? 0 : -1 }; });
  const pick = (...tiers) => sort(scored.filter((s) => tiers.includes(s.tier)).map((s) => s.j));
  // Sorted by funding, the date of the round matters more than how well the words fit.
  const hits = q.sort === 'funding' ? pick(4, 3, 2, 1) : [4, 3, 2, 1].flatMap((n) => pick(n));
  return { hits: hits.length ? hits : pick(0), sure: hits.length > 0, named: scored.some((s) => s.named) };
}
export const search = (jobs, q) => scan(jobs, q).hits;
// A search that finds nothing at recently funded startups tries every funded startup, then every company, instead of showing nothing.
// So does the exact name of a company that is not in the list. `wider` says how far it went: 'older', 'none' or 'name'.
export function searchWide(jobs, q) {
  const steps = [...new Set([q.funded || 'all', '1', 'all'])]; if (steps[0] === 'all') steps.length = 1;
  const got = steps.map((funded) => scan(jobs, { ...q, funded }));
  const at = [(g) => g.named, (g) => g.hits.length && g.sure, (g) => g.hits.length].map((ok) => got.findIndex(ok)).find((i) => i >= 0) ?? 0;
  return { hits: got[at].hits, wider: at === 0 ? null : steps[at] === '1' ? 'older' : got[at].named ? 'name' : 'none' };
}
// Search result descriptions: add each part only while the text stays under 156 characters.
export const fit = (first, ...parts) => parts.filter(Boolean).reduce((s, p) => (s.length + p.length <= 156 ? s + p : s), first);

// A location is a country or an Indian city. Indian jobs carry no country code.
const code = Object.fromEntries(Object.entries(COUNTRIES).map(([k, v]) => [v, k]));
const place = (j, where) => (where === 'India' ? !j.n : code[where] ? j.n === code[where] : !j.n && j.m === where);
export const abroad = (g) => ({ t: g.t, c: g.c, n: g.n, m: `Remote, ${COUNTRIES[g.n]}`, r: isProduct(g.t) ? 'Product management' : aiRole(g.t),
  p: g.p, x: g.x, pay: g.pay, ...(g.seen && { seen: g.seen }), u: g.u, src: 'Indeed', d: g.a ? { url: g.a, label: 'Careers page' } : null });
