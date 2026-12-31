// Emails the newest jobs after the daily update. Daily readers get it every day, weekly readers on Mondays.
// `npm run mail -- --preview file.html` writes the email to a file and sends nothing.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { everywhere, site } from '../src/lib/data.js';
import { jobsMail, pickJobs, pickRounds } from '../src/lib/mail.js';
import { FROM, SEGMENTS, resend } from '../src/lib/resend.js';
const BASE = process.env.SITE_URL || 'https://fundedandhiring.pages.dev';
const memory = 'src/data/new-rounds.json'; const recent = existsSync(memory) ? JSON.parse(readFileSync(memory, 'utf8')).recent : [];
const pages = new Map(site.cheques.map((c) => [c.id, c.jobs.length]));
const write = (often) => { const jobs = pickJobs(everywhere, often); return jobs.length ? jobsMail({ jobs, rounds: pickRounds(recent, often), pages, often, base: BASE }) : null; };
const preview = process.argv.indexOf('--preview');
if (preview > 0) {
  const mail = write(process.argv.includes('--weekly') ? 'weekly' : 'daily');
  if (mail) writeFileSync(process.argv[preview + 1], mail.html); console.log(mail?.subject ?? 'No new jobs, so no email.'); process.exit();
}
if (!process.env.RESEND_API_KEY) { console.log('RESEND_API_KEY is not set, so no email was sent.'); process.exit(); }
const api = resend(process.env.RESEND_API_KEY);
const ids = await api.segments();
for (const [k, name] of Object.entries(SEGMENTS)) ids[k] ??= (await api.call('POST', '/segments', { name })).data.id;
if (process.argv.includes('--setup')) { console.log('Both mailing lists are ready.'); process.exit(); }
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); const monday = new Date(`${today}T00:00:00Z`).getUTCDay() === 1;
const { data: sent } = await api.call('GET', '/broadcasts?limit=100');
for (const often of monday ? ['daily', 'weekly'] : ['daily']) {
  // The name holds the date, so running this twice in a day never sends twice.
  const name = `${SEGMENTS[often]} ${today}`;
  if (sent.data.some((b) => b.name === name)) { console.log('already sent:', name); continue; }
  const { data: people } = await api.call('GET', `/segments/${ids[often]}/contacts?limit=1`);
  if (!people.data?.length) { console.log('nobody on the list:', name); continue; }
  const mail = write(often); if (!mail) { console.log('no new jobs:', name); continue; }
  // The wait gives the website time to publish the pages the email links to.
  await api.call('POST', '/broadcasts', { segment_id: ids[often], from: FROM, name, ...mail, send: true, scheduled_at: 'in 15 min' });
  console.log('scheduled:', name);
}
