// The few Resend calls we need. Used by the website's functions and by scripts/mail.mjs.
export const FROM = 'Funded & Hiring <jobs@ajitgupta.online>';
export const SEGMENTS = { daily: 'Funded & Hiring daily', weekly: 'Funded & Hiring weekly' };

export function resend(key, fetcher = fetch) {
  const call = async (method, path, body, fine = []) => {
    const r = await fetcher(`https://api.resend.com${path}`, {
      method, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'user-agent': 'mailer/1.0' }, ...(body && { body: JSON.stringify(body) }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok && !fine.includes(r.status)) throw Object.assign(new Error(`Resend ${method} ${path.split('/')[1]}: ${r.status} ${data.name ?? ''}`), { status: r.status, kind: data.name });
    return { ok: r.ok, data };
  };
  const segments = async () => {
    const { data } = await call('GET', '/segments?limit=100');
    return Object.fromEntries(Object.entries(SEGMENTS).map(([k, name]) => [k, data.data.find((s) => s.name === name)?.id]));
  };
  return {
    call, segments,
    // Puts someone on one list and takes them off the other. Works for new people, and for people who left before.
    async join(email, often) {
      const ids = await segments(); if (!ids[often]) throw new Error(`Resend has no list called "${SEGMENTS[often]}"`);
      const at = `/contacts/${encodeURIComponent(email)}`; const other = ids[often === 'daily' ? 'weekly' : 'daily'];
      const known = await call('PATCH', at, { unsubscribed: false }, [404]);
      if (!known.ok) await call('POST', '/contacts', { email, unsubscribed: false });
      await call('POST', `${at}/segments/${ids[often]}`, undefined, [409]);
      if (other) await call('DELETE', `${at}/segments/${other}`, undefined, [404]);
    },
  };
}
