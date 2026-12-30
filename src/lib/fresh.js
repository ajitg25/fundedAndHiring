// What counts as recent and as "Latest". The daily downloads, the pages and the browser all use these rules.
const DAY = 864e5;
const within = (iso, days, now) => +new Date(now) - Date.parse(iso) <= days * DAY;
// `at` is when something was posted. `seen` is when we first downloaded it.
export const isRecent = (p, now = Date.now()) => within(p.at, 7, now);
export const isLatest = (p, now = Date.now()) => within(p.seen, 2, now);

const kind = (j) => [j.c, j.t, j.n ?? j.m].join('|').toLowerCase();
// Compares a job list with the last one we published. A job is new when it was posted in the last 7 days and is not a repost.
export function markNew(before, jobs, now) {
  if (!before.length) return jobs;
  const links = new Map(before.map((j) => [j.u, j.seen])); const kinds = new Map(before.map((j) => [kind(j), j.seen]));
  return jobs.map(({ seen: _, ...j }) => {
    const seen = links.has(j.u) ? links.get(j.u) : kinds.has(kind(j)) ? kinds.get(kind(j)) : isRecent({ at: j.p }, now) ? now : undefined;
    return isLatest({ seen }, now) ? { ...j, seen } : j;
  });
}
