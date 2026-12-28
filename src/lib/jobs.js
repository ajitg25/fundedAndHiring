// Shared by the page build and the browser, so both rank and describe jobs the same way.
import { COUNTRIES } from './countries.js';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const month = (m) => (m ? `${MONTHS[+m.slice(5, 7) - 1] ?? ''} ${m.slice(0, 4)}`.trim() : '');
export const money = (n) => (n >= 1e9 ? `$${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : `$${Math.round(n / 1e3)}K`);
export const count = (n, word) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`;
export const applicants = (n) => (n <= 25 ? '25 or fewer applicants' : `${n} applicants`);
export const posted = (d) => `Posted ${+d.slice(8, 10)} ${MONTHS[+d.slice(5, 7) - 1]}`;
export const raised = (f) => (f.usd ? `Raised ${money(f.usd)}, ${month(f.month)}` : `Funded ${month(f.month)}`);

const age = (d) => Math.max(0, Math.floor((Date.now() - Date.parse(d)) / 864e5));
const score = (j) => (j.f ? 40 : 0) + Math.max(0, 30 - age(j.p)) + (j.a == null ? 5 : Math.max(0, 30 - j.a / 4));

// Funded startups first. Each company's best job before its second, so nobody fills the list.
export function rank(list) {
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
export const search = (jobs, q) => rank(jobs.filter((j) => (!q.role || j.r === q.role) && (!q.city || place(j, q.city))
  && (!q.funded || j.f) && (!q.remote || Boolean(j.n) || j.m === 'Remote') && (!q.direct || j.d) && (!q.few || (j.a != null && j.a <= 25))
  && (!q.fresher || ['Internship', 'Entry level'].includes(j.x))));
// Search result descriptions: add each part only while the text stays under 156 characters.
export const fit = (first, ...parts) => parts.filter(Boolean).reduce((s, p) => (s.length + p.length <= 156 ? s + p : s), first);

// A location is a country or an Indian city. Indian jobs carry no country code.
const code = Object.fromEntries(Object.entries(COUNTRIES).map(([k, v]) => [v, k]));
const place = (j, where) => (where === 'India' ? !j.n : code[where] ? j.n === code[where] : !j.n && j.m === where);
const ROLE = [[/computer vision/i, 'Computer vision'], [/mlops|ml ops|ai platform/i, 'MLOps and AI platform'], [/architect/i, 'AI architect'],
  [/research|applied scientist/i, 'Research and applied scientist'], [/data scien/i, 'Data scientist'], [/annotat|trainer|rater|tutor/i, 'AI training and annotation'],
  [/llm|genai|gen ai|generative|agent/i, 'GenAI, LLM and agents'], [/analyst|analytics|data engineer/i, 'Data and analytics'],
  [/consult|product|sales|solutions/i, 'AI product, consulting and sales']];
export const abroad = (g) => ({ t: g.t, c: g.c, n: g.n, m: `Remote, ${COUNTRIES[g.n]}`, r: ROLE.find(([re]) => re.test(g.t))?.[1] ?? 'ML and AI engineer',
  p: g.p, x: g.x, pay: g.pay, u: g.u, src: 'Indeed', d: g.a ? { url: g.a, label: 'Careers page' } : null });
