// The few Resend calls we need. Used by the website's functions and by scripts/mail.mjs.
export const FROM = 'Funded & Hiring <fundedandhiring@ajitgupta.online>';
// Resend sends one email to a whole list, so there is one list for each choice of roles. Its name holds that choice.
export const listName = (often, codes) => `FH ${often}: ${codes.join()}`;
export const readName = (name) => { const [, often, codes] = /^FH (daily|weekly): ([a-z0-9,-]+)$/.exec(name) ?? []; return often ? { often, codes: codes.split(',') } : null; };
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
  return {
    call,
    // Puts someone on the list for their roles and takes them off any other. Works for new people, and for people who left before.
    async join(email, often, roles) {
      const name = listName(often, roles.split(',')); const at = `/contacts/${encodeURIComponent(email)}`;
      const id = (await all('/segments')).find((s) => s.name === name)?.id ?? (await call('POST', '/segments', { name })).data.id;
      const known = await call('PATCH', at, { unsubscribed: false }, [404]);
      if (!known.ok) await call('POST', '/contacts', { email, unsubscribed: false });
      const on = known.ok ? await all(`${at}/segments`) : [];
      if (!on.some((s) => s.id === id)) await call('POST', `${at}/segments/${id}`);
      for (const s of on) if (s.id !== id && readName(s.name)) await call('DELETE', `${at}/segments/${s.id}`, undefined, [404]);
    },
    // Sends the day's emails. `write` returns null when a list has no new jobs. One list failing does not stop the others.
    async sendDay({ write, today, monday }) {
      const done = { sent: 0, noNewJobs: 0, empty: 0, already: 0, failed: 0 };
      const old = Date.parse(today) - 2 * 864e5;
      const before = new Set((await all('/broadcasts', (l) => Date.parse(l.at(-1).created_at) < old)).map((b) => `${b.segment_id} ${b.name}`));
      for (const { id, name } of await all('/segments')) {
        const list = readName(name); if (!list || (list.often === 'weekly' && !monday)) continue;
        // The name holds the date, so running this twice in a day never sends twice.
        const title = `${today} ${name}`; if (before.has(`${id} ${title}`)) { done.already += 1; continue; }
        const mail = write(list.often, list.codes); if (!mail) { done.noNewJobs += 1; continue; }
        try {
          const { data: people } = await call('GET', `/segments/${id}/contacts?limit=1`); if (!people.data.length) { done.empty += 1; continue; }
          // The delay gives the website time to publish the pages the email links to.
          await call('POST', '/broadcasts', { segment_id: id, from: FROM, name: title, ...mail, send: true, scheduled_at: 'in 15 min' }); done.sent += 1;
        } catch (e) { console.error(name, e.message); done.failed += 1; }
        await wait(250);
      }
      return done;
    },
  };
}
