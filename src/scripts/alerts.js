import { $ } from './ui.js';
const box = $('#alerts'); const form = $('#alerts-form'); const say = $('#alerts-say'); const send = $('[type=submit]', form); const email = form.elements.email;
const roles = [...form.querySelectorAll('[name=roles]')]; const most = +$('.roles', form).dataset.most;
const chosen = () => roles.filter((r) => r.checked).map((r) => r.value);
const tell = (text, bad = false) => { say.textContent = text; say.classList.toggle('bad', bad); };
function count() {
  const n = chosen().length; $('#alerts-count').textContent = n ? `(${n} of ${most})` : `(choose up to ${most})`;
  for (const r of roles) r.disabled = !r.checked && n >= most;
}
$('#alerts-open').addEventListener('click', () => {
  // Start with the role they are already looking at.
  if (!chosen().length) { const now = roles.find((r) => r.dataset.role === $('#finder [name=role]').value); if (now) now.checked = true; }
  count(); box.showModal(); email.focus();
  const first = roles.find((r) => r.checked); if (first) first.closest('.roles').scrollTop = first.closest('label').offsetTop - 40;
});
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
    const r = await fetch('/api/subscribe', { method: 'POST', body: JSON.stringify({ email: email.value, often: form.elements.often.value, roles: chosen(), list: location.search.slice(1) }) });
    const { message } = await r.json(); tell(message, !r.ok);
    if (r.ok) { $('.ask', form).hidden = true; send.hidden = true; }
  } catch { tell('That did not work. Check your connection and try again.', true); }
  send.disabled = false;
});
