// Anonymous usage count. Each action is sent once per browser per day.
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
if (new URLSearchParams(location.search).has('nocount')) store.set('fh_nocount', '1');
const off = navigator.webdriver || store.get('fh_nocount') || !crypto.randomUUID || !/\.pages\.dev$|^localhost$/.test(location.hostname);

function send(action) {
  if (off) return;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (store.get(`fh_${action}`) === today) return;
  let id = store.get('fh_id');
  if (!id) { id = crypto.randomUUID(); if (!store.set('fh_id', id)) return; }
  store.set(`fh_${action}`, today);
  fetch('/api/hit', { method: 'POST', body: JSON.stringify({ id, action }), keepalive: true })
    .then((r) => { if (!r.ok) store.set(`fh_${action}`, ''); }).catch(() => store.set(`fh_${action}`, ''));
}
// A visit counts once the person does something, or has the page open in view for 5 seconds.
const visit = () => { send('visit'); for (const e of ['pointerdown', 'keydown', 'scroll']) removeEventListener(e, visit); };
for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, visit, { passive: true });
setTimeout(() => { if (document.visibilityState === 'visible') visit(); }, 5000);

addEventListener('click', (e) => {
  if (!e.isTrusted) return;
  const t = e.target.closest('a, button'); if (!t) return;
  // Opening a job is the result the contest badge counts. Page loads never call it.
  if (t.closest('.apply')) { window.mindcase?.start(); window.mindcase?.finish(); send('open_job'); }
  else if (t.matches('#next, #prev')) send('flip');
  else if (t.matches('#share-cheque, #share-jobs, [data-share]')) send('share');
  else if (t.host && t.host !== location.host) send('open_link');
});
addEventListener('change', (e) => { if (e.isTrusted && e.target.closest('#finder, .sift')) send('filter'); });

// The public total. It stays hidden if it cannot be loaded.
fetch('/api/visitors').then((r) => (r.ok ? r.json() : null)).then((d) => {
  const el = document.getElementById('visitors');
  if (!el || !d?.visitors) return;
  el.textContent = `${d.visitors.toLocaleString('en-IN')} visitor${d.visitors === 1 ? '' : 's'}`; el.hidden = false;
}).catch(() => {});
