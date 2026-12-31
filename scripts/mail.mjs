// Emails new jobs after the daily update, only to people whose roles have some. Daily readers are checked every day, weekly readers on Mondays.
// `npm run mail -- --preview file.html role-code,role-code` writes an email to a file and sends nothing. Add --weekly for the Monday one.
// `npm run mail -- --setup` makes the list and fields in Resend. Run it once, before the first sign-up.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { everywhere, site } from '../src/lib/data.js';
import { forPerson, jobsMail } from '../src/lib/mail.js';
import { resend } from '../src/lib/resend.js';
const base = process.env.SITE_URL || 'https://fundedandhiring.pages.dev';
const memory = 'src/data/new-rounds.json'; const recent = existsSync(memory) ? JSON.parse(readFileSync(memory, 'utf8')).recent : [];
const pages = new Map(site.cheques.map((c) => [c.id, c.jobs.length])); const mail = jobsMail(base);
const write = (often, codes) => forPerson({ all: everywhere, recent, pages, often, codes, base });
const preview = process.argv.indexOf('--preview');
if (preview > 0) {
  const fields = write(process.argv.includes('--weekly') ? 'weekly' : 'daily', (process.argv[preview + 2] ?? '').split(','));
  if (fields) writeFileSync(process.argv[preview + 1], mail.html.replace(/\{\{\{contact\.(\w+)\}\}\}/g, (_, f) => fields[f] ?? '')); console.log(fields?.fh_subject ?? 'No new jobs in these roles, so no email.');
} else if (!process.env.RESEND_API_KEY) console.log('RESEND_API_KEY is not set, so no email was sent.');
else if (process.argv.includes('--setup')) { await resend(process.env.RESEND_API_KEY).setup(); console.log('The list and fields are ready in Resend.'); }
else {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const done = await resend(process.env.RESEND_API_KEY).sendDay({ write, mail, today, monday: new Date(`${today}T00:00:00Z`).getUTCDay() === 1 });
  console.log(done); if (done.failed) process.exitCode = 1;
}
