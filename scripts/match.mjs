// Jobs are tied to startups by LinkedIn page, then website. Never by name.
const SHARED_HOSTS = new Set([
  'linkedin.com', 'linktr.ee', 'bit.ly', 'google.com', 'sites.google.com', 'facebook.com', 'instagram.com',
  'x.com', 'twitter.com', 'youtube.com', 'github.com', 'notion.site', 'medium.com', 'play.google.com',
  'apps.apple.com', 'wixsite.com', 'wordpress.com', 'blogspot.com', 'forms.gle', 't.me', 'wa.me',
]);

export function linkedinKey(raw) {
  const m = /linkedin\.com\/(?:company|showcase|school)\/([^/?#]+)/i.exec(raw ?? '');
  if (!m) return null;
  try { return decodeURIComponent(m[1]).toLowerCase(); } catch { return m[1].toLowerCase(); }
}

export function domainKey(raw) {
  if (!raw?.trim()) return null;
  try {
    const host = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`)
      .hostname.toLowerCase().replace(/^www\./, '');
    if (!host.includes('.')) return null;
    for (const shared of SHARED_HOSTS) if (host === shared || host.endsWith(`.${shared}`)) return null;
    return host;
  } catch { return null; }
}

// A key that belongs to two startups is ambiguous, so it matches neither.
function uniqueIndex(startups, field) {
  const index = new Map();
  for (const s of startups) if (s[field]) index.set(s[field], index.has(s[field]) ? null : s.id);
  return index;
}

export function matchJobs(jobs, startups) {
  const byLinkedin = uniqueIndex(startups, 'linkedin_key');
  const byDomain = uniqueIndex(startups, 'domain_key');
  return jobs.map((job) => {
    const viaLinkedin = byLinkedin.get(job.linkedin_key);
    if (viaLinkedin) return { ...job, startup_id: viaLinkedin, matched_by: 'linkedin' };
    const viaDomain = byDomain.get(job.domain_key);
    if (viaDomain) return { ...job, startup_id: viaDomain, matched_by: 'website' };
    return { ...job, startup_id: null, matched_by: null };
  });
}
