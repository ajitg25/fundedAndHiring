// Every page we build, with the content its date depends on. Used by the sitemap and by scripts/pages.mjs.
import { readFileSync } from 'node:fs';
import { batches, buzz, combos, companies, everywhere, funding, launch, listed, lists, quiet, site, ycIndia } from './data.js';
const source = (n) => readFileSync(`src/pages/${n}.astro`, 'utf8');
// Order and applicant counts change daily on their own. A list has changed when jobs are added or removed.
const jobs = (list) => list.map((j) => j.u ?? j.linkedin).sort();
const startup = (c) => ({ path: `/startups/${c.id}`, data: [c.name, c.about, c.usd, c.month, c.investors, jobs(c.jobs)], index: c.jobs.length > 0 || Boolean(c.about) });
export const pages = [
  ...['/', '/jobs'].map((path) => ({ path, data: jobs(everywhere) })),
  { path: '/startups', data: site.cheques.map((c) => [c.id, c.usd, c.jobs.length]) },
  { path: '/money', data: [site.totals, site.sectors, site.rounds, site.investors] },
  ...['about', 'contact'].map((n) => ({ path: `/${n}`, data: source(n) })),
  { path: '/companies', data: companies.map((c) => [c.slug, c.hits.length]) },
  { path: '/investors', data: funding.investors.map((i) => [i.slug, i.startups]) },
  { path: '/yc', data: batches.map((b) => [b.slug, b.list.length]) }, { path: '/yc/india', data: ycIndia }, { path: '/launch', data: launch }, { path: '/reddit-hot-jobs', data: buzz },
  ...batches.map((b) => ({ path: `/yc/${b.slug}`, data: b.list })), ...launch.map((k) => ({ path: `/launch/${k.slug}`, data: k })),
  ...[...lists, ...combos].map((p) => ({ path: `/jobs/${p.slug}`, data: jobs(p.hits), index: listed(p) })),
  ...companies.map((c) => ({ path: `/companies/${c.slug}`, data: jobs(c.hits) })),
  ...funding.investors.map((i) => ({ path: `/investors/${i.slug}`, data: i })), ...funding.sectors.map((s) => ({ path: `/sectors/${s.slug}`, data: s })),
  ...[...site.cheques, ...quiet].map(startup),
].map((p) => ({ index: true, ...p }));
