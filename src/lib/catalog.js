import { groupOf } from './roles.js';
export const SITE_NAME = 'Funded & Hiring';
// Other names Google may show, best first. Without our own address last, it can fall back to the host's name: "Cloudflare".
export const SITE_ALSO = ['Funded and Hiring', 'fundedandhiring.pages.dev'];
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Product managers have their own role now, and AI jobs that are not engineering go here. The old name stays in links, only the label changes.
const LABELS = { 'AI product, consulting and sales': 'AI specialists, consulting and sales' };
export const ROLES = [
  ['ML and AI engineer', 'AI and ML engineer jobs'], ['GenAI, LLM and agents', 'GenAI and LLM jobs'],
  ['Data scientist', 'Data scientist jobs'], ['Data and analytics', 'Data and analytics jobs'],
  ['AI product, consulting and sales', 'AI product and consulting jobs'], ['AI architect', 'AI architect jobs'],
  ['MLOps and AI platform', 'MLOps jobs'], ['Computer vision', 'Computer vision jobs'],
  ['Research and applied scientist', 'AI research scientist jobs'], ['AI training and annotation', 'AI training and annotation jobs'],
  ['Product management', 'Product manager jobs'], ['Software engineer', 'Software engineer jobs'], ['Frontend and full stack', 'Frontend and full stack jobs'],
  ['Mobile', 'Mobile developer jobs'], ['DevOps and cloud', 'DevOps and cloud jobs'], ['QA and testing', 'QA and testing jobs'],
  ['Security', 'Cyber security jobs'], ['Design', 'Design jobs'], ['Hardware and manufacturing', 'Hardware and manufacturing jobs'],
  // These only come from funded startups, so the titles say so.
  ['Sales and business development', 'Startup sales jobs'], ['Marketing and growth', 'Startup marketing jobs'], ['Customer success', 'Startup customer success jobs'],
  ['Operations', 'Startup operations jobs'], ['HR and recruiting', 'Startup HR jobs'], ['Finance and legal', 'Startup finance and legal jobs'], ['Other', 'Other startup jobs'],
].map(([name, title]) => ({ kind: 'role', name, group: groupOf(name), title, short: title, slug: slug(title) }));
export const CITIES = ['Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Chennai', 'Delhi NCR', 'Kolkata', 'Ahmedabad', 'Kochi', 'Indore', 'Remote']
  .map((name) => ({ kind: 'city', name, short: name, title: name === 'Remote' ? 'Remote AI jobs' : `AI jobs in ${name}`, slug: slug(name === 'Remote' ? 'remote-ai-jobs' : `ai-jobs-in-${name}`) }));
export const DATA_URL = 'https://mindcase.co';
export const REPO_URL = 'https://github.com/ajitg25/fundedAndHiring';
// Feature requests come in as direct messages here.
export const X_URL = 'https://x.com/unfiltered_ajit';
export const COFFEE_URL = 'https://buymeacoffee.com/ajit_gupta';
export const roleLabel = (name) => LABELS[name] ?? name;
// City and role together, such as "Data scientist jobs in Pune".
export const COMBOS = ROLES.flatMap((r) => CITIES.map((c) => ({
  kind: 'both', role: r.name, city: c.name, name: `${r.short}, ${c.short}`,
  title: c.name === 'Remote' ? `Remote ${r.short}` : `${r.short} in ${c.name}`,
  slug: c.name === 'Remote' ? `remote-${r.slug}` : `${r.slug}-in-${slug(c.name)}`,
})));
