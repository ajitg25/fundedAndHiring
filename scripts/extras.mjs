// YC companies and launch directories, cut down to what the pages show.
import { domainKey, linkedinKey } from './match.mjs';
import { slug } from '../src/lib/catalog.js';

const web = (v) => { try { const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return u.hostname.includes('.') ? u.href : null; } catch { return null; } };

// Founder emails are dropped here, before anything is written to disk.
export const dropEmails = (rows) => rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !/mail/i.test(k))));

// The source has one row per founder. This returns one row per company, with its open AI jobs in India.
export function ycCompanies(founders, jobs) {
  const open = new Map();
  const add = (key, j) => { if (key) open.set(key, (open.get(key) ?? new Set()).add(j)); };
  for (const j of jobs) { add(j.linkedin_key && `l:${j.linkedin_key}`, j); add(j.domain_key && `d:${j.domain_key}`, j); }
  const out = new Map();
  for (const f of founders) {
    if (!f.companyUrl || !f.currentCompany || !f.companyBatchName || out.has(f.companyUrl)) continue;
    const l = linkedinKey(f.companyLinkedinUrl); const d = domainKey(f.companyWebsite);
    const hits = [...new Set([...(open.get(`l:${l}`) ?? []), ...(open.get(`d:${d}`) ?? [])])];
    out.set(f.companyUrl, {
      name: f.currentCompany, about: f.companyOneLiner || null, batch: f.companyBatchName, place: f.companyLocation || null, india: f.companyCountry === 'IN',
      field: f.ycParentIndustries?.[0] ?? null, status: f.companyYcdcStatus, url: web(f.companyWebsite) ?? f.companyUrl, yc: f.companyUrl,
      ...(hits.length && { jobs: hits.map((j) => ({ title: j.jobTitle, city: j.metro, linkedin: j.jobUrl, direct: j.direct })) }),
    });
  }
  return [...out.values()];
}

export const KINDS = {
  'launch platform': 'Launch platforms', 'AI tool directory': 'AI tool directories', 'SaaS directory': 'SaaS directories',
  'MCP directory': 'MCP directories', 'startup database': 'Startup databases', 'review site': 'Software review sites',
};
export function cost(v) {
  const t = (v ?? '').toLowerCase(); const price = t.match(/\$[\d.,]*\d/)?.[0];
  if (t === 'free') return 'Free';
  if (/freemium|free tier/.test(t)) return price ? `Free, or ${price}` : 'Free option';
  return price ?? (t.startsWith('paid') ? 'Paid' : null);
}
const SUBMIT = /submit|add|launch|new|list|post|publish|vendor|contribut|sign|regist|claim|create|partner/i;
const submitPage = (v) => { const u = web(v) && new URL(web(v)); return u && SUBMIT.test(u.pathname + u.search); };
export function directories(rows) {
  const seen = new Set();
  // Only real submit pages count, so a site's plain home page is left out.
  // Some rows carry the traffic of a much bigger parent site, which would be misleading.
  const good = rows.filter((r) => KINDS[r.category] && r.metricsFor === 'this site' && r.monthlyVisits >= 1000 && submitPage(r.submitUrl))
    .sort((a, b) => b.monthlyVisits - a.monthlyVisits).filter((r) => !seen.has(r.domain) && seen.add(r.domain));
  return Object.entries(KINDS).map(([key, name]) => ({
    name, slug: slug(name),
    list: good.filter((r) => r.category === key).slice(0, 60).map((r) => ({ name: r.name, domain: r.domain, url: web(r.submitUrl), visits: r.monthlyVisits, rating: r.domainRating, cost: cost(r.costToList), dofollow: r.dofollow === 'yes', month: r.trafficMonth })),
  }));
}
