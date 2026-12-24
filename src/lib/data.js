import { readFileSync } from 'node:fs';
import { COMBOS, slug } from './catalog.js';
import { rank, search } from './jobs.js';
const read = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, 'utf8'));
export const jobs = read('jobs');
export const site = read('site');
export const funding = JSON.parse(readFileSync('src/data/funding.json', 'utf8'));
export const query = (p) => (p.kind === 'both' ? { role: p.role, city: p.city } : { [p.kind]: p.name });
// Only pages with enough real listings are built.
export const combos = COMBOS.map((p) => ({ ...p, hits: search(jobs, query(p)) })).filter((p) => p.hits.length >= 15);
export const companies = Object.values(jobs.reduce((o, j) => {
  if (j.s || !slug(j.c)) return o;
  (o[slug(j.c)] ??= { name: j.c, slug: slug(j.c), list: [] }).list.push(j); return o;
}, {})).filter((c) => c.list.length >= 5).map(({ list, ...c }) => ({ ...c, hits: rank(list) })).sort((a, b) => b.hits.length - a.hits.length || a.name.localeCompare(b.name));
export const updated = new Date(site.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
