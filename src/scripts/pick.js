// Dropdowns with several choices, made by src/components/Pick.astro.
const picks = [...document.querySelectorAll('.pick')].map((root) => ({ root, menu: root.querySelector('details'), button: root.querySelector('summary'), now: root.querySelector('summary span'), boxes: [...root.querySelectorAll('input')] }));
export function showPicks() {
  for (const { root, now, boxes } of picks) {
    const on = boxes.filter((b) => b.checked);
    now.textContent = on.length > 1 ? `${on.length} ${root.dataset.many}` : on[0]?.parentElement.textContent.trim() ?? root.dataset.none;
  }
}
for (const { root, menu, button, boxes } of picks) {
  const close = () => { menu.open = false; button.focus(); };
  // Runs before the form hears about the change. A whole group and a part of it are never both ticked.
  root.addEventListener('change', ({ target }) => {
    if (target.checked) for (const b of target.closest('[role=group]').querySelectorAll('input')) if (b !== target && ('whole' in target.dataset || 'whole' in b.dataset)) b.checked = false;
    showPicks();
  });
  root.querySelector('[data-clear]').addEventListener('click', () => { for (const b of boxes) b.checked = false; root.dispatchEvent(new Event('change', { bubbles: true })); });
  root.querySelector('[data-done]').addEventListener('click', close);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { e.preventDefault(); close(); } });
  root.addEventListener('focusout', (e) => { if (e.relatedTarget && !root.contains(e.relatedTarget)) menu.open = false; });
  document.addEventListener('click', (e) => { if (!root.contains(e.target)) menu.open = false; });
  menu.addEventListener('toggle', () => { if (menu.open) root.querySelector('.pick-box').scrollIntoView({ block: 'nearest' }); });
}
// Going back to a page can bring the ticks back without the text.
addEventListener('pageshow', showPicks);
