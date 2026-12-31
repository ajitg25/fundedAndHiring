// Saves an email address and sends it a link. Nobody joins the mailing list until they open that link.
import { neon } from '@neondatabase/serverless';
import { MOST, confirmMail, readRoles } from '../../src/lib/mail.js';
import { FROM, resend } from '../../src/lib/resend.js';
import { isBot, isServer } from './hit.js';
export const reply = (status, message) => Response.json({ message }, { status, headers: { 'cache-control': 'no-store' } });
const EMAIL = /^[^\s@"(),:;<>[\]\\]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/;
const KEEP = ['q', 'role', 'city', 'funded', 'sort', 'direct', 'few', 'fresher', 'remote'];

export function readSignup(text) {
  if (text.length > 1000) return null;
  try {
    const { email, often, roles, list = '' } = JSON.parse(text); const address = email.trim().toLowerCase();
    if (address.length > 254 || !EMAIL.test(address) || !['daily', 'weekly'].includes(often) || !Array.isArray(roles)) return null;
    const codes = readRoles(roles); if (!codes.length || codes.length > MOST) return null;
    const filters = String(new URLSearchParams([...new URLSearchParams(String(list))].filter(([k]) => KEEP.includes(k))));
    return { email: address, often, roles: codes, list: filters.length <= 300 ? filters : '' };
  } catch { return null; }
}
export async function onRequestPost({ request, env }, { sql = neon(env.COUNTER_DATABASE_URL), api = resend(env.RESEND_API_KEY) } = {}) {
  const { origin } = new URL(request.url);
  if (request.headers.get('origin') !== origin) return reply(403, 'Open the site and try again.');
  if (isBot(request.headers.get('user-agent')) || isServer(request.cf?.asOrganization)) return reply(403, 'We cannot take sign-ups from this network. If you use a VPN, turn it off and try again.');
  const want = readSignup(await request.text());
  if (!want) return reply(400, `Check your email address and choose 1 to ${MOST} roles.`);
  try {
    const [{ token, result }] = await sql`select token, result from funded_hiring.ask_signup(${want.email}, ${want.often}, ${want.roles.join()}, ${want.list}, ${request.cf?.country ?? null})`;
    if (result === 'full') return reply(429, 'We have reached our limit of sign-ups for today. Please try again tomorrow.');
    if (result === 'ok') await api.call('POST', '/emails', { from: FROM, to: [want.email], ...confirmMail(`${origin}/subscribed#${token}`, want.often, want.roles) });
    return reply(200, 'Check your inbox and tap the link to confirm. If you do not see it, look in spam.');
  } catch (e) {
    console.error('sign-up failed', e.message);
    return e.kind === 'daily_quota_exceeded' ? reply(429, 'We have reached our limit of sign-ups for today. Please try again tomorrow.') : reply(503, 'That did not work. Please try again in a few minutes.');
  }
}
