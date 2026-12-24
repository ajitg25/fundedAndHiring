// Daily refresh. Downloads the three free datasets, checks them, then rebuilds the site's data files.
// The API key comes from DATA_API_KEY, or from ~/.mindcase_key when run by hand.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';

const SETS = {
  jobs: ['ai-jobs/india', { companyTypes: ['Startups (under 200 staff)', 'Product and tech companies'], maxResults: 0 }, ['jobUrl', 'jobTitle', 'companyName']],
  startups: ['india-funding/companies', { status: 'live', lastRoundFrom: '2024-01' }, ['companyId', 'company']],
  rounds: ['india-funding/rounds', { fromDate: '2026-01' }, ['companyId', 'company', 'date']],
};
const COUNTS = new URL('../src/data/counts.json', import.meta.url);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Returns the reason to reject a download, or null when it is safe to use.
export function problem(name, rows, fields, before) {
  if (!Array.isArray(rows) || !rows.length) return `${name}: no rows`;
  const broken = rows.filter((r) => fields.some((f) => !r[f])).length;
  if (broken > rows.length * 0.05) return `${name}: ${broken} of ${rows.length} rows miss required fields`;
  if (before && rows.length < before * 0.6) return `${name}: only ${rows.length} rows, was ${before}`;
  return null;
}

async function request(url, options) {
  for (let attempt = 1; ; attempt += 1) {
    let failure;
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(90_000) });
      if (res.ok) return await res.json();
      const body = await res.json().catch(() => ({}));
      failure = new Error(`HTTP ${res.status} ${body.error?.code ?? ''}`.trim());
      if (!body.error?.retryable && res.status < 500) throw Object.assign(failure, { final: true });
    } catch (e) { if (e.final) throw e; failure = e; }
    if (attempt === 4) throw failure;
    await wait(2 ** attempt * 1000);
  }
}

async function download(base, key, [path, params]) {
  const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' };
  let job = await request(`${base}/v1/data/${path}/run?wait=true`, {
    method: 'POST', headers: { ...headers, 'idempotency-key': randomUUID() }, body: JSON.stringify({ params }),
  });
  const id = job.job_id;
  for (let i = 0; job.status !== 'completed'; i += 1) {
    if (job.status === 'failed' || job.status === 'cancelled' || i === 60) throw new Error(`${path} ended as ${job.status}`);
    await wait(2000);
    job = await request(`${base}/v1/jobs/${id}/results`, { headers });
  }
  if (job.usd_charged > 0) throw new Error(`${path} is no longer free: charged $${job.usd_charged}`);
  return request(`${base}/v1/jobs/${id}/download?format=json`, { headers });
}

async function main() {
  const key = process.env.DATA_API_KEY || (await readFile(`${homedir()}/.mindcase_key`, 'utf8').catch(() => '')).trim();
  if (!key) throw new Error('Set DATA_API_KEY first');
  const base = process.env.DATA_API_BASE || 'https://api.mindcase.co';
  const before = JSON.parse(await readFile(COUNTS, 'utf8').catch(() => '{}'));
  const got = Object.fromEntries(await Promise.all(Object.entries(SETS).map(async ([name, set]) => [name, await download(base, key, set)])));
  const problems = Object.entries(SETS).map(([name, set]) => problem(name, got[name], set[2], before[name])).filter(Boolean);
  if (problems.length) throw new Error(`Kept the old data. ${problems.join('; ')}`);
  // The money pages are about 2026, so later rounds stay out of those totals.
  const counts = Object.fromEntries(Object.entries(got).map(([name, rows]) => [name, rows.length]));
  got.rounds = got.rounds.filter((r) => r.date.startsWith('2026'));
  await mkdir(new URL('../data/', import.meta.url), { recursive: true });
  for (const [name, rows] of Object.entries(got)) await writeFile(new URL(`../data/${name}.json`, import.meta.url), JSON.stringify(rows));
  await import('./site-data.mjs');
  await writeFile(COUNTS, `${JSON.stringify(counts)}\n`);
  console.log('refreshed', counts);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
