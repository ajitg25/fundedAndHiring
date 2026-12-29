// Short questions and answers for job lists and startup pages. Every answer is counted from our own data.
import { roleLabel, slug } from './catalog.js';
import { count, money, month } from './jobs.js';
// "Product manager jobs" becomes "product manager jobs" inside a question. "AI", "GenAI" and "DevOps" stay as they are.
export const soft = (title) => title.replace(/^[A-Z](?=[a-z]+ )/, (l) => l.toLowerCase());
// An answer is a list of plain texts and [text, link] pairs.
const join = (items) => items.flatMap((x, i) => [...(i ? [i === items.length - 1 ? ' and ' : ', '] : []), ...x]);
const link = (text, href) => (href ? [text, href] : text);
const tally = (list, key) => [...list.reduce((m, j) => { const k = key(j); return k ? m.set(k, (m.get(k) ?? 0) + 1) : m; }, new Map())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

const listOf = (split, links) => [...join(split.map(([k, n]) => [link(roleLabel(k), links.get(k)), ` (${n.toLocaleString('en-US')})`])), '.'];
const entryLevel = (hits) => {
  const n = hits.filter((j) => ['Internship', 'Entry level'].includes(j.x)).length;
  return [n ? `Yes. ${n} of the ${hits.length.toLocaleString('en-US')} ${n === 1 ? 'is marked as an internship' : 'are marked as internships'} or entry level. Many listings do not state a level, so check the others too.`
    : 'None are marked as internships or entry level right now. Many listings do not state a level.'];
};
const realCity = (m) => (['Other', 'Remote'].includes(m) ? null : m);
// The next few pages in a list, starting again at the top, so every page gets links from the ones before it.
export const after = (list, item, n) => { const at = list.indexOf(item); return [...list.slice(at + 1), ...list.slice(0, at)].slice(0, n); };

export function jobAnswers(p, hits, { links, companies }) {
  const name = soft(p.title); const out = [];
  const byStartup = new Map(hits.filter((j) => j.s && j.f).map((j) => [j.s, j]));
  const funded = [...byStartup.values()].sort((a, b) => (b.f.month ?? '').localeCompare(a.f.month ?? '') || (b.f.usd ?? 0) - (a.f.usd ?? 0));
  if (funded.length) {
    const more = funded.length - 5;
    out.push({ q: `Which funded startups are hiring for ${name}?`, a: [
      ...join(funded.slice(0, 5).map((j) => [[j.c, `/startups/${j.s}`], ` (${[j.f.usd && money(j.f.usd), month(j.f.month)].filter(Boolean).join(', ')})`])),
      ' raised money most recently.', ...(more > 0 ? [` ${more} more ${more === 1 ? 'is' : 'are'} hiring too.`] : [])] });
  }
  const startup = new Map(hits.filter((j) => j.s).map((j) => [j.c, `/startups/${j.s}`]));
  const page = (c) => startup.get(c) ?? (companies.has(slug(c)) ? `/companies/${slug(c)}` : null);
  const top = tally(hits, (j) => j.c).filter(([, n]) => n > 1).slice(0, 5);
  if (top.length) out.push({ q: `Which companies have the most ${name}?`, a: [...join(top.map(([c, n], i) => [link(c, page(c)), ` (${i ? n : count(n, 'job')})`])), '.'] });
  if (p.kind !== 'both') {
    const city = p.kind === 'city';
    const split = tally(hits, (j) => (city ? (j.r === 'Other' ? null : j.r) : j.n ? null : realCity(j.m))).slice(0, 5);
    if (split.length > 1) out.push({ q: city ? `What kinds of ${name} are open?` : `Which cities have the most ${name}?`,
      a: [...join(split.map(([k, n]) => [link(city ? roleLabel(k) : k, links.get(city ? `${k}|${p.name}` : `${p.name}|${k}`)), ` (${n.toLocaleString('en-US')})`])), '.'] });
  }
  out.push({ q: `Are any ${name} entry level?`, a: entryLevel(hits) });
  return out;
}

export function startupAnswers(c) {
  const { total, rounds, first, backers } = c.facts; const when = month(c.month); const stage = c.stage ? ` (${c.stage})` : '';
  const latest = c.usd ? `${money(c.usd)}${stage} in ${when}` : `in ${when}${stage}, with no amount shared`;
  const cities = [...new Set(c.jobs.map((j) => j.city).filter((m) => m && !['Other', 'Remote'].includes(m)))].slice(0, 5);
  return [
    { q: `How much money has ${c.name} raised?`, a: [!total ? `The amount was not shared. Its latest known round was in ${when}${stage}.`
      : rounds > 1 ? `${money(total)} in disclosed funding across ${rounds} rounds since ${month(first)}. The latest was ${latest}.` : `${money(total)}${stage}, in one known round in ${when}.`] },
    ...(backers.length ? [{ q: `Who invested in ${c.name}?`, a: [...join(backers.map((b) => [b])), '.'] }] : []),
    { q: `Is ${c.name} hiring?`, a: [c.jobs.length ? `Yes. We found ${count(c.jobs.length, 'open job')}${c.jobs.every((j) => j.city === cities[0]) ? `, in ${cities[0]}.` : cities.length ? `. Cities include ${join(cities.map((m) => [m])).join('')}.` : '.'}` : 'We have not found any open jobs right now.'] },
  ];
}

export function investorAnswers(i, { hiring, sectors }) {
  const open = [...new Set(i.rounds.map((r) => r.id))].map((id) => hiring.get(id)).filter(Boolean).sort((a, b) => b.jobs.length - a.jobs.length);
  const split = tally(i.rounds, (r) => r.sector).slice(0, 5); const big = i.rounds.filter((r) => r.usd).sort((a, b) => b.usd - a.usd)[0];
  return [
    ...(open.length ? [{ q: `Which startups backed by ${i.name} are hiring?`, a: [...join(open.map((c) => [[c.name, `/startups/${c.id}`], ` (${count(c.jobs.length, 'job')})`])), '.'] }] : []),
    ...(split.length ? [{ q: `Which sectors did ${i.name} back most in 2026?`, a: listOf(split, sectors) }] : []),
    ...(big ? [{ q: `What was the largest 2026 round ${i.name} joined?`, a: [`${money(big.usd)} for ${big.name}, in ${month(big.month)}. That is the whole round, not only what ${i.name} put in.`] }] : []),
  ];
}

export function companyAnswers(c, { roles, cities }) {
  const where = tally(c.hits, (j) => realCity(j.m)).slice(0, 5); const direct = c.hits.filter((j) => j.d).length; const all = c.hits.length;
  return [
    { q: `Which AI roles are open at ${c.name}?`, a: listOf(tally(c.hits, (j) => j.r).slice(0, 5), roles) },
    ...(where.length ? [{ q: `Where is ${c.name} hiring for AI jobs?`, a: listOf(where, cities) }] : []),
    { q: `How do I apply for a job at ${c.name}?`, a: [direct === all ? 'Every job here has a direct apply link.' : direct ? `${direct} of the ${all} ${direct === 1 ? 'has' : 'have'} a direct apply link. The others open on LinkedIn.` : 'Open the job on LinkedIn and apply there.'] },
    { q: `Are any AI jobs at ${c.name} entry level?`, a: entryLevel(c.hits) },
  ];
}

export function homeAnswers({ total, funded, countries, updated }) {
  return [
    { q: 'What is Funded & Hiring?', a: ['A free job site that matches startups that just raised money with the jobs they have open. It also lists tech, product and AI jobs at other companies.'] },
    { q: 'How many jobs are open right now?', a: [`${count(total, 'job')} on ${updated}. ${funded.toLocaleString('en-US')} of them are at `, ['startups that raised money since 2024', '/startups'], '.'] },
    { q: 'Which countries are the jobs in?', a: [...join(countries.map((c) => [c])), '. Most are in India today, and so are the startups in our funding data. The other countries have remote AI jobs.'] },
    { q: 'How often are the jobs updated?', a: ['Every day. Each funded startup is checked about once a week, so a new job can take a few days to show. ', ['See how it works', '/about'], '.'] },
    { q: 'Do I have to pay or sign up?', a: ["No. There is no login and no fee. You apply on the company's own page, LinkedIn or Indeed, never through us."] },
  ];
}

export function startupsAnswers(cheques, { sectors, updated }) {
  const named = (c, fact) => [[c.name, `/startups/${c.id}`], ` (${fact})`];
  const newest = [...cheques].sort((a, b) => (b.month ?? '').localeCompare(a.month ?? '') || (b.usd ?? 0) - (a.usd ?? 0)).slice(0, 5);
  const busiest = [...cheques].sort((a, b) => b.jobs.length - a.jobs.length || a.name.localeCompare(b.name)).slice(0, 5);
  const split = tally(cheques, (c) => c.sector).slice(0, 5);
  return [
    { q: 'Which startups raised money recently and are hiring?', a: [...join(newest.map((c) => named(c, [c.usd && money(c.usd), month(c.month)].filter(Boolean).join(', ')))), '.'] },
    { q: 'Which funded startups have the most open jobs?', a: [...join(busiest.map((c) => named(c, count(c.jobs.length, 'job')))), '.'] },
    { q: 'Which sectors have the most funded startups hiring?', a: listOf(split, sectors) },
    { q: 'How current is this list?', a: [`It was last updated on ${updated} and is refreshed every day. It covers startups that raised money since 2024.`] },
  ];
}

// These totals only cover startups in India, so every question says so.
export function moneyAnswers({ totals, sectors, investors }, links) {
  const hidden = totals.rounds - totals.disclosed;
  return [
    { q: 'How much money did startups in India raise in 2026?', a: [`${money(totals.usd)} across the ${count(totals.disclosed, 'round')} that shared an amount.${hidden > 0 ? ` ${count(hidden, 'more round')} did not share one.` : ''}`] },
    { q: 'Which startup sectors in India raised the most in 2026?', a: [...join(sectors.slice(0, 5).map((s) => [link(s.sector, links.get(s.sector)), ` (${money(s.usd)})`])), '.'] },
    { q: 'Who were the most active startup investors in India in 2026?', a: [...join(investors.slice(0, 5).map((i) => [[i.name, `/investors/${slug(i.name)}`], ` (${count(i.count, 'startup')})`])), '.'] },
  ];
}

// The same questions for search engines and AI assistants, with links turned into plain text.
export const faq = (list) => list.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.map((x) => (Array.isArray(x) ? x[0] : x)).join('') } }));
