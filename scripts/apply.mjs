// Works out where a job's direct apply link leads, so the button can say so honestly.
import { domainKey } from './match.mjs';

// Hiring software that companies use to run their own careers pages.
const CAREERS_HOSTS = ['myworkdayjobs.com', 'myworkdaysite.com', 'pyjamahr.com', 'oraclecloud.com', 'greenhouse.io', 'grnh.se', 'ashbyhq.com', 'lever.co', 'keka.com', 'workable.com', 'smartrecruiters.com', 'zohorecruit.in', 'zohorecruit.com', 'eightfold.ai', 'rippling.com', 'icims.com', 'turbohire.co', 'darwinbox.in', 'darwinbox.com', 'bamboohr.com', 'greythr.com', 'avature.net', 'ceipal.com', 'freshteam.com', 'recruitee.com', 'teamtailor.com', 'successfactors.com', 'jobvite.com', 'amazon.jobs'];
const BOARDS = { 'hirist.com': 'Hirist', 'hirist.tech': 'Hirist', 'internshala.com': 'Internshala', 'cutshort.io': 'Cutshort', 'naukri.com': 'Naukri', 'instahyre.com': 'Instahyre', 'wellfound.com': 'Wellfound', 'indeed.com': 'Indeed' };
const under = (host, root) => host === root || host.endsWith(`.${root}`);

export function directApply(job) {
  let url;
  try { url = new URL(job.applyUrl); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (under(host, 'linkedin.com') || under(host, 'lnkd.in')) return null;
  const own = domainKey(job.companyWebsite);
  if (host === 'forms.gle' || (host === 'docs.google.com' && url.pathname.startsWith('/forms'))) return { url: url.href, label: 'Google Form' };
  if ((own && under(host, own)) || CAREERS_HOSTS.some((h) => under(host, h))) return { url: url.href, label: 'Careers page' };
  const board = Object.keys(BOARDS).find((h) => under(host, h));
  return { url: url.href, label: board ? `Apply on ${BOARDS[board]}` : 'Apply direct' };
}
