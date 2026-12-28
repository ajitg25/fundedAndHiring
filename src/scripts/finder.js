import { abroad, applicants, count, posted, raised, search } from '../lib/jobs.js';
import { $, applyLinks, el, share } from './ui.js';
const form = $('#finder'); const results = $('#results'); const status = $('#status'); const more = $('#more');
const STEP = 20; let shown = results.children.length; let all; let run = 0;
const get = (name) => fetch(`/data/${name}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
// If one of the longer lists fails to load, the AI jobs in India still work.
const load = () => (all ??= Promise.all([get('jobs'), get('more').catch(() => []), get('global').then((g) => g.jobs.map(abroad)).catch(() => [])]).then((l) => l.flat()).catch((e) => { all = undefined; throw e; }));
function row(j) {
  const li = el('li', 'row'); const main = el('div', 'row-main'); const company = el('span', 'row-co');
  if (j.s) { const a = el('a', '', j.c); a.href = `/startups/${j.s}`; company.append(a); } else company.append(j.c);
  company.append(`, ${j.m ?? 'India'}`);
  const facts = el('span', 'row-facts');
  if (j.f) facts.append(el('b', 'funded', raised(j.f)));
  if (j.pay) facts.append(el('b', 'funded', j.pay));
  if (j.a != null) facts.append(el('span', j.a <= 25 ? 'few' : '', applicants(j.a)));
  if (j.p) facts.append(el('span', '', posted(j.p)));
  main.append(el('strong', '', j.t), company, facts); li.append(main, applyLinks(j.d, j.u, j.t, j.src)); return li;
}
const query = () => Object.fromEntries([...new FormData(form)].filter(([, v]) => v));
async function find() {
  const mine = ++run; const q = query(); let jobs;
  status.textContent = 'Finding jobs...';
  try { jobs = await load(); } catch { status.textContent = 'Jobs did not load. Check your connection and try again.'; return; }
  if (mine !== run) return;
  const hits = search(jobs, q);
  status.textContent = hits.length ? `${count(hits.length, 'job')}, best matches first` : 'No jobs match all of these. Remove a filter or try another location.';
  results.replaceChildren(...hits.slice(0, shown).map(row)); more.hidden = hits.length <= shown;
  return hits.length;
}
form.addEventListener('change', () => {
  shown = STEP; const p = new URLSearchParams(query());
  history.replaceState(null, '', `${location.pathname}${p.size ? `?${p}` : ''}`);
  window.mindcase?.start(); find().then((n) => { if (n) window.mindcase?.finish(); });
});
form.addEventListener('submit', (e) => e.preventDefault());
more.addEventListener('click', () => { shown += STEP; find(); });
$('#share-jobs').addEventListener('click', (e) => share(e.currentTarget, { text: `Open jobs: ${status.textContent.split(', best')[0]}.`, url: location.href }));
const params = new URLSearchParams(location.search);
if (params.size) {
  for (let [k, v] of params) { if (k === 'city' && v === 'Remote') { form.elements.remote.checked = true; v = 'India'; } const f = form.elements[k]; if (f) f.type === 'checkbox' ? (f.checked = true) : (f.value = v); }
  find();
}
