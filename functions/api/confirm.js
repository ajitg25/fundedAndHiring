// The page behind the link in the confirmation email calls this. It puts the person on the mailing list.
import { neon } from '@neondatabase/serverless';
import { say } from '../../src/lib/mail.js';
import { resend } from '../../src/lib/resend.js';
import { reply } from './subscribe.js';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export async function onRequestPost({ request, env }, { sql = neon(env.COUNTER_DATABASE_URL), api = resend(env.RESEND_API_KEY) } = {}) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply(403, 'Open the link from your email again.');
  const token = (await request.text()).slice(0, 40);
  try {
    const [found] = UUID.test(token) ? await sql`select email, often, roles, done from funded_hiring.find_signup(${token}::uuid)` : [];
    if (!found) return reply(404, 'This link is not valid or is older than 7 days. Sign up again to get a new one.');
    // An old link must not put someone back on the list after they unsubscribe.
    if (!found.done) { await api.join(found.email, found.often, found.roles); await sql`select funded_hiring.confirm_signup(${token}::uuid)`; }
    return reply(200, `We will email you ${found.often === 'daily' ? 'once a day' : 'on Mondays'}, only when there are new jobs in: ${say(found.roles.split(','))}.`);
  } catch (e) {
    console.error('confirm failed', e.message);
    return reply(503, 'We could not confirm your email just now. Please open the link again in a few minutes.');
  }
}
