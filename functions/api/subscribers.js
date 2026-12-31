// How many people get the newsletter now. Resend knows who unsubscribed, so the number comes from there.
import { resend } from '../../src/lib/resend.js';
const FRESH = 600; // seconds each number is reused, so page views do not each ask Resend
export async function onRequestGet({ request, env, waitUntil }, { api = resend(env.RESEND_API_KEY), cache = caches.default } = {}) {
  const key = new Request(new URL('/api/subscribers', request.url)); const saved = await cache.match(key); if (saved) return saved;
  try {
    const r = Response.json({ subscribers: await api.count() }, { headers: { 'cache-control': `public, max-age=${FRESH}` } });
    waitUntil(cache.put(key, r.clone())); return r;
  } catch (e) {
    console.error('subscriber count failed', e.message); return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
