// Daily Reddit posts. This download is paid, so it counts against the shared credits in budget.mjs.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { isLatest, isRecent } from '../src/lib/fresh.js';
import { byVotes } from '../src/lib/threads.js';
import { blocked, CREDITS, elsewhere, total } from './budget.mjs';
import { apiKey, download } from './refresh.mjs';

export const SUBS = ['developersIndia', 'StartUpIndia', 'indianstartups', 'IndianWorkplace'];
const POSTS = 22; const PER_POST = 0.005; const PER_RUN = 0.0005; const PRICE = POSTS * PER_POST + PER_RUN;
const POSTS_FILE = new URL('../src/data/buzz.json', import.meta.url); const SPEND_FILE = new URL('../src/data/spend.json', import.meta.url);

const plain = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
export function merge(old, rows, now) {
  const posts = new Map(old.map((p) => [p.id, p]));
  for (const r of rows) {
    if (r.over18 || !r.title || /^\[?(removed|deleted)/i.test(r.title) || !(r.upvotes >= 5) || !/^https:\/\/(www\.)?reddit\.com\/r\//.test(r.redditUrl ?? '')) continue;
    posts.set(r.redditId, { id: r.redditId, title: plain(r.title), sub: r.subreddit.replace(/^r\//, ''), url: r.redditUrl, up: r.upvotes, comments: r.commentCount ?? 0, at: r.posted, seen: posts.get(r.redditId)?.seen ?? now });
  }
  // The 100 with the most votes, plus everything new, so a fresh thread shows before it has had time to collect votes.
  return [...posts.values()].filter((p) => isRecent(p, now)).sort(byVotes).filter((p, i) => i < 100 || isLatest(p, now));
}

async function main() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const spend = JSON.parse(await readFile(SPEND_FILE, 'utf8')); const saved = JSON.parse(await readFile(POSTS_FILE, 'utf8'));
  const why = blocked(today, spend, { max: SUBS.length * PRICE, others: elsewhere(SPEND_FILE) });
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
  const now = new Date().toISOString();
  if (rows.length) await writeFile(POSTS_FILE, `${JSON.stringify({ updated: now, posts: merge(saved.posts, rows, now) })}\n`);
  console.log(`Reddit: ${got.map((g, i) => `${SUBS[i]} ${g.length}`).join(', ')}. Charged $${usd.toFixed(4)}, total $${(elsewhere(SPEND_FILE) + total([spend])).toFixed(2)} of $${CREDITS} credits`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
