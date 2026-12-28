// Remembers every page we have published and the day its content last changed. The sitemap and page dates read this.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const hash = (v) => createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 10);
export const update = (record, pages, today) => Object.fromEntries(pages.filter((p) => p.index || record[p.path]).map((p) => {
  const old = record[p.path]; const now = hash(p.data);
  return [p.path, { first: old?.first ?? today, last: old?.hash === now ? old.last : today, hash: now }];
}));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { pages } = await import('../src/lib/pages.js'); const file = new URL('../src/data/pages.json', import.meta.url);
  const before = JSON.parse(readFileSync(file, 'utf8')); const today = new Date().toISOString().slice(0, 10); const after = update(before, pages, today);
  writeFileSync(file, `{\n${Object.entries(after).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log({ pages: Object.keys(after).length, new: Object.keys(after).filter((p) => !before[p]).length, changedToday: Object.values(after).filter((v) => v.last === today).length, gone: Object.keys(before).filter((p) => !after[p]) });
}
