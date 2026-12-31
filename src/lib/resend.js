// The few Resend calls we need. Used by the website's functions and by scripts/mail.mjs.
export const FROM = 'Funded & Hiring <fundedandhiring@ajitgupta.online>';
// Resend's free plan allows 3 lists and sends one email to a whole list. So one list holds everyone who has new jobs today,
// and each person's own jobs are saved in their contact fields, which Resend fills into their copy.
export const LIST = 'Funded & Hiring today';
const CHOICE = 'fh_choice'; // such as "daily:mobile,design"
export const FIELDS = ['fh_subject', 'fh_heading', 'fh_rounds', 'fh_job1', 'fh_job2', 'fh_job3', 'fh_job4', 'fh_job5'];
export const readChoice = (text) => { const [, often, codes] = /^(daily|weekly):([a-z0-9,-]+)$/.exec(text ?? '') ?? []; return often ? { often, codes: codes.split(',') } : null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function resend(key, fetcher = fetch, wait = sleep) {
  const call = async (method, path, body, fine = [], tries = 3) => {
    const r = await fetcher(`https://api.resend.com${path}`, {
      method, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'user-agent': 'mailer/1.0' }, ...(body && { body: JSON.stringify(body) }),
    });
    const data = await r.json().catch(() => ({}));
    // Resend allows 10 requests a second.
    if (r.status === 429 && data.name === 'rate_limit_exceeded' && tries > 1) { await wait(1100); return call(method, path, body, fine, tries - 1); }
    if (!r.ok && !fine.includes(r.status)) throw Object.assign(new Error(`Resend ${method} ${path.split('/')[1]}: ${r.status} ${data.name ?? ''}`), { status: r.status, kind: data.name });
    return { ok: r.ok, data };
  };
  // Every item, page by page. `enough` can stop early.
  const all = async (path, enough = () => false) => {
    const items = [];
    for (let after = ''; ;) {
      const { data } = await call('GET', `${path}?limit=100${after && `&after=${after}`}`); items.push(...data.data);
      if (!data.has_more || !data.data.length || enough(items)) return items;
      after = data.data.at(-1).id;
    }
  };
  // Makes the list and the fields if they are missing, and returns the list's id.
  const setup = async () => {
    const have = new Set((await all('/contact-properties')).map((p) => p.key));
    for (const name of [CHOICE, ...FIELDS]) if (!have.has(name)) await call('POST', '/contact-properties', { key: name, type: 'string', fallback_value: '' });
    return (await all('/segments')).find((s) => s.name === LIST)?.id ?? (await call('POST', '/segments', { name: LIST })).data.id;
  };
  return {
    call, setup,
    // People are only added after they confirm, so everyone here who has not left is a subscriber.
    count: async () => (await all('/contacts')).filter((c) => !c.unsubscribed).length,
    // Saves what someone chose. Works for new people, and for people who left before.
    async join(email, often, roles) {
      const about = { unsubscribed: false, properties: { [CHOICE]: `${often}:${roles}` } };
      const known = await call('PATCH', `/contacts/${encodeURIComponent(email)}`, about, [404]);
      if (!known.ok) await call('POST', '/contacts', { email, ...about });
    },
    // Sends the day's emails. `write` returns a person's fields, or null when they have no new jobs.
    async sendDay({ write, mail, today, monday }) {
      const done = { sent: 0, noNewJobs: 0, notToday: 0, failed: 0 }; const name = `${LIST} ${today}`; const old = Date.parse(today) - 2 * 864e5;
      // The name holds the date, so running this twice in a day never sends twice.
      if ((await all('/broadcasts', (l) => Date.parse(l.at(-1).created_at) < old)).some((b) => b.name === name)) return { ...done, already: true };
      const list = await setup(); const ready = new Set(); const made = new Map();
      for (const { id, unsubscribed } of await all('/contacts')) {
        if (unsubscribed) continue;
        try {
          const saved = (await call('GET', `/contacts/${id}`)).data.properties?.[CHOICE]; const text = saved?.value ?? saved; const choice = readChoice(text);
          if (!choice || (choice.often === 'weekly' && !monday)) { done.notToday += 1; continue; }
          if (!made.has(text)) made.set(text, write(choice.often, choice.codes));
          const fields = made.get(text); if (!fields) { done.noNewJobs += 1; continue; }
          await call('PATCH', `/contacts/${id}`, { properties: Object.fromEntries(FIELDS.map((f) => [f, fields[f] ?? ''])) }); ready.add(id);
        } catch (e) { console.error('one person skipped:', e.message); done.failed += 1; }
      }
      // Anyone left on the list from yesterday would get old jobs, so if they cannot be taken off, nothing is sent.
      const on = new Set((await all(`/segments/${list}/contacts`)).map((c) => c.id));
      for (const id of on) if (!ready.has(id)) await call('DELETE', `/contacts/${id}/segments/${list}`, undefined, [404]);
      for (const id of ready) if (!on.has(id)) await call('POST', `/contacts/${id}/segments/${list}`);
      if (!ready.size) return done;
      // The delay gives the website time to publish the pages the email links to.
      await call('POST', '/broadcasts', { segment_id: list, from: FROM, name, ...mail, send: true, scheduled_at: 'in 15 min' });
      return { ...done, sent: ready.size };
    },
  };
}
