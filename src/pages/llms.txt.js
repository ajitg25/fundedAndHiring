// A plain summary of the site for AI assistants and crawlers.
import { everywhere, site as data } from '../lib/data.js';
export const GET = ({ site }) => {
  const link = (path, name, about) => `- [${name}](${new URL(path, site)}): ${about}`;
  const n = (v) => v.toLocaleString('en-IN');
  return new Response([
    '# Funded & Hiring', '',
    '> Every open role we find at Indian startups that raised money since 2024, plus tech, product and AI jobs at other companies in India and remote AI jobs in 8 more countries. Funding data covers India. Free, no login.', '',
    `Data updated ${data.updated.slice(0, 10)}: ${n(everywhere.length)} open jobs, ${n(data.cheques.length)} funded startups hiring. Job and funding data is powered by Mindcase and refreshed daily.`, '',
    '## Pages', '',
    link('/jobs', 'Jobs', 'startup, tech, product and AI jobs, filtered by role and location'),
    link('/startups', 'Startups', 'funded startups hiring now'),
    link('/money', 'Money', 'funding rounds by sector'),
    link('/investors', 'Investors', 'active investors'),
    link('/yc/india', 'YC in India', 'Y Combinator companies based in India'),
    link('/launch', 'Launch', 'places to submit a product'),
    link('/about', 'How it works', 'sources, matching and what can be missed'),
  ].join('\n') + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
