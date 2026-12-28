import { readFileSync } from 'node:fs';
import { CITIES, COMBOS, ROLES, slug } from './catalog.js';
import { abroad, rank, search } from './jobs.js';
const read = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, 'utf8'));
export const jobs = read('jobs');
// `jobs` is AI jobs in India. `india` adds every other role at funded startups, and tech jobs at other companies.
export const india = [...jobs, ...read('more')];
// The home and jobs pages list every country. City, role and company pages are about India only.
export const everywhere = [...india, ...read('global').jobs.map(abroad)];
export const site = read('site');
export const funding = JSON.parse(readFileSync('src/data/funding.json', 'utf8'));
const own = (n) => JSON.parse(readFileSync(`src/data/${n}.json`, 'utf8'));
// Every page published so far, kept by scripts/pages.mjs.
export const record = own('pages');
// A published page needs fewer jobs to stay than a new page needs to start, so its address keeps working when a few jobs close.
export const stays = (known, n, start, least) => n >= (known ? least : start);
// Startups that had a page and have no open jobs right now.
export const quiet = own('quiet');
export const launch = own('launch').filter((k) => k.list.length >= 8);
export const buzz = own('buzz');
const SEASON = { Winter: 0, Spring: 1, Summer: 2, Fall: 3 };
const order = (b) => { const [s, y] = b.split(' '); return +y * 4 + (SEASON[s] ?? 0); };
export const yc = own('yc').filter((c) => c.status !== 'Inactive');
export const batches = Object.values(yc.reduce((o, c) => { (o[c.batch] ??= { name: c.batch, slug: slug(c.batch), list: [] }).list.push(c); return o; }, {})).sort((a, b) => order(b.name) - order(a.name));
export const ycIndia = yc.filter((c) => c.india).sort((a, b) => (b.jobs?.length ?? 0) - (a.jobs?.length ?? 0) || order(b.batch) - order(a.batch));
export const day = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
// City pages are called "AI jobs in ...", so they start on the AI and data roles.
export const query = (p) => (p.kind === 'both' ? { role: p.role, city: p.city } : p.kind === 'city' ? { role: 'AI and data', city: p.name } : { role: p.name });
export const lists = [...CITIES, ...ROLES].map((p) => ({ ...p, hits: search(india, query(p)) }));
// Only pages with enough real listings are built.
export const combos = COMBOS.map((p) => ({ ...p, hits: search(india, query(p)) })).filter((p) => stays(`/jobs/${p.slug}` in record, p.hits.length, 15, 1));
// Lists that are too short stay out of search results.
export const listed = (p) => stays(`/jobs/${p.slug}` in record, p.hits.length, p.kind === 'both' ? 15 : 10, 5);
export const companies = Object.values(jobs.reduce((o, j) => {
  if (j.s || !slug(j.c)) return o;
  (o[slug(j.c)] ??= { name: j.c, slug: slug(j.c), list: [] }).list.push(j); return o;
}, {})).filter((c) => stays(`/companies/${c.slug}` in record, c.list.length, 5, 1)).map(({ list, ...c }) => ({ ...c, hits: rank(list) })).sort((a, b) => b.hits.length - a.hits.length || a.name.localeCompare(b.name));
export const updatedIso = new Date(site.updated).toISOString();
export const updated = new Date(site.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
