// Turns the full records into the small files the browser loads.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dropRepeats } from './rounds.mjs';
import { directApply } from './apply.mjs';
import { markNew } from '../src/lib/fresh.js';
import { markRounds } from '../src/lib/mail.js';
import { count, money, month } from '../src/lib/jobs.js';
import { slug } from '../src/lib/catalog.js';
import { directories, ycCompanies } from './extras.mjs';
import { domainKey, linkedinKey, matchJobs } from './match.mjs';
import { moreJobs, relabel } from './more-jobs.mjs';

const read = async (n) => JSON.parse(await readFile(new URL(`../data/${n}.json`, import.meta.url), 'utf8'));
const [rawJobs, rawStartups, everyRound] = await Promise.all([read('jobs'), read('startups'), read('rounds')]);
const { kept, dropped, review } = dropRepeats(everyRound);
// The money pages are about 2026. Later rounds only show in the latest list.
const rawRounds = kept.filter((r) => r.date.startsWith('2026'));
if (dropped.length) console.log('counted once:', dropped.map((d) => d.join(' = ')).join('; '));
if (review.length) console.log('check by hand:', review.map((d) => d.join(' / ')).join('; '));
const ALIASES = { 'artificial intelligence': 'AI', healthcare: 'Health Tech', healthtech: 'Health Tech', 'e-commerce': 'Ecommerce' };
const sectorName = (v) => { const t = v?.trim().replace(/^an? (?=[A-Z])/, ''); return t ? ALIASES[t.toLowerCase()] ?? t : null; };
const stageName = (v) => (v === 'Undisclosed' ? null : v);
const webUrl = (v) => (domainKey(v) ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : null);
const now = new Date().toISOString();
const startups = rawStartups.map((s) => ({ ...s, id: s.companyId, linkedin_key: linkedinKey(s.companyLinkedin), domain_key: domainKey(s.website) }));
const seen = new Set();
const firstOfKind = (j) => {
  const key = [j.companyName, j.jobTitle, j.metro].join('|').toLowerCase();
  return !seen.has(key) && seen.add(key);
};
const newestFirst = [...rawJobs].sort((a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? ''));
const jobs = matchJobs(
  newestFirst.filter((j) => j.jobUrl && (!j.expiresAt || j.expiresAt > now)).filter(firstOfKind)
    .map((j) => ({ ...j, roleType: relabel(j), linkedin_key: linkedinKey(j.companyUrl), domain_key: domainKey(j.companyWebsite) })),
  startups);
// Every other role at funded startups, and tech jobs at other companies. See startup-jobs.mjs and tech-jobs.mjs.
const saved = async (n) => JSON.parse(await readFile(new URL(`../src/data/${n}.json`, import.meta.url), 'utf8')).jobs;
const more = moreJobs({ free: jobs, startupJobs: await saved('startup-jobs'), techJobs: await saved('tech-jobs'), startups, now });
const byId = new Map(startups.map((s) => [s.id, s]));
const open = new Map();
for (const j of [...jobs, ...more]) if (j.startup_id) open.set(j.startup_id, [...(open.get(j.startup_id) ?? []), j]);

const cheque = ([id, list]) => {
  const s = byId.get(id); const backers = [...new Set([...(s.leadInvestors ?? []), ...(s.allInvestors ?? [])])];
  return {
    id, name: s.company, sector: sectorName(s.sector), stage: stageName(s.lastRoundStage), about: s.description, website: webUrl(s.website),
    share: `${s.company} ${s.lastRoundUsd ? `raised ${money(s.lastRoundUsd)}` : 'raised money'} in ${month(s.lastRoundDate)}${list.length ? ` and has ${count(list.length, 'job')} open` : ''}.`,
    usd: s.lastRoundUsd, month: s.lastRoundDate, investors: backers.slice(0, 8),
    facts: { total: s.totalRaisedUsd, rounds: s.rounds, first: s.firstRoundDate, backers },
    jobs: list.map((j) => ({ title: j.jobTitle, city: j.metro, linkedin: j.jobUrl, direct: directApply(j) })),
  };
};
const cheques = [...open].map(cheque).sort((a, b) => (b.month ?? '').localeCompare(a.month ?? '') || (b.usd ?? 0) - (a.usd ?? 0));

// A startup that had a page keeps it when its last job closes, so links to it still work.
const published = Object.keys(JSON.parse(await readFile(new URL('../src/data/pages.json', import.meta.url), 'utf8')));
const quiet = published.filter((p) => p.startsWith('/startups/')).map((p) => p.slice(10)).filter((id) => byId.has(id) && !open.has(id)).map((id) => cheque([id, []]));
await writeFile(new URL('../src/data/quiet.json', import.meta.url), JSON.stringify(quiet));

