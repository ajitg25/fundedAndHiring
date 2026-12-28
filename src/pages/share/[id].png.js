// The picture shown when a startup's link is shared.
import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { quiet, site } from '../../lib/data.js';
import { count, money, month } from '../../lib/jobs.js';
export const getStaticPaths = () => [...site.cheques, ...quiet].map((c) => ({ params: { id: c.id }, props: { c } }));
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const fontFiles = ['bricolage-800', 'bricolage-500', 'caveat-600'].map((f) => `src/assets/fonts/${f}.ttf`);
const logo = readFileSync('public/favicon.svg', 'utf8').replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
export const GET = ({ props: { c } }) => {
  const amount = c.usd ? money(c.usd) : 'Undisclosed'; const box = amount.length * (c.usd ? 38 : 27) + 48;
  const name = cut(c.name, 30); const size = Math.min(88, Math.floor((960 - box) / (name.length * 0.56)));
  const stamp = `${count(c.jobs.length, 'job').toUpperCase()} OPEN`; const wide = stamp.length * 25 + 56;
  const rings = (x, y) => Array.from({ length: 26 }, (_, i) => `<circle cx="${x}" cy="${y}" r="${(i + 2) * 22}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Bricolage Grotesque" fill="#1d2a6b"><defs><clipPath id="p"><rect x="60" y="60" width="1070" height="440" rx="10"/></clipPath></defs>
<rect width="1200" height="630" fill="#f7f9fc"/><rect x="74" y="74" width="1070" height="440" rx="10" fill="#f7f9fc" stroke="#1d2a6b" stroke-width="3"/><rect x="60" y="60" width="1070" height="440" rx="10" fill="#d9efe3" stroke="#1d2a6b" stroke-width="3"/>
<g clip-path="url(#p)" fill="none" stroke="#1d2a6b" stroke-opacity=".09" stroke-width="2">${rings(980, 560)}${rings(120, -20)}</g>
<g font-weight="500" font-size="28"><text x="100" y="120">Pay to</text><text x="1090" y="120" text-anchor="end">${month(c.month)}</text><text x="100" y="${392}">For</text><text x="1090" y="468" text-anchor="end">Backed by</text></g>
<text x="100" y="226" font-weight="800" font-size="${size}" letter-spacing="-2">${esc(name)}</text>
<rect x="${1090 - box}" y="154" width="${box}" height="88" fill="#fff" stroke="#1d2a6b" stroke-width="3"/><text x="${1090 - box / 2}" y="${c.usd ? 220 : 214}" text-anchor="middle" font-weight="800" font-size="${c.usd ? 62 : 44}">${amount}</text>
<path d="M100 258H1090" stroke="#1d2a6b" stroke-width="3"/>
<text x="100" y="432" font-weight="500" font-size="32">${esc(cut([c.stage, c.sector].filter(Boolean).join(', ') || 'Funding round', 26))}</text>
<text x="1090" y="428" text-anchor="end" font-family="Caveat" font-weight="600" font-size="46">${esc(cut(c.investors[0] ?? 'Investors not listed', 26))}</text>
${c.jobs.length ? `<g transform="rotate(-5 560 322)"><rect x="${560 - wide / 2}" y="282" width="${wide}" height="76" rx="8" fill="none" stroke="#c2321f" stroke-width="6"/><text x="560" y="336" text-anchor="middle" font-weight="800" font-size="42" fill="#c2321f">${stamp}</text></g>` : ''}
<g transform="translate(60 538) scale(.86)">${logo}</g><text x="130" y="578" font-weight="800" font-size="36">Funded &amp; Hiring</text><text x="1144" y="578" text-anchor="end" font-weight="500" font-size="28" fill="#59608a">fundedandhiring.pages.dev</text></svg>`;
  return new Response(new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Bricolage Grotesque' } }).render().asPng(), { headers: { 'content-type': 'image/png' } });
};
