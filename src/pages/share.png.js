// The picture shown when any page without its own picture is shared.
import { logo, png } from '../lib/picture.js';
export const GET = () => png(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Bricolage Grotesque" font-weight="800" fill="#1d2a6b">
<rect width="1200" height="630" fill="#f7f9fc"/><rect x="69" y="69" width="1087" height="517" rx="14"/><rect x="57.5" y="57.5" width="1085" height="515" rx="14" fill="#d9efe3" stroke="#1d2a6b" stroke-width="3"/>
<g transform="translate(115 107) scale(.875)">${logo}</g><text x="187" y="147" font-size="35">Funded &amp; Hiring</text>
<g font-size="82" letter-spacing="-3.5"><text x="115" y="284">The cheque cleared. Now</text><text x="115" y="370">they need people.</text></g>
<text x="115" y="519" font-weight="500" font-size="32">Startups with fresh funding and open jobs</text>
<g transform="rotate(-7 964 481)" fill="#c2321f"><rect x="842" y="445" width="244" height="72" rx="8" fill="none" stroke="#c2321f" stroke-width="5"/><text x="964" y="494" text-anchor="middle" font-size="37">Hiring now</text></g></svg>`);
