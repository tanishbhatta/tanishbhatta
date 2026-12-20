import { readFileSync } from 'node:fs';

const font = (name) =>
  readFileSync(new URL(`./fonts/${name}.woff2`, import.meta.url)).toString('base64');
const FACES = { display: 800, text: 500, strong: 700, nepali: 600 };

// READMEs cannot load web fonts, so each image carries the small subsets it needs.
export const fontCss = (...names) =>
  names
    .map((n) => `@font-face{font-family:${n};font-weight:${FACES[n]};src:url(data:font/woff2;base64,${font(n)})}`)
    .join('') +
  names.map((n) => `.${n}{font-family:${n},'Arial Narrow',Arial,sans-serif;font-weight:${FACES[n]}}`).join('');

export const CALM = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';

export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const n = (v) => String(+v.toFixed(1));

export function svg({ w, h, title, css, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${css}${CALM}</style>${body}</svg>\n`;
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const [x, y] = [hex(a), hex(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export function ramp(stops, t) {
  const p = Math.min(Math.max(t, 0), 1) * (stops.length - 1);
  const i = Math.min(Math.floor(p), stops.length - 2);
  return mix(stops[i], stops[i + 1], p - i);
}

// Deterministic randomness: the same data always draws the same picture.
export function random(x, y = 0, seed = 1) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, y, seed = 1) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const s = (t) => t * t * (3 - 2 * t);
  const [u, v] = [s(x - i), s(y - j)];
  const a = random(i, j, seed), b = random(i + 1, j, seed);
  const c = random(i, j + 1, seed), d = random(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export const monthName = (date) => MONTHS[+date.slice(5, 7) - 1];
export const shortDate = (date) => `${+date.slice(8)} ${monthName(date)}`;
export const dayNumber = (date) => Date.parse(date) / 864e5;
