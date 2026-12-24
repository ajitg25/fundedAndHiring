// Total unique visitors, shown on the site. Kept for a minute so busy days do not reach the database each time.
import { neon } from '@neondatabase/serverless';
export async function onRequestGet({ request, env, waitUntil }) {
  const key = new Request(new URL('/api/visitors', request.url));
  const saved = await caches.default.match(key);
  if (saved) return saved;
  try {
    const [row] = await neon(env.COUNTER_DATABASE_URL)`select count(distinct visitor)::int as visitors from funded_hiring.usage_events`;
    const res = Response.json(row, { headers: { 'cache-control': 'public, max-age=60' } });
    waitUntil(caches.default.put(key, res.clone()));
    return res;
  } catch (e) {
    console.error('visitor total failed', e.message);
    return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
