// Tells Bing and the other search engines that use IndexNow which pages changed today. Google reads the sitemap instead.
// The key is meant to be public: it only proves that whoever sends the list can also put files on the site.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const changed = (xml, today) => [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)</g)].filter((m) => m[2] === today).map((m) => m[1]);
export const message = (urlList, key) => { const { host, origin } = new URL(urlList[0]); return { host, key, keyLocation: `${origin}/${key}.txt`, urlList }; };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const xml = readFileSync('dist/sitemap.xml', 'utf8'); const urls = changed(xml, new Date().toISOString().slice(0, 10));
  if (!urls.length) { console.log('nothing changed today'); process.exit(0); }
  const key = readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, 32); const live = new URL('/sitemap.xml', urls[0]);
  // Wait for the new version to go live, or search engines would read yesterday's pages.
  const isLive = async () => { try { return (await (await fetch(live)).text()) === xml; } catch { return false; } };
  for (let i = 0; !(await isLive()); i += 1) { if (i === 30) throw new Error('The new version is not live after 5 minutes, so nothing was sent.'); await new Promise((r) => setTimeout(r, 10_000)); }
  const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(message(urls, key)) });
  if (!res.ok) throw new Error(`IndexNow answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  console.log('sent', urls.length, 'pages, answer', res.status);
}
