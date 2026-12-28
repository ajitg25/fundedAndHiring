// Every open role at funded startups, from LinkedIn. Paid, so it shares a monthly spending limit with tech-jobs.mjs.
// One of 7 groups of startups is checked each day, so each startup is checked weekly. `--all` checks every group that was never checked.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { budget } from './budget.mjs';
import { domainKey, linkedinKey, matchJobs } from './match.mjs';
import { apiKey, download } from './refresh.mjs';

const TITLES = 'engineer OR developer OR manager OR lead OR associate OR executive OR analyst OR designer OR specialist OR intern';
const ROWS = 50; const PRICE = 0.001 + ROWS * 0.001; const PER_SEARCH = 10; const AT_ONCE = 12; const DAYS = 30;
const JOBS_FILE = new URL('../src/data/startup-jobs.json', import.meta.url); const SPEND_FILE = new URL('../src/data/jobs-spend.json', import.meta.url);
const GROUPS = [0, 1, 2, 3, 4, 5, 6];
const safe = (u) => (/^https:\/\//.test(u ?? '') ? u : null);

export const group = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 7;
export const windowFor = (last, today) => (last && (Date.parse(today) - Date.parse(last)) / 864e5 <= 7 ? 'week' : 'month');
export function nextGroups(checks, today, all = false) {
  if (all) return GROUPS.filter((g) => !checks[g]);
  if (Object.values(checks).includes(today)) return [];
  return [...GROUPS].sort((a, b) => (checks[a] ?? '').localeCompare(checks[b] ?? '') || a - b).slice(0, 1);
}
const keyed = (startups) => startups.map((s) => ({ id: s.companyId, linkedin_key: linkedinKey(s.companyLinkedin), domain_key: domainKey(s.website) }));
// Keeps only jobs whose LinkedIn page or website belongs to a funded startup, without descriptions or recruiter details.
export function keep(rows, startups) {
  const jobs = rows.filter((r) => r.jobTitle && r.companyName && safe(r.jobUrl))
    .map((r) => ({ ...r, linkedin_key: linkedinKey(r.companyUrl), domain_key: domainKey(r.companyWebsite) }));
  return matchJobs(jobs, keyed(startups)).filter((j) => j.startup_id).map((j) => ({
    jobTitle: j.jobTitle.trim(), companyName: j.companyName.trim(), companyUrl: j.companyUrl ?? null, companyWebsite: j.companyWebsite ?? null, jobUrl: j.jobUrl, applyUrl: safe(j.applyUrl),
    city: j.city ?? null, workplaceType: j.workplaceType ?? null, experienceLevel: j.experienceLevel ?? null, applicants: j.applicants ?? null, postedAt: j.posted ?? null, expiresAt: j.expires ?? null,
  }));
}
export function merge(old, fresh, now) {
  const oldest = new Date(now - DAYS * 864e5).toISOString(); const jobs = new Map([...old, ...fresh].map((j) => [j.jobUrl, j]));
  return [...jobs.values()].filter((j) => j.postedAt >= oldest && (!j.expiresAt || j.expiresAt > now.toISOString())).sort((a, b) => b.postedAt.localeCompare(a.postedAt));
}

async function main() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const startups = JSON.parse(readFileSync(new URL('../data/startups.json', import.meta.url), 'utf8'));
  const saved = JSON.parse(readFileSync(JOBS_FILE, 'utf8')); const money = budget(SPEND_FILE, { today });
  const due = nextGroups(saved.checks, today, process.argv.includes('--all'));
  if (!due.length) return console.log('Startup jobs skipped: already checked today');
  const key = await apiKey();
  for (const g of due) {
    const pool = startups.filter((s) => linkedinKey(s.companyLinkedin) && group(s.companyId) === g).sort((a, b) => a.companyId.localeCompare(b.companyId));
    const queue = Array.from({ length: Math.ceil(pool.length / PER_SEARCH) }, (_, i) => [i, pool.slice(i * PER_SEARCH, (i + 1) * PER_SEARCH)]);
    const total = queue.length; const range = windowFor(saved.checks[g], today); const rows = []; let worked = 0; let full = 0; let stopped = false;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (queue.length && !stopped) {
        const [i, batch, again] = queue.shift();
        try {
          const got = await money.pay('startups', PRICE, () => download(key, ['linkedin/jobs', { jobTitles: TITLES, locations: 'India', company: batch.map((s) => s.company), postedLimit: range, maxResults: ROWS }], { paid: PRICE, id: `startup-jobs-${today}-${g}-${i}` }));
          if (!got) { stopped = true; break; }
          worked += 1; rows.push(...got.rows); if (got.rows.length >= ROWS) full += 1;
        } catch (e) {
          console.log(`Group ${g}, search ${i} failed${again ? ' twice' : ''}: ${e.message}`);
          // One more try at the end. The request id is the same, so it can never be bought twice.
          if (!again) queue.push([i, batch, true]);
        }
      }
    }));
    const fresh = keep(rows, startups);
    saved.jobs = merge(saved.jobs, fresh, new Date());
    // A group with too many failed searches stays first in line for the next run.
    if (worked >= total * 0.8) saved.checks[g] = today;
    writeFileSync(JOBS_FILE, `${JSON.stringify(saved)}\n`);
    console.log(`Group ${g}: ${pool.length} startups, past ${range}, ${worked} of ${total} searches worked, ${full} were full. ${rows.length} jobs, ${fresh.length} matched. Total ${saved.jobs.length}. Spent $${money.spent().toFixed(2)} of $${money.limit} this month`);
    if (stopped) return console.log('Startup jobs stopped: the monthly limit is reached');
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
