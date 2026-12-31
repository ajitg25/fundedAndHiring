// The home and jobs pages start with funded startups only where we know who raised money. Everywhere else that list
// has no local jobs, so they start with every company. Cloudflare reads the country from the visitor's IP address.
const FUNDING_KNOWN = new Set(['IN']);
export const startsFunded = (country) => FUNDING_KNOWN.has(country);

export const startPage = (everyone) => async ({ request, env, next }) => {
  if (startsFunded(request.cf?.country)) return next();
  try {
    const page = await env.ASSETS.fetch(new Request(new URL(everyone, request.url), request));
    if (page.ok || page.status === 304) return page;
  } catch (e) { console.error('start page failed', e.message); }
  return next();
};
