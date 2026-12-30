// Sorts the Reddit threads, and keeps them within 7 days even when the page was built a while ago.
import './sift.js';
import { isRecent } from '../lib/fresh.js';
import { byTime, byVotes } from '../lib/threads.js';
const list = document.querySelector('.buzz'); const box = document.querySelector('.sift');
const rows = [...list.children].map((li) => ({ li, up: +li.dataset.up, at: li.dataset.at }));
const shown = rows.filter((p) => isRecent(p));
for (const p of rows) if (!isRecent(p)) p.li.remove();
const sort = () => list.append(...shown.sort(box.querySelector('[name=sort]:checked')?.value === 'time' ? byTime : byVotes).map((p) => p.li));
box.addEventListener('change', (e) => { if (e.target.name === 'sort') sort(); });
sort(); box.dispatchEvent(new Event('input'));
