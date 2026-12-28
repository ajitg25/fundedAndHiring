import { record } from '../lib/data.js'; import { pages } from '../lib/pages.js';
// Google only trusts dates that are right, so a page we have no date for gets none.
export const GET = ({ site }) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter((p) => p.index).map(({ path }) => `<url><loc>${new URL(path, site)}</loc>${record[path] ? `<lastmod>${record[path].last}</lastmod>` : ''}</url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
