// Filters the list that follows the search box, on the page itself.
for (const box of document.querySelectorAll('.sift')) {
  const rows = [...box.parentElement.querySelectorAll('.sifted > li')].map((li) => [li, li.textContent.toLowerCase()]);
  const text = box.querySelector('[type=search]'); const tick = box.querySelector('[type=checkbox]'); const status = box.querySelector('[role=status]');
  box.addEventListener('input', () => {
    const words = text.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    for (const [li, t] of rows) { if (!li.isConnected) continue; const hit = words.every((w) => t.includes(w)) && (!tick?.checked || 'free' in li.dataset); li.hidden = !hit; if (hit) n += 1; }
    status.textContent = n ? `${n.toLocaleString('en-US')} ${box.dataset.word}` : words.length || tick?.checked ? 'Nothing matches. Try a shorter search.' : `No ${box.dataset.word} right now.`;
  });
}
