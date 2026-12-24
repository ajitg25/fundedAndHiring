// npm run stats: the numbers to show when user counts are checked.
import pg from 'pg';
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
const q = async (s) => (await db.query(`set search_path = funded_hiring; ${s}`)).at(-1).rows;
console.log('Total'); console.table(await q(`select count(distinct visitor)::int as visitors, count(distinct visitor) filter (where action <> 'visit')::int as active_users from usage_events`));
console.log('By day'); console.table(await q(`select day::text, count(distinct visitor)::int as visitors, count(distinct visitor) filter (where action <> 'visit')::int as active_users from usage_events group by day order by day desc limit 40`));
console.log('By action'); console.table(await q(`select action, count(distinct visitor)::int as people from usage_events group by action order by 2 desc`));
console.log('By country'); console.table(await q(`select coalesce(country, 'unknown') as country, count(distinct visitor)::int as visitors from usage_events group by 1 order by 2 desc limit 15`));
await db.end();
