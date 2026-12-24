// Daily refresh. Downloads the free datasets, checks them, then rebuilds the site's data files.
// The API key comes from DATA_API_KEY, or from ~/.mindcase_key when run by hand.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { dropEmails } from './extras.mjs';

const SETS = {
  jobs: ['ai-jobs/india', { companyTypes: ['Startups (under 200 staff)', 'Product and tech companies'], maxResults: 0 }, ['jobUrl', 'jobTitle', 'companyName']],
  startups: ['india-funding/companies', { status: 'live', lastRoundFrom: '2024-01' }, ['companyId', 'company']],
  rounds: ['india-funding/rounds', { fromDate: '2026-01' }, ['companyId', 'company', 'date']],
};
// These have their own pages. If one fails, that page keeps its old data and the rest still updates.
const EXTRAS = {
  yc: ['ycombinator/founders-dataset', {}, ['companyUrl', 'currentCompany', 'companyBatchName']],
  directories: ['startups/directories-dataset', {}, ['name', 'domain']],
};
const BASE = process.env.DATA_API_BASE || 'https://api.mindcase.co';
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

export async function apiKey() {
  const key = process.env.DATA_API_KEY || (await readFile(`${homedir()}/.mindcase_key`, 'utf8').catch(() => '')).trim();
  if (!key) throw new Error('Set DATA_API_KEY first');
  return key;
}

// `paid` is the most a run may cost. Every other dataset must stay free.
export async function download(key, [path, params], { paid = 0, id: requestId = randomUUID() } = {}) {
  const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' };
  let job = await request(`${BASE}/v1/data/${path}/run?wait=true`, {
    method: 'POST', headers: { ...headers, 'idempotency-key': requestId }, body: JSON.stringify({ params }),
  });
  const id = job.job_id;
  for (let i = 0; job.status !== 'completed'; i += 1) {
    if (job.status === 'failed' || job.status === 'cancelled' || i === 60) throw new Error(`${path} ended as ${job.status}`);
    await wait(2000);
    job = await request(`${BASE}/v1/jobs/${id}/results`, { headers });
  }
  const usd = job.usd_charged ?? paid;
  if (usd > paid + 1e-9) throw new Error(`${path} charged $${usd}, expected at most $${paid}`);
  if (!job.row_count) return { usd, rows: [] };
  return { usd, rows: await request(`${BASE}/v1/jobs/${id}/download?format=json`, { headers }) };
}

async function main() {
  const key = await apiKey();
  const before = JSON.parse(await readFile(COUNTS, 'utf8').catch(() => '{}'));
  const fetchAll = async (sets) => Object.fromEntries(await Promise.all(Object.entries(sets).map(async ([name, set]) => [name, (await download(key, set)).rows])));
  const extra = Promise.all(Object.entries(EXTRAS).map(async ([name, set]) => {
    try {
      const { rows } = await download(key, set); const bad = problem(name, rows, set[2], before[name]);
      if (bad) throw new Error(bad);
      return [name, dropEmails(rows)];
    } catch (e) { console.log(`Kept the old ${name} page: ${e.message}`); return null; }
  }));
  const got = await fetchAll(SETS);
  const problems = Object.entries(SETS).map(([name, set]) => problem(name, got[name], set[2], before[name])).filter(Boolean);
  if (problems.length) throw new Error(`Kept the old data. ${problems.join('; ')}`);
  Object.assign(got, Object.fromEntries((await extra).filter(Boolean)));
  const counts = { ...before, ...Object.fromEntries(Object.entries(got).map(([name, rows]) => [name, rows.length])) };
  await mkdir(new URL('../data/', import.meta.url), { recursive: true });
  for (const [name, rows] of Object.entries(got)) await writeFile(new URL(`../data/${name}.json`, import.meta.url), JSON.stringify(rows));
  await import('./site-data.mjs');
  await writeFile(COUNTS, `${JSON.stringify(counts)}\n`);
  console.log('refreshed', counts);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
