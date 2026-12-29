// A plain summary of the site for AI assistants and crawlers.
import { everywhere, site as data } from '../lib/data.js';
export const GET = ({ site }) => {
  const link = (path, name, about) => `- [${name}](${new URL(path, site)}): ${about}`;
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
    link('/about', 'How it works', 'sources, matching and what can be missed'),
  ].join('\n') + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
