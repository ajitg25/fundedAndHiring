// Daily tech and product jobs at other companies in India, from Indeed. Paid, so it counts against the shared credits in budget.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { techRole } from '../src/lib/roles.js';
import { budget, elsewhere } from './budget.mjs';
import { apiKey, download } from './refresh.mjs';

const SEARCHES = ['software engineer', 'full stack developer', 'mobile developer', 'devops engineer', 'qa engineer', 'cyber security', 'product manager', 'product designer'];
const DAYS = 14; const ROWS = 200; const PRICE = ROWS * 0.00005;
const JOBS_FILE = new URL('../src/data/tech-jobs.json', import.meta.url); const SPEND_FILE = new URL('../src/data/jobs-spend.json', import.meta.url);
const safe = (u) => (/^https:\/\//.test(u ?? '') ? u : null);
const RECRUITER = /consultan|staffing|recruit|placement|manpower|\bhr\b|talent|\bjobs?\b|career|hiring|\bhire|human resource/i;
const METROS = [[/\bremote\b/i, 'Remote'], [/bengaluru|bangalore/i, 'Bengaluru'], [/hyderabad|secunderabad/i, 'Hyderabad'], [/\bpune\b|pimpri/i, 'Pune'], [/mumbai|\bthane\b/i, 'Mumbai'], [/chennai|ambattur/i, 'Chennai'],
  [/delhi|gurgaon|gurugram|noida|ghaziabad|faridabad|bawana|sonipat/i, 'Delhi NCR'], [/kolkata/i, 'Kolkata'], [/ahmedabad|gandhinagar/i, 'Ahmedabad'], [/\bkochi\b|cochin|ernakulam/i, 'Kochi'], [/indore/i, 'Indore']];
// LinkedIn writes some cities with accents, such as Hyderābād.
export const metroOf = (place) => { const plain = (place ?? '').normalize('NFD').replace(/\p{M}/gu, ''); return METROS.find(([re]) => re.test(plain))?.[1] ?? 'Other'; };
export const usable = (now, before) => now > 0 && now >= before * 0.6;

// In medicine and shops, a "product manager" does marketing. Indeed's occupation tells them apart.
const wrongProduct = (r) => techRole(r.jobTitle) === 'Product management' && r.occupation && r.occupation !== 'Technical Product Managers & Owners';
export function tidyTech(rows) {
  const seen = new Set(); const jobs = [];
  for (const r of rows) {
    const jobTitle = String(r.jobTitle ?? '').trim(); const companyName = String(r.companyName ?? '').trim(); const key = `${companyName}|${jobTitle}`.toLowerCase();
    if (!jobTitle || !companyName || !safe(r.jobUrl) || !techRole(jobTitle) || seen.has(key) || wrongProduct({ ...r, jobTitle })) continue;
    if (RECRUITER.test(companyName) || RECRUITER.test((r.company?.sectors ?? []).join(' '))) continue;
    seen.add(key);
    const apply = safe(r.applyUrl);
    jobs.push({ search: r.search, jobTitle, companyName, jobUrl: r.jobUrl, applyUrl: apply && !/indeed\.com$/i.test(new URL(apply).hostname) ? apply : null, companyWebsite: r.company?.website ?? null,
      metro: metroOf(r.workplaceType === 'Remote' ? 'Remote' : r.fullAddress), pay: r.salaryText || null, postedAt: r.posted ?? null });
  }
  return jobs.sort((a, b) => String(b.postedAt).localeCompare(String(a.postedAt)));
}

// `results` holds the rows of each search, or null when it failed. A failed search keeps its earlier jobs until they are 14 days old.
export function combine(saved, results, today) {
  const oldest = new Date(Date.parse(today) - DAYS * 864e5).toISOString().slice(0, 10);
  const fresh = tidyTech(Object.entries(results).flatMap(([search, rows]) => (rows ?? []).map((r) => ({ ...r, search }))));
  const seen = new Set(fresh.map((j) => j.jobUrl));
  return [...fresh, ...saved.filter((j) => results[j.search] === null && j.postedAt >= oldest && !seen.has(j.jobUrl))];
}

async function main() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const saved = JSON.parse(readFileSync(JOBS_FILE, 'utf8')); const money = budget(SPEND_FILE, { today, others: elsewhere(SPEND_FILE) });
  if (saved.day === today) return console.log('Tech jobs skipped: already fetched today');
  const key = await apiKey();
  const results = Object.fromEntries(await Promise.all(SEARCHES.map(async (keyword) => {
    try {
      const r = await money.pay('tech', PRICE, () => download(key, ['indeed/jobs', { keyword, country: 'IN', fromDays: DAYS, maxItems: ROWS }], { paid: PRICE, id: `tech-jobs-${today}-${keyword.replaceAll(' ', '-')}` }));
      if (!r) console.log(`${keyword} skipped: the credits are used up`);
      return [keyword, r?.rows ?? null];
    } catch (e) { console.log(`${keyword} failed: ${e.cause?.code ?? e.message}`); return [keyword, null]; }
  })));
  const jobs = combine(saved.jobs, results, today);
  console.log(`Tech jobs: ${SEARCHES.map((s) => `${s} ${results[s]?.length ?? 'failed'}`).join(', ')}. Kept ${jobs.length}. Spent $${money.spent().toFixed(2)} of $${money.limit} credits`);
  if (!usable(jobs.length, saved.jobs.length)) throw new Error(`Kept the old tech jobs: only ${jobs.length}, was ${saved.jobs.length}`);
  // The day is only marked as done when every search worked, so a second run can fill the gaps.
  writeFileSync(JOBS_FILE, `${JSON.stringify({ day: Object.values(results).includes(null) ? saved.day : today, jobs })}\n`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
