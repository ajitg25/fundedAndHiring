// Turns an SVG into the PNG that link previews show.
import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
const fontFiles = ['bricolage-800', 'bricolage-500', 'caveat-600'].map((f) => `src/assets/fonts/${f}.ttf`);
export const logo = readFileSync('public/favicon.svg', 'utf8').replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
export const png = (svg) => new Response(new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Bricolage Grotesque' } }).render().asPng(), { headers: { 'content-type': 'image/png' } });
