import { isLatest } from '../lib/fresh.js';
import { abroad, applicants, count, posted, raised, searchWide } from '../lib/jobs.js';
import { showPicks } from './pick.js';
import { $, applyLinks, el, share } from './ui.js';
const form = $('#finder'); const results = $('#results'); const status = $('#status'); const more = $('#more');
const WIDER = { older: 'No startup that raised that recently matches. Raised since 2024: ', none: 'No funded startups match. From other companies: ', name: 'That company is not on our funded list. From every company: ' };
const STEP = 20; let shown = results.children.length; let all; let run = 0;
const get = (name) => fetch(`/data/${name}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
// If one of the longer lists fails to load, the first one still works.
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
  const title = el('strong', '', j.t); if (isLatest(j)) title.append(' ', el('b', 'latest', 'Latest'));
  main.append(title, company, facts); li.append(main, applyLinks(j.d, j.u, j.t, j.src)); return li;
}
const filled = () => [...new FormData(form)].map(([k, v]) => [k, v.trim()]).filter(([, v]) => v);
const query = () => { const list = filled(); const all = (name) => list.filter(([k]) => k === name).map(([, v]) => v); return { ...Object.fromEntries(list), role: all('role'), city: all('city') }; };
async function find() {
  const mine = ++run; const q = query(); let jobs;
  status.textContent = 'Finding jobs...';
  try { jobs = await load(); } catch { last = undefined; status.textContent = 'Jobs did not load. Check your connection and try again.'; return; }
  if (mine !== run) return;
  const { hits, wider } = searchWide(jobs, q);
  status.textContent = hits.length ? `${WIDER[wider] ?? ''}${count(hits.length, 'job')}, ${q.sort ? 'newest funding' : 'latest'} first` : q.q ? `No jobs match "${q.q}" with these filters. Try fewer words or remove a filter.` : 'No jobs match all of these. Remove a filter or try another location.';
  results.replaceChildren(...hits.slice(0, shown).map(row)); more.hidden = hits.length <= shown;
  return hits.length;
}
const typed = form.elements.q; let wait; let last;
const address = () => String(new URLSearchParams(filled()));
// Leaving the search box fires "change" too. Without a new search the list stays as it is, so a click on a job still lands.
function update() {
  clearTimeout(wait); const now = address(); if (now === last) return;
  last = now; shown = STEP;
  // "funded" is always in the address, so a shared list opens the same way on a page with another default.
  history.replaceState(null, '', `${location.pathname}${now ? `?${now}` : ''}`);
  window.mindcase?.start(); find().then((n) => { if (n) window.mindcase?.finish(); });
}
form.addEventListener('change', update);
typed.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(update, 200); });
typed.addEventListener('focus', () => load().catch(() => {}), { once: true });
// On a phone, Enter closes the keyboard so the results can be seen.
form.addEventListener('submit', (e) => { e.preventDefault(); update(); if (matchMedia('(pointer: coarse)').matches) typed.blur(); });
more.addEventListener('click', () => { shown += STEP; find(); });
$('#share-jobs').addEventListener('click', (e) => share(e.currentTarget, { text: `Open jobs: ${status.textContent.split(': ').pop().replace(/, (latest|newest funding) first$/, '')}.`, url: `${location.origin}${location.pathname}?${address()}` }));
// An address with filters describes the whole form, so a shared link shows the same list on any page.
const params = new URLSearchParams(location.search); const fields = [...form.elements].filter((f) => f.name);
if (fields.some((f) => params.has(f.name))) {
  if (params.get('city') === 'Remote') { params.delete('city'); params.set('remote', '1'); }
  // Links from before funded startups became the default have no "funded" in them and showed every company.
  if (!params.has('funded')) params.set('funded', 'all');
  for (const f of fields) { if (f.type === 'checkbox') f.checked = params.getAll(f.name).includes(f.value); else f.value = params.get(f.name) ?? ''; }
  if (!form.elements.funded.value) form.elements.funded.value = 'all'; if (!form.elements.sort.value) form.elements.sort.value = '';
  showPicks(); find();
}
last = address();
