import { CITIES, ROLES } from '../lib/catalog.js'; import { batches, combos, companies, launch, funding, jobs, site as data } from '../lib/data.js'; import { search } from '../lib/jobs.js';
export const GET = ({ site }) => {
  const lists = [...CITIES, ...ROLES].filter((p) => search(jobs, { [p.kind]: p.name }).length >= 10).map((p) => `/jobs/${p.slug}`);
  const paths = ['/', '/jobs', '/startups', '/money', '/about', '/contact', '/companies', '/investors', '/yc', '/yc/india', '/launch', '/buzz', ...batches.map((b) => `/yc/${b.slug}`), ...launch.map((k) => `/launch/${k.slug}`), ...lists, ...combos.map((p) => `/jobs/${p.slug}`), ...companies.map((c) => `/companies/${c.slug}`), ...funding.investors.map((i) => `/investors/${i.slug}`), ...funding.sectors.map((s) => `/sectors/${s.slug}`), ...data.cheques.map((c) => `/startups/${c.id}`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${new URL(p, site)}</loc><lastmod>${data.updated.slice(0, 10)}</lastmod></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
};
