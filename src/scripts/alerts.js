import { $ } from './ui.js';
const box = $('#alerts'); const form = $('#alerts-form'); const say = $('#alerts-say'); const send = $('[type=submit]', form);
const tell = (text, bad = false) => { say.textContent = text; say.classList.toggle('bad', bad); };
$('#alerts-open').addEventListener('click', () => { box.showModal(); form.elements.email.focus(); });
$('#alerts-close').addEventListener('click', () => box.close());
// A tap outside the box closes it.
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
form.elements.email.addEventListener('input', () => tell(''));
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.elements.email.checkValidity()) { tell('Enter your email address, like name@example.com.', true); form.elements.email.focus(); return; }
  send.disabled = true; tell('Sending...');
  try {
    const r = await fetch('/api/subscribe', { method: 'POST', body: JSON.stringify({ email: form.elements.email.value, often: form.elements.often.value, list: location.search.slice(1) }) });
    const { message } = await r.json(); tell(message, !r.ok);
    if (r.ok) { $('.ask', form).hidden = true; send.hidden = true; }
  } catch { tell('That did not work. Check your connection and try again.', true); }
  send.disabled = false;
});
