// Emails new jobs after the daily update, only to people whose roles have some. Daily readers are checked every day, weekly readers on Mondays.
// `npm run mail -- --preview file.html role-code,role-code` writes an email to a file and sends nothing. Add --weekly for the Monday one.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { everywhere, site } from '../src/lib/data.js';
import { jobsMail, pickJobs, pickRounds } from '../src/lib/mail.js';
import { resend } from '../src/lib/resend.js';
const BASE = process.env.SITE_URL || 'https://fundedandhiring.pages.dev';
const memory = 'src/data/new-rounds.json'; const recent = existsSync(memory) ? JSON.parse(readFileSync(memory, 'utf8')).recent : [];
const pages = new Map(site.cheques.map((c) => [c.id, c.jobs.length]));
const write = (often, codes) => { const jobs = pickJobs(everywhere, often, codes); return jobs.length ? jobsMail({ jobs, rounds: pickRounds(recent, often), pages, often, codes, base: BASE }) : null; };
const preview = process.argv.indexOf('--preview');
if (preview > 0) {
  const mail = write(process.argv.includes('--weekly') ? 'weekly' : 'daily', (process.argv[preview + 2] ?? '').split(','));
  if (mail) writeFileSync(process.argv[preview + 1], mail.html); console.log(mail?.subject ?? 'No new jobs in these roles, so no email.');
} else if (!process.env.RESEND_API_KEY) console.log('RESEND_API_KEY is not set, so no email was sent.');
else {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const done = await resend(process.env.RESEND_API_KEY).sendDay({ write, today, monday: new Date(`${today}T00:00:00Z`).getUTCDay() === 1 });
  console.log(done); if (done.failed) process.exitCode = 1;
}
