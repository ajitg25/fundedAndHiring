export const $ = (s, root = document) => root.querySelector(s);
export const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
function link(cls, text, href, title) {
  const a = el('a', cls, text); a.href = href; a.target = '_blank'; a.rel = 'noopener';
  a.setAttribute('aria-label', `${text}: ${title} (opens in a new tab)`); return a;
}
export function applyLinks(direct, linkedin, title) {
  const box = el('span', 'apply');
  if (direct) box.append(link('go', direct.label, direct.url, title));
  box.append(link(direct ? 'alt' : 'go', 'LinkedIn', linkedin, title)); return box;
}
export async function share(btn, data) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); } catch { /* closed */ } return; }
  const old = btn.dataset.label ??= btn.textContent;
  try { await navigator.clipboard.writeText(`${data.text} ${data.url}`); btn.textContent = 'Copied'; } catch { btn.textContent = 'Could not copy'; }
  setTimeout(() => { btn.textContent = old; }, 1600);
}
for (const b of document.querySelectorAll('[data-share]')) b.addEventListener('click', () => share(b, { text: b.dataset.share, url: location.origin + location.pathname }));
