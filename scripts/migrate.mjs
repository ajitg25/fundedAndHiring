import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await db.query('create table if not exists public.funded_hiring_migrations (name text primary key, applied_at timestamptz not null default now())');
const done = new Set((await db.query('select name from public.funded_hiring_migrations')).rows.map((r) => r.name));
const dir = new URL('../db/', import.meta.url);
try {
  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    await db.query('begin');
    await db.query(await readFile(new URL(name, dir), 'utf8'));
    await db.query('insert into public.funded_hiring_migrations (name) values ($1)', [name]);
    await db.query('commit');
    console.log('applied', name);
  }
} finally {
  await db.end();
}
