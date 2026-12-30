// Opens one GitHub issue when 75% of the prepaid data credits are used, so GitHub emails the owner.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { CREDITS, records, total } from './budget.mjs';
const ALERT = 0.75;
const usd = (n) => `$${n.toFixed(2)}`;

// Returns the message to send, or null while there is nothing to say.
export function alert(all, limit = CREDITS) {
  const spent = total(all); if (!(spent >= limit * ALERT)) return null;
  const last = all.flatMap((r) => Object.keys(r)).sort().at(-1); const day = total(all.map((r) => r[last] ?? {}));
  const left = Math.max(0, limit - spent); const days = day ? Math.floor(left / day) : 0;
  return {
    title: `Data credits: ${ALERT * 100}% of $${limit} used`,
    body: [`The paid downloads have used ${usd(spent)} of the $${limit} credits. The last day cost ${usd(day)}, so the rest lasts about ${days} more ${days === 1 ? 'day' : 'days'}.`,
      `At $${limit} the paid sources stop by themselves: Reddit threads, jobs at funded startups, tech jobs, and remote jobs in other countries. The free AI jobs and funding data keep updating every day.`,
      'To keep everything daily, add credits in Mindcase, then raise `CREDITS` in `scripts/budget.mjs` by the same amount.'].join('\n\n'),
  };
}

function main() {
  const all = records(); const say = alert(all);
  console.log(`Data credits: ${usd(total(all))} of $${CREDITS} used`);
  if (!say || process.argv.includes('--print')) return say && console.log(`${say.title}\n\n${say.body}`);
  const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8' });
  // One issue for each amount of credits, even after it is closed.
  if (JSON.parse(gh('issue', 'list', '--state', 'all', '--limit', '200', '--json', 'title')).some((i) => i.title === say.title)) return console.log('Already reported');
  console.log(gh('issue', 'create', '--title', say.title, '--body', say.body, '--assignee', process.env.GITHUB_REPOSITORY_OWNER));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
