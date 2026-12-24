// Counts real use of the site: one row per browser, action and day. No personal details are stored.
import { neon } from '@neondatabase/serverless';

const ACTIONS = new Set(['visit', 'flip', 'filter', 'open_job', 'open_link', 'share']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|curl|wget|python|node|axios|go-http/i;
// Scanners that look like normal browsers usually run on rented servers, not home or mobile networks.
const SERVERS = /amazon|aws|google.?cloud|google llc|microsoft|azure|digitalocean|hetzner|ovh|linode|akamai|vultr|choopa|leaseweb|oracle|alibaba|tencent|contabo|scaleway|m247|datacamp|censys|palo alto|hosting|data ?cent(er|re)|colo/i;
const empty = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

export function readHit(text) {
  if (text.length > 200) return null;
  try {
    const { id, action } = JSON.parse(text);
    return UUID.test(id) && ACTIONS.has(action) ? { id, action } : null;
  } catch { return null; }
}
export const isServer = (network) => SERVERS.test(network ?? '');
export const isBot = (agent) => !agent || BOT.test(agent);

export async function onRequestPost({ request, env }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return empty(403);
  if (isBot(request.headers.get('user-agent')) || isServer(request.cf?.asOrganization)) return empty(204);
  const hit = readHit(await request.text());
  if (!hit) return empty(400);
  try {
    const sql = neon(env.COUNTER_DATABASE_URL);
    await sql`insert into funded_hiring.usage_events (day, visitor, action, country, network)
      values ((now() at time zone 'Asia/Kolkata')::date, ${hit.id}, ${hit.action}, ${request.cf?.country ?? null}, ${request.cf?.asOrganization?.slice(0, 80) ?? null})
      on conflict (day, visitor, action) do nothing`;
    return empty(204);
  } catch (e) {
    console.error('count failed', e.message);
    return empty(503);
  }
}
