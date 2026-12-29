// A plain summary of the site for AI assistants and crawlers.
import { faq, homeAnswers } from '../lib/answers.js';
import { ROLES } from '../lib/catalog.js';
import { COUNTRIES } from '../lib/countries.js';
import { everywhere, listed, lists, site as data, updated } from '../lib/data.js';
import { count, money, month } from '../lib/jobs.js';
export const GET = ({ site }) => {
  const link = (path, name, about) => `- [${name}](${new URL(path, site)}): ${about}`;
  const answers = faq(homeAnswers({ total: everywhere.length, funded: everywhere.filter((j) => j.f).length, countries: ['India', ...Object.values(COUNTRIES)].sort(), updated }));
  const newest = data.cheques.slice(0, 20); const roles = lists.filter((p) => ROLES.some((r) => r.slug === p.slug) && listed(p));
  const n = (v) => v.toLocaleString('en-US');
  return new Response([
    '# Funded & Hiring', '',
    '> Open roles at startups that raised money since 2024, plus tech, product and AI jobs at other companies. Free, no login.', '',
    'Coverage today: funding data and most jobs are for India, plus remote AI jobs in 8 more countries.', '',
    `Data updated ${data.updated.slice(0, 10)}: ${n(everywhere.length)} open jobs, ${n(data.cheques.length)} funded startups hiring. Job and funding data is powered by Mindcase and refreshed daily.`, '',
    '## Pages', '',
    link('/jobs', 'Jobs', 'startup, tech, product and AI jobs, filtered by role and location'),
    link('/startups', 'Startups', 'funded startups hiring now'),
    link('/money', 'Money', 'funding rounds by sector'),
    link('/investors', 'Investors', 'active investors'),
    link('/yc', 'YC', 'Y Combinator companies by batch, from 2020 onwards'),
    link('/launch', 'Launch', 'places to submit a product'),
    link('/reddit-hot-jobs', 'Reddit threads', 'popular Reddit threads on jobs and hiring'),
    link('/about', 'How it works', 'sources, matching and what can be missed'),
    '', '## Newest funded startups hiring', '',
    ...newest.map((c) => link(`/startups/${c.id}`, c.name, `${c.usd ? `raised ${money(c.usd)}` : 'raised an undisclosed amount'} in ${month(c.month)}, ${count(c.jobs.length, 'open job')}`)),
    '', '## Jobs by role', '', ...roles.map((p) => link(`/jobs/${p.slug}`, p.title, count(p.hits.length, 'open job'))),
    '', '## Common questions', '', ...answers.flatMap((x) => [`### ${x.name}`, '', x.acceptedAnswer.text, '']),
  ].join('\n') + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
