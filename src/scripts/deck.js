import { count, money, month } from '../lib/jobs.js';
import { used } from './badge.js';
import { $, applyLinks, el, share } from './ui.js';
const cheques = JSON.parse($('#cheque-data').textContent);
const card = $('.cheque'); let at = 0;
function draw() {
  const c = cheques[at]; const set = (k, v) => { $(`[data-${k}]`, card).textContent = v; };
  set('no', `No. ${String(at + 1).padStart(3, '0')} of ${String(cheques.length).padStart(3, '0')}`);
  set('date', month(c.month)); set('name', c.name); set('amount', c.usd ? money(c.usd) : 'Undisclosed');
  $('[data-amount]', card).classList.toggle('small', !c.usd);
  set('memo', [c.stage, c.sector].filter(Boolean).join(', ') || 'Funding round');
  set('signed', c.investors.slice(0, 2).join(' & ') || 'Investors not listed'); set('stamp', `${count(c.jobs.length, 'AI job')} open`);
  $('#open-startup').href = `/startups/${c.id}`;
  $('#cheque-jobs').replaceChildren(...c.jobs.slice(0, 3).map((j) => {
    const li = el('li'); const text = el('div'); text.append(el('span', 'job-t', j.title), el('span', 'job-m', j.city ?? 'India'));
    li.append(text, applyLinks(j.direct, j.linkedin, j.title)); return li;
  }));
}
function go(step) {
  at = (at + step + cheques.length) % cheques.length; draw(); used();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    card.animate([{ transform: `translateX(${step * 36}px) rotate(${step * 1.5}deg)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
}
$('#next').onclick = () => go(1); $('#prev').onclick = () => go(-1);
let x0 = null;
card.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
card.addEventListener('pointerup', (e) => { if (x0 != null && Math.abs(e.clientX - x0) > 50) go(e.clientX < x0 ? 1 : -1); x0 = null; });
$('#share-cheque').onclick = (e) => { const c = cheques[at]; share(e.currentTarget, { text: c.share, url: `${location.origin}/startups/${c.id}` }); };
