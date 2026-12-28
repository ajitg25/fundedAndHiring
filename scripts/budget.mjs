// One monthly spending limit for the paid job searches. The highest price is written down before paying, so a crash can never hide spending.
import { readFileSync, writeFileSync } from 'node:fs';
const tidy = (n) => Math.round(n * 1e6) / 1e6;
export const LIMIT = Number(process.env.JOBS_BUDGET_USD || 10);

export function budget(file, { limit = LIMIT, today }) {
  let days = {};
  try { days = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const spent = () => tidy(Object.entries(days).filter(([day]) => day.startsWith(today.slice(0, 7))).reduce((n, [, by]) => n + Object.values(by).reduce((a, b) => a + b, 0), 0));
  const add = (source, usd) => { (days[today] ??= {})[source] = tidy((days[today][source] ?? 0) + usd); writeFileSync(file, `${JSON.stringify(days, null, 1)}\n`); };
  return {
    spent, limit, ran: (source) => source in (days[today] ?? {}),
    // Returns null without buying when `max` could pass the limit.
    async pay(source, max, buy) {
      if (!(tidy(spent() + max) <= limit)) return null;
      add(source, max); const got = await buy(); add(source, got.usd - max); return got;
    },
  };
}
