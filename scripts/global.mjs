// Daily remote AI jobs outside India. This download is paid, so it counts against the shared credits in budget.mjs.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { markNew } from '../src/lib/fresh.js';
import { blocked, CREDITS, elsewhere, total } from './budget.mjs';
import { apiKey, download } from './refresh.mjs';
import { COUNTRIES } from '../src/lib/countries.js';
import { isAI } from '../src/lib/roles.js';

export { COUNTRIES };
const ROWS = 200; const PRICE = ROWS * 0.00005;
const JOBS_FILE = new URL('../public/data/global.json', import.meta.url); const SPEND_FILE = new URL('../src/data/global-spend.json', import.meta.url);
const link = (u) => (/^https:\/\//.test(u ?? '') ? u : null);

// Keeps AI titles with a safe link, one of each job per company, newest first.
export function tidy(sets) {
  const seen = new Set(); const jobs = [];
  for (const [country, rows] of Object.entries(sets)) for (const r of rows) {
    const t = String(r.jobTitle ?? '').trim(); const c = String(r.companyName ?? '').trim(); const u = link(r.jobUrl);
    const key = `${c}|${t}`.toLowerCase();
    if (!t || !c || !u || !isAI(t) || seen.has(key)) continue;
    seen.add(key);
    const a = link(r.applyUrl);
    jobs.push({ t, c, n: country, u, a: a && !/indeed\.com/i.test(new URL(a).host) ? a : null, pay: r.salaryText || null, p: r.posted || null, x: r.experienceLevel || null });
  }
  return jobs.sort((a, b) => String(b.p).localeCompare(String(a.p)));
}

async function main() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const spend = JSON.parse(await readFile(SPEND_FILE, 'utf8').catch(() => '{}'));
  const codes = Object.keys(COUNTRIES);
  const why = blocked(today, spend, { max: codes.length * PRICE, others: elsewhere(SPEND_FILE) });
  if (why) return console.log(`Global jobs skipped: ${why}`);
  const key = await apiKey();
  // The full price is written down before paying, so a crash can never hide spending.
  const save = (usd) => { spend[today] = +usd.toFixed(4); return writeFile(SPEND_FILE, `${JSON.stringify(spend, null, 1)}\n`); };
  await save(codes.length * PRICE);
  let usd = 0; const sets = {};
  await Promise.all(codes.map(async (code) => {
    try {
      const r = await download(key, ['indeed/jobs', { keyword: 'AI engineer', country: code, remote: 'remote', fromDays: 14, maxItems: ROWS }], { paid: PRICE, id: `global-${today}-${code}` });
      usd += r.usd; sets[code] = r.rows;
    } catch (e) { usd += PRICE; console.log(`${code} failed: ${e.message}`); }
  }));
  await save(usd);
  const jobs = tidy(Object.fromEntries(codes.filter((c) => sets[c]).map((c) => [c, sets[c]])));
  const before = JSON.parse(await readFile(JOBS_FILE, 'utf8').catch(() => '{"jobs":[]}')).jobs; const now = new Date().toISOString();
  if (jobs.length < before.length * 0.6 || !jobs.length) throw new Error(`Kept the old global jobs: only ${jobs.length}, was ${before.length}`);
  await writeFile(JOBS_FILE, `${JSON.stringify({ updated: now, jobs: markNew(before, jobs, now) })}\n`);
  console.log(`Global jobs: ${codes.map((c) => `${c} ${sets[c]?.length ?? 0}`).join(', ')}. Kept ${jobs.length}. Charged $${usd.toFixed(4)}, total $${(elsewhere(SPEND_FILE) + total([spend])).toFixed(2)} of $${CREDITS} credits`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
