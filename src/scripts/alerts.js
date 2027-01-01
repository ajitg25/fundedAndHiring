import { $ } from './ui.js';
const box = $('#alerts'); const form = $('#alerts-form'); const say = $('#alerts-say'); const send = $('[type=submit]', form); const email = form.elements.email;
const roles = [...form.querySelectorAll('[name=roles]')]; const most = +$('.roles', form).dataset.most;
const chosen = () => roles.filter((r) => r.checked).map((r) => r.value);
const tell = (text, bad = false) => { say.textContent = text; say.classList.toggle('bad', bad); };
function count() {
  const n = chosen().length; $('#alerts-count').textContent = n ? `(${n} of ${most})` : `(choose up to ${most})`;
  for (const r of roles) r.disabled = !r.checked && n >= most;
}
const open = () => {
  // Start with the roles they are already looking at.
  if (!chosen().length) { const now = [...document.querySelectorAll('#finder [name=role]:checked')].map((r) => r.value); for (const r of roles.filter((r) => now.includes(r.dataset.role)).slice(0, most)) r.checked = true; }
  count(); box.showModal(); email.focus();
  const first = roles.find((r) => r.checked); if (first) first.closest('.roles').scrollTop = first.closest('label').offsetTop - 40;
};
for (const b of document.querySelectorAll('[data-news]')) b.addEventListener('click', open);
// The reminder shows once the banner has scrolled away. It stays away for people who closed it or subscribed.
const float = $('#news-float'); const store = { get: () => { try { return localStorage.getItem('fh_news'); } catch { return null; } }, set: () => { try { localStorage.setItem('fh_news', '1'); } catch { /* private window */ } } };
let quiet = Boolean(store.get()); const hush = () => { quiet = true; float.hidden = true; store.set(); };
new IntersectionObserver(([e]) => { float.hidden = quiet || e.isIntersecting || e.boundingClientRect.top > 0; }).observe($('#news'));
$('#news-hide').addEventListener('click', hush);
// The count stays hidden if it cannot be loaded.
fetch('/api/subscribers').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d?.subscribers) return; const n = $('#news-count'); n.textContent = `${d.subscribers.toLocaleString('en-US')} subscriber${d.subscribers === 1 ? '' : 's'}`; n.hidden = false;
}).catch(() => {});
$('#alerts-close').addEventListener('click', () => box.close());
// A tap outside the box closes it.
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
form.addEventListener('input', () => { tell(''); count(); });
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!email.checkValidity()) { tell('Enter your email address, like name@example.com.', true); email.focus(); return; }
  if (!chosen().length) { tell('Choose at least one role.', true); roles[0].focus(); return; }
  send.disabled = true; tell('Sending...');
  try {
    const r = await fetch('/api/subscribe', { method: 'POST', body: JSON.stringify({ email: email.value, often: form.elements.often.value, roles: chosen(), list: location.search.length <= 300 ? location.search.slice(1) : '' }) });
    const { message } = await r.json(); tell(message, !r.ok);
    if (r.ok) { $('.ask', form).hidden = true; send.hidden = true; hush(); }
  } catch { tell('That did not work. Check your connection and try again.', true); }
  send.disabled = false;
});
