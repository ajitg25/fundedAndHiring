// Every paid download shares one prepaid amount. The highest price is written down before paying, so a crash can never hide spending.
import { readFileSync, writeFileSync } from 'node:fs';
const tidy = (n) => Math.round(n * 1e6) / 1e6;
// After buying more credits, raise this number by the same amount.
export const CREDITS = Number(process.env.CREDITS_USD || 20);
const FILES = ['spend', 'jobs-spend', 'global-spend'].map((n) => new URL(`../src/data/${n}.json`, import.meta.url));
const read = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return {}; throw e; } };
const sum = (v) => (typeof v === 'number' ? v : Object.values(v).reduce((n, x) => n + sum(x), 0));
export const total = (records) => tidy(records.reduce((n, r) => n + sum(r), 0));
export const records = () => FILES.map(read);
// What the other paid sources have spent, so each script counts everything against the same amount.
export const elsewhere = (file) => total(FILES.filter((f) => f.href !== file.href).map(read));

export function budget(file, { limit = CREDITS, today, others = 0 }) {
  const days = read(file);
  const spent = () => tidy(others + sum(days));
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

// For sources that are bought once a day, where the record is one amount for each day.
// Returns why today's download must not run, or null when it may. `max` is the most it can cost.
export function blocked(today, spend, { max, others = 0, limit = CREDITS }) {
  if (!(limit >= 0)) return 'the spending limit is not a number';
  if (today in spend) return 'already fetched today';
  const spent = tidy(others + sum(spend));
  return tidy(spent + max) > limit ? `$${spent.toFixed(2)} of the $${limit} credits is used` : null;
}
