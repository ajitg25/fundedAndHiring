// The contest badge counts a person who does something and gets a result. A page load alone never counts.
export const used = () => { window.mindcase?.start(); window.mindcase?.finish(); };

// A startup, company or job list opened from a link: the result is on the next page, so finish there.
const NEXT = 'fh_finish';
const RESULT = /^\/(startups|companies|jobs|sectors|investors)\/./;

export function watch() {
  try {
    const at = Number(localStorage.getItem(NEXT));
    localStorage.removeItem(NEXT);
    // The badge script may run after this one, so wait for the page to be ready.
    if (Date.now() - at < 30_000 && RESULT.test(location.pathname)) {
      if (window.mindcase) window.mindcase.finish(); else addEventListener('DOMContentLoaded', () => window.mindcase?.finish(), { once: true });
    }
  } catch { /* storage is off */ }
  addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const t = e.target.closest('a, button'); if (!t) return;
    if (t.matches('.apply a, #more')) return used();
    if (!t.matches('a') || !t.closest('main')) return;
    if (t.host !== location.host || !RESULT.test(t.pathname)) return;
    window.mindcase?.start();
    try { localStorage.setItem(NEXT, String(Date.now())); } catch { /* storage is off */ }
  });
}
