// Joins the paid job lists: gives each job a role and a city, leaves out repeats, and ties startup jobs to their startup.
import { isProduct, realRole, roleOf } from '../src/lib/roles.js';
import { domainKey, linkedinKey, matchJobs } from './match.mjs';
import { merge } from './startup-jobs.mjs';
import { metroOf } from './tech-jobs.mjs';

// The free AI list files product managers under other roles, and anything with "AI" in its title under engineering.
export const relabel = (j) => (isProduct(j.jobTitle) && j.roleType !== 'AI training and annotation' ? 'Product management' : realRole(j.jobTitle, j.roleType));
const link = (u) => /\/jobs\/view\/(?:.*-)?(\d+)/.exec(u ?? '')?.[1] ?? u;
const name = (j) => `${j.companyName}|${j.jobTitle}`.toLowerCase();

export function moreJobs({ free, startupJobs, techJobs, startups, now }) {
  const links = new Set(free.map((j) => link(j.jobUrl))); const places = new Set(free.map((j) => `${name(j)}|${j.metro}`));
  const atStartups = merge([], startupJobs, new Date(now)).map((j) => ({ ...j, metro: !j.city && j.workplaceType === 'remote' ? 'Remote' : metroOf(j.city), roleType: roleOf(j.jobTitle), linkedin_key: linkedinKey(j.companyUrl), domain_key: domainKey(j.companyWebsite) }))
    .filter((j) => { const key = `${name(j)}|${j.metro}`; return !links.has(link(j.jobUrl)) && !places.has(key) && places.add(key); });
  const names = new Set([...free, ...atStartups].map(name));
  // Indeed has no LinkedIn page to match on, so these are never tied to a startup.
  const elsewhere = techJobs.filter((j) => !names.has(name(j))).map((j) => ({ ...j, roleType: roleOf(j.jobTitle), source: 'Indeed', startup_id: null }));
  return [...matchJobs(atStartups, startups).filter((j) => j.startup_id), ...elsewhere];
}