const totals = {}; const backers = new Map();
for (const r of rawRounds) {
  const sector = sectorName(r.sector);
  if (sector && r.amountUsd) { const t = (totals[sector] ??= { sector, usd: 0, count: 0 }); t.usd += r.amountUsd; t.count += 1; }
  for (const name of new Set([...r.leadInvestors, ...r.investors])) backers.set(name, (backers.get(name) ?? new Set()).add(r.companyId));
}
const slim = (j) => {
  const s = byId.get(j.startup_id);
  return {
    t: j.jobTitle, c: j.companyName, r: j.roleType, m: j.metro, w: j.workplaceType, x: j.experienceLevel,
    a: j.applicants, p: j.postedAt?.slice(0, 10), u: j.jobUrl, d: directApply(j) ?? undefined, ...(j.pay && { pay: j.pay }), ...(j.source && { src: j.source }),
    ...(s && { s: s.id, f: { usd: s.lastRoundUsd, month: s.lastRoundDate } }),
  };
};
const out = new URL('../public/data/', import.meta.url);
await mkdir(out, { recursive: true });
// The files from the last update show which jobs are new today.
const before = (await Promise.all(['jobs', 'more'].map((n) => readFile(new URL(`${n}.json`, out), 'utf8').then(JSON.parse, () => [])))).flat();
for (const [n, list] of [['jobs', jobs], ['more', more]]) await writeFile(new URL(`${n}.json`, out), JSON.stringify(markNew(before, list.map(slim), now)));
const disclosed = rawRounds.filter((r) => r.amountUsd);
await writeFile(new URL('site.json', out), JSON.stringify({
  updated: now, cheques, sectors: Object.values(totals).sort((a, b) => b.usd - a.usd).slice(0, 10),
  totals: { rounds: rawRounds.length, disclosed: disclosed.length, usd: disclosed.reduce((n, r) => n + r.amountUsd, 0) },
  rounds: [...kept].sort((a, b) => b.date.localeCompare(a.date) || (b.amountUsd ?? 0) - (a.amountUsd ?? 0)).slice(0, 40)
    .map((r) => ({ id: r.companyId, name: r.company, sector: sectorName(r.sector), stage: stageName(r.stage), usd: r.amountUsd, month: r.date })),
  investors: [...backers].map(([name, set]) => ({ name, count: set.size })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 15),
}));
// Every 2026 round, grouped for the sector and investor pages.
const brief = (r) => ({ id: r.companyId, name: r.company, sector: sectorName(r.sector), stage: stageName(r.stage), usd: r.amountUsd, month: r.date });
const group = (keys, least) => {
  const o = {};
  for (const r of rawRounds) for (const name of new Set(keys(r))) if (name && slug(name)) (o[slug(name)] ??= { name, slug: slug(name), rounds: [] }).rounds.push(brief(r));
  return Object.values(o).map((g) => ({ ...g, startups: new Set(g.rounds.map((r) => r.id)).size, rounds: g.rounds.sort((a, b) => b.month.localeCompare(a.month) || (b.usd ?? 0) - (a.usd ?? 0)) }))
    .filter((g) => g.startups >= least).sort((a, b) => b.startups - a.startups || a.name.localeCompare(b.name));
};
await writeFile(new URL('../src/data/funding.json', import.meta.url), JSON.stringify({ sectors: group((r) => [sectorName(r.sector)], 10), investors: group((r) => [...r.leadInvestors, ...r.investors], 5) }));
// The emails announce rounds we had not seen before.
const roundsFile = new URL('../src/data/new-rounds.json', import.meta.url);
await writeFile(roundsFile, JSON.stringify(markRounds(await readFile(roundsFile, 'utf8').then(JSON.parse, (e) => { if (e.code === 'ENOENT') return null; throw e; }), kept.map(brief), now)));
console.log({ jobs: jobs.length, more: more.length, cheques: cheques.length });
// Optional datasets: a missing file means today's download failed, so the page keeps its old data.
const extra = (n) => read(n).catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
const save = (n, v) => writeFile(new URL(`../src/data/${n}.json`, import.meta.url), JSON.stringify(v));
const [yc, dirs] = await Promise.all([extra('yc'), extra('directories')]);
if (yc) await save('yc', ycCompanies(yc, jobs.map((j) => ({ ...j, direct: directApply(j) }))));
if (dirs) await save('launch', directories(dirs));
