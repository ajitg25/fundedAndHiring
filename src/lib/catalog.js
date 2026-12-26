export const SITE_NAME = 'Funded & Hiring';
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const ROLES = [
  ['ML and AI engineer', 'AI and ML engineer jobs'], ['GenAI, LLM and agents', 'GenAI and LLM jobs'],
  ['Data scientist', 'Data scientist jobs'], ['Data and analytics', 'Data and analytics jobs'],
  ['AI product, consulting and sales', 'AI product and consulting jobs'], ['AI architect', 'AI architect jobs'],
  ['MLOps and AI platform', 'MLOps jobs'], ['Computer vision', 'Computer vision jobs'],
  ['Research and applied scientist', 'AI research scientist jobs'], ['AI training and annotation', 'AI training and annotation jobs'],
].map(([name, title]) => ({ kind: 'role', name, title: `${title} in India`, short: title, slug: slug(title) }));
export const CITIES = ['Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Chennai', 'Delhi NCR', 'Kolkata', 'Ahmedabad', 'Kochi', 'Indore', 'Remote']
  .map((name) => ({ kind: 'city', name, short: name, title: name === 'Remote' ? 'Remote AI jobs in India' : `AI jobs in ${name}`, slug: slug(name === 'Remote' ? 'remote-ai-jobs' : `ai-jobs-in-${name}`) }));
export const X_HANDLE = 'unfiltered_ajit';
export const X_URL = `https://x.com/${X_HANDLE}`;
export const DATA_URL = 'https://mindcase.co';
export const REPO_URL = 'https://github.com/ajitg25/fundedAndHiring';
// City and role together, such as "Data scientist jobs in Pune".
export const COMBOS = ROLES.flatMap((r) => CITIES.map((c) => ({
  kind: 'both', role: r.name, city: c.name, name: `${r.short}, ${c.short}`,
  title: c.name === 'Remote' ? `Remote ${r.short} in India` : `${r.short} in ${c.name}`,
  slug: c.name === 'Remote' ? `remote-${r.slug}` : `${r.slug}-in-${slug(c.name)}`,
})));
