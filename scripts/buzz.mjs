// Daily Reddit posts. This is the only paid download, so it has a date window and a hard spending limit.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { apiKey, download } from './refresh.mjs';

export const SUBS = ['developersIndia', 'StartUpIndia', 'indianstartups', 'IndianWorkplace'];
const POSTS = 22; const PER_POST = 0.005; const PER_RUN = 0.0005; const PRICE = POSTS * PER_POST + PER_RUN;
const START = process.env.BUZZ_START || '2026-12-24'; const END = process.env.BUZZ_END || '2027-01-25';
const LIMIT = Number(process.env.BUZZ_BUDGET_USD || 15);
const POSTS_FILE = new URL('../src/data/buzz.json', import.meta.url); const SPEND_FILE = new URL('../src/data/spend.json', import.meta.url);

// Returns why today's paid download must not run, or null when it may.
export function blocked(today, spend, { start = START, end = END, limit = LIMIT } = {}) {
  if (!(limit >= 0)) return 'the spending limit is not a number';
  if (today < start || today > end) return `outside ${start} to ${end}`;
  if (today in spend) return 'already fetched today';
  const spent = Object.values(spend).reduce((a, b) => a + b, 0);
  return spent + SUBS.length * PRICE > limit ? `$${spent.toFixed(2)} of $${limit} is used` : null;
}
const plain = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
export function merge(old, rows, today) {
  const posts = new Map(old.map((p) => [p.id, p]));
  for (const r of rows) {
    if (r.over18 || !r.title || /^\[?(removed|deleted)/i.test(r.title) || !(r.upvotes >= 5) || !/^https:\/\/(www\.)?reddit\.com\/r\//.test(r.redditUrl ?? '')) continue;
    posts.set(r.redditId, { id: r.redditId, title: plain(r.title), sub: r.subreddit.replace(/^r\//, ''), url: r.redditUrl, up: r.upvotes, comments: r.commentCount ?? 0, at: r.posted });
  }
  const oldest = new Date(Date.parse(today) - 7 * 864e5).toISOString();
  const recent = [...posts.values()].filter((p) => p.at >= oldest);
  return (recent.length ? recent : [...posts.values()]).sort((a, b) => b.up + b.comments - a.up - a.comments).slice(0, 100);
}

async function main() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const spend = JSON.parse(await readFile(SPEND_FILE, 'utf8')); const saved = JSON.parse(await readFile(POSTS_FILE, 'utf8'));
  const why = blocked(today, spend);
  if (why) return console.log(`Reddit skipped: ${why}`);
  const key = await apiKey();
  // The full price is written down before paying, so a crash can never hide spending.
  const save = (usd) => { spend[today] = +usd.toFixed(4); return writeFile(SPEND_FILE, `${JSON.stringify(spend, null, 1)}\n`); };
  await save(SUBS.length * PRICE);
  let usd = 0;
  const got = await Promise.all(SUBS.map(async (sub) => {
    try {
      // The same request key all day means a rerun is not charged twice.
      const r = await download(key, ['reddit/posts', { urls: `r/${sub}`, maxResults: POSTS, sortBy: 'top', timeRange: 'day' }], { paid: PRICE, id: `buzz-${today}-${sub}` });
      usd += r.usd; return r.rows;
    } catch (e) { usd += PRICE; console.log(`r/${sub} failed: ${e.message}`); return []; }
  }));
  await save(usd);
  const rows = got.flat();
  if (rows.length) await writeFile(POSTS_FILE, `${JSON.stringify({ updated: new Date().toISOString(), posts: merge(saved.posts, rows, today) })}\n`);
  console.log(`Reddit: ${got.map((g, i) => `${SUBS[i]} ${g.length}`).join(', ')}. Charged $${usd.toFixed(4)}, total $${Object.values(spend).reduce((a, b) => a + b, 0).toFixed(2)} of $${LIMIT}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
