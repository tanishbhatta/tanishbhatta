import { FLAG } from './config.mjs';
import { svg, fontCss, n, noise } from './svg.mjs';

const INK = '#10203A';
const W = 410, H = 250;

const heading = (title, lines, ink, x = 24) =>
  `<text class="display" x="${x}" y="46" font-size="30" fill="${ink}">${title}</text>` +
  lines.map((l, i) => `<text class="text" x="${x + 1}" y="${70 + i * 19}" font-size="15" fill="${ink}">${l}</text>`).join('');

const frame = (w, h, fill, body) =>
  `<defs><clipPath id="f"><rect width="${w}" height="${h}" rx="8"/></clipPath></defs><g clip-path="url(#f)"><rect width="${w}" height="${h}" fill="${fill}"/>${body}</g>`;

// --- Bato Khulla: a traveller meets a landslide and takes the safe road ------
export function batoKhulla(narrow) {
  const w = narrow ? W : 840, h = narrow ? 400 : 300;
  const [ox, oy] = narrow ? [-8, 128] : [400, 16];
  const contours = contourLines(w, h, 12);
  const main = 'M40 210C80 150 110 190 150 150S210 80 262 96S340 110 384 52';
  const before = 'M40 210C80 150 110 190 150 150';
  const detour = 'C190 190 232 226 286 200S330 110 384 52';
  const css = fontCss('display', 'text', 'strong') +
    `.walk{offset-path:path('${before}${detour}');offset-rotate:0deg;offset-distance:100%;animation:walk 11s infinite}
@keyframes walk{0%,4%{offset-distance:0%;animation-timing-function:ease-in-out}26%,48%{offset-distance:28%;animation-timing-function:ease-in-out}80%,100%{offset-distance:100%}}
.slide{animation:slide 11s infinite}@keyframes slide{0%,20%{opacity:0;transform:translateY(-34px)}25%,96%{opacity:1;transform:none}100%{opacity:0}}
.safe{stroke-dasharray:1;animation:safe 11s infinite}@keyframes safe{0%,34%{stroke-dashoffset:1}47%,96%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
.s2{animation:s2 11s infinite}@keyframes s2{0%,36%{opacity:0}46%,96%{opacity:1}100%{opacity:0}}`;
  const map = `<g transform="translate(${ox} ${oy})" fill="none" stroke-linecap="round">
<path d="${main}" stroke="#0E2C5E" stroke-width="11"/><path d="${main}" stroke="#fff" stroke-width="5"/>
<path d="M150 150${detour}" stroke="#0E2C5E" stroke-width="11" class="s2"/><path class="safe" pathLength="1" d="M150 150${detour}" stroke="${FLAG.yellow}" stroke-width="5"/>
<g class="slide"><path d="M196 110L216 70L240 108z" fill="${FLAG.red}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M217 84v10M217 101v.2" stroke="#fff" stroke-width="3.4"/>
<text class="strong" x="206" y="58" font-size="16" fill="#fff" text-anchor="middle">Landslide, road blocked</text></g>
<text class="strong s2" x="296" y="228" font-size="16" fill="${FLAG.yellow}" text-anchor="middle">Take this road</text>
<circle cx="40" cy="210" r="7" fill="#fff"/><circle cx="384" cy="52" r="7" fill="#fff"/>
<g class="walk"><circle r="11" fill="${FLAG.yellow}" stroke="#0E2C5E" stroke-width="3"/></g></g>`;
  const x = narrow ? 24 : 36;
  const lines = narrow
    ? ['Reads landslide posts in Nepali or English', 'and tells travellers: go, wait, or reroute.']
    : ['Reads landslide posts in Nepali, English', 'or a mix, and tells travellers in one tap:', 'go, wait, or take another road.', '', 'Still opens when the signal drops.', 'Built by a team of four students.'];
  const text = `<text class="display" x="${x}" y="${narrow ? 54 : 82}" font-size="${narrow ? 40 : 54}" fill="#fff">Bato Khulla?</text>` +
    lines.map((l, i) => `<text class="text" x="${x + 1}" y="${(narrow ? 82 : 118) + i * (narrow ? 21 : 24)}" font-size="${narrow ? 17 : 19}" fill="#fff">${l}</text>`).join('');
  return svg({
    w, h, css,
    title: 'Bato Khulla: an app that reads landslide posts in Nepali or English and tells travellers whether to go, wait or take another road. Animation: a traveller reaches a blocked road and is sent along a safe one.',
    body: frame(w, h, FLAG.blue, `<path d="${contours}" fill="none" stroke="#fff" stroke-opacity=".16"/>${map}${text}`),
  });
}

// Marching squares over the same noise the terrain uses.
function contourLines(w, h, size) {
  let d = '';
  const f = (i, j) => noise(i / 8, j / 8, 41) + 0.35 * noise(i / 3.5, j / 3.5, 43);
  for (let level = 0.25; level < 1.2; level += 0.11) {
    for (let j = 0; j * size < h; j++) for (let i = 0; i * size < w; i++) {
      const v = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)];
      const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const hit = [];
      for (let k = 0; k < 4; k++) {
        const m = (k + 1) % 4;
        if (v[k] > level === v[m] > level) continue;
        const t = (level - v[k]) / (v[m] - v[k]);
        hit.push([0, 1].map((q) => Math.round((at[k][q] + (at[m][q] - at[k][q]) * t) * size)));
      }
      for (let k = 0; k + 1 < hit.length; k += 2) d += `M${hit[k].join(' ')}L${hit[k + 1].join(' ')}`;
    }
  }
  return d;
}

// --- LeetCode: steps through 3Sum exactly as 0015-3sum/solution.cpp does -----
function threeSum(a) {
  const steps = [];
  for (let i = 0; i < a.length; i++) {
    if (i && a[i] === a[i - 1]) continue;
    let [l, r] = [i + 1, a.length - 1];
    while (l < r) {
      const sum = a[i] + a[l] + a[r];
      steps.push({ i, l, r, sum });
      if (sum === 0) {
        l++; r--;
        while (l < r && a[l] === a[l - 1]) l++;
        while (l < r && a[r] === a[r + 1]) r--;
      } else if (sum > 0) r--;
      else l++;
    }
  }
  return steps;
}

export function leetcode(solved) {
  const a = [-4, -1, -1, 0, 1, 2];
  const steps = threeSum(a);
  const cell = 56, x0 = (W - cell * a.length) / 2, y0 = 124;
  const pct = (k) => n((k / steps.length) * 100);
  const move = (name, key) =>
    `@keyframes ${name}{${steps.map((s, k) => `${pct(k)}%,${n(((k + 0.8) / steps.length) * 100)}%{transform:translateX(${s[key] * cell}px)}`).join('')}100%{transform:translateX(${steps[0][key] * cell}px)}}`;
  const show = (k) =>
    `@keyframes q${k}{0%{opacity:${k ? 0 : 1}}${k ? `${pct(k)}%{opacity:1}` : ''}${k < steps.length - 1 ? `${pct(k + 1)}%{opacity:0}` : ''}100%{opacity:${k === steps.length - 1 ? 1 : 0}}}`;
  const dur = steps.length * 1.5;
  // Without animation, rest on the first match.
  const rest = steps.findIndex((s) => s.sum === 0);
  const css = fontCss('display', 'text', 'strong') +
    ['i', 'l', 'r'].map((k) => `.p${k}{transform:translateX(${steps[rest][k] * cell}px);animation:p${k} ${dur}s infinite}${move('p' + k, k)}`).join('') +
    steps.map((_, k) => `.q${k}{opacity:${k === rest ? 1 : 0};animation:q${k} ${dur}s step-end infinite}${show(k)}`).join('');
  const cells = a.map((v, k) =>
    `<rect x="${x0 + k * cell + 2}" y="${y0}" width="${cell - 4}" height="46" rx="3" fill="none" stroke="${INK}" stroke-width="1.6"/><text class="strong" x="${x0 + (k + 0.5) * cell}" y="${y0 + 31}" font-size="22" text-anchor="middle" fill="${INK}">${v}</text>`).join('');
  const pointer = (k, name, colour) =>
    `<g class="p${k}"><rect x="${x0 + 2}" y="${y0}" width="${cell - 4}" height="46" rx="3" fill="${colour}" fill-opacity=".2" stroke="${colour}" stroke-width="3"/><text class="strong" x="${x0 + cell / 2}" y="${y0 + 64}" font-size="15" text-anchor="middle" fill="${colour}">${name}</text></g>`;
  const sums = steps.map((s, k) => {
    const t = [a[s.i], a[s.l], a[s.r]].map((v, m) => (m && v < 0 ? `(${v})` : v)).join(' + ');
    const next = s.sum === 0 ? 'found one' : s.sum < 0 ? 'too small, so left++' : 'too big, so right--';
    return `<text class="strong q${k}" x="${W / 2}" y="224" font-size="17" text-anchor="middle" fill="${s.sum === 0 ? FLAG.green : INK}">${t} = ${s.sum}, ${next}</text>`;
  }).join('');
  return svg({
    w: W, h: H, css,
    title: `LeetCode solutions: ${solved} problems solved in C++ and Python, each with a write-up. Animation: the two-pointer search from my 3Sum solution.`,
    body: frame(W, H, FLAG.white, heading('LeetCode solutions', [`${solved} problems in C++ and Python, each with`, 'a write-up of why the solution works.'], INK) +
      cells + pointer('i', 'i', FLAG.blue) + pointer('l', 'left', FLAG.red) + pointer('r', 'right', FLAG.green) + sums),
  });
}

// --- Terminal Pong: the real 40x20 board, one character per step -------------
export function pong() {
  const cw = 9, ch = 7.2, bx = (W - 40 * cw) / 2, by = 94;
  const tick = 0.085, total = 1482, start = `animation-delay:-${390 * 0.085}s`; // lcm of both bounce periods, so the loop is seamless
  const ballY = (t) => { const m = t % 38; return m < 19 ? m : 38 - m; };
  const paddle = (name, offset) => {
    const hits = [];
    for (let t = offset; t < total; t += 78) hits.push(t);
    const pos = (t) => n(Math.min(Math.max(ballY(t) - 2, 1), 15) * ch);
    const frames = hits.map((t) => `${((t / total) * 100).toFixed(2)}%{transform:translateY(${pos(t)}px)}`);
    const wrap = offset ? `0%,100%{transform:translateY(${n((+pos(hits[0]) + +pos(hits.at(-1))) / 2)}px)}` : `100%{transform:translateY(${pos(0)}px)}`;
    return `.${name}{transform:translateY(${8 * ch}px);animation:${name} ${n(total * tick)}s ease-in-out infinite;${start}}@keyframes ${name}{${frames.join('')}${wrap}}`;
  };
  const css = fontCss('display', 'text') + paddle('lp', 0) + paddle('rp', 39) +
    `.bx{transform:translateX(${20 * cw}px);animation:bx ${(39 * tick).toFixed(3)}s steps(39) infinite alternate;${start}}@keyframes bx{from{transform:none}to{transform:translateX(${39 * cw}px)}}
.by{transform:translateY(${10 * ch}px);animation:by ${(19 * tick).toFixed(3)}s steps(19) infinite alternate;${start}}@keyframes by{from{transform:none}to{transform:translateY(${19 * ch}px)}}`;
  const dashes = (y) => `<path d="M${bx} ${n(y)}h${40 * cw}" stroke-width="2" stroke-dasharray="${cw - 3} 3"/>`;
  const bat = (name, x) => `<path class="${name}" d="M${n(x)} ${by}v${n(4 * ch)}" stroke-width="4" stroke-dasharray="${n(ch - 1.4)} 1.4"/>`;
  return svg({
    w: W, h: H, css,
    title: 'Terminal Pong: Pong in plain C++, drawn with keyboard characters on a 40 by 20 grid, with no game engine. Animation: a rally on that grid.',
    body: frame(W, H, FLAG.red, heading('Terminal Pong', ['Plain C++, no game engine. A 40×20 grid of text.'], '#fff') +
      `<g fill="none" stroke="#fff">${dashes(by - 3)}${dashes(by + 20 * ch + 1)}${bat('lp', bx + cw / 2)}${bat('rp', bx + 39.5 * cw)}<g class="bx"><g class="by"><circle cx="${bx + cw / 2}" cy="${n(by + ch / 2)}" r="4" stroke-width="2.2"/></g></g></g>`),
  });
}

// --- Naulo Pusta portal: a form is filled in, then accepted ------------------
export function portal() {
  const css = fontCss('display', 'text', 'strong') +
    `.l{animation:l 8s infinite;transform-origin:0 0}@keyframes l{0%,6%{transform:scaleX(0)}18%,96%{transform:none}100%{transform:scaleX(0)}}
.stamp{transform-origin:128px 112px;animation:stamp 8s infinite}@keyframes stamp{0%,52%{opacity:0;transform:scale(1.9)}57%,96%{opacity:1;transform:none}100%{opacity:0}}`;
  const field = (y, w, k) =>
    `<rect x="18" y="${y}" width="154" height="20" rx="2" fill="none" stroke="#9FB1AB" stroke-width="1.3"/><g transform="translate(25 ${y + 8})"><rect class="l" style="animation-delay:${k * 0.7}s" width="${w}" height="5" fill="${INK}"/></g>`;
  return svg({
    w: W, h: H, css,
    title: 'Naulo Pusta application portal: forms, sign-in, status tracking and an admin panel for a youth-led education NGO. Animation: an application is filled in and stamped accepted.',
    body: frame(W, H, FLAG.green,
      `<g transform="translate(206 78) rotate(5)"><rect width="190" height="220" rx="3" fill="#fff"/><text class="strong" x="18" y="30" font-size="16" fill="${INK}">Application</text>${field(42, 96, 0)}${field(72, 122, 1)}${field(102, 70, 2)}
<g class="stamp"><g transform="rotate(-13 128 112)"><rect x="72" y="92" width="112" height="38" rx="4" fill="#fff" fill-opacity=".9" stroke="${FLAG.red}" stroke-width="3.5"/><text class="display" x="128" y="119" font-size="25" text-anchor="middle" fill="${FLAG.red}">Accepted</text></g></g></g>` +
      heading('Naulo Pusta portal', [], '#fff') +
      ['Takes applications for', 'the education NGO I', 'founded: forms, sign-in,', 'status tracking and an', 'admin panel.'].map((l, i) => `<text class="text" x="25" y="${84 + i * 21}" font-size="16" fill="#fff">${l}</text>`).join('')),
  });
}

// --- FilmBuddy: a row of posters sliding past, one at a time -----------------
export function filmBuddy() {
  const pw = 86, gap = 12, y = 106, ph = 124;
  const art = [
    [FLAG.blue, `<circle cx="43" cy="46" r="24" fill="${FLAG.yellow}"/><path d="M0 94L30 60L52 84L66 70L86 92V124H0z" fill="#0E2C5E"/>`],
    [FLAG.red, `<path d="M43 20L70 104H16z" fill="#fff"/><circle cx="43" cy="70" r="11" fill="${FLAG.red}"/>`],
    [INK, `<circle cx="43" cy="56" r="30" fill="none" stroke="#fff" stroke-width="5"/><circle cx="43" cy="56" r="14" fill="${FLAG.red}"/>`],
    [FLAG.green, `<path d="M0 30H86M0 54H86M0 78H86M0 102H86" stroke="${FLAG.yellow}" stroke-width="9"/><path d="M34 124V66a9 9 0 0118 0V124z" fill="${INK}"/>`],
    ['#fff', `<path d="M14 100V44L43 20L72 44V100z" fill="${FLAG.blue}"/><rect x="36" y="66" width="14" height="34" fill="${FLAG.yellow}"/>`],
  ];
  const step = pw + gap;
  const row = [...art, ...art].map(([bg, shape], k) =>
    `<g transform="translate(${k * step + 24} ${y})"><clipPath id="c${k}"><rect width="${pw}" height="${ph}" rx="3"/></clipPath><g clip-path="url(#c${k})"><rect width="${pw}" height="${ph}" fill="${bg}"/>${shape}</g></g>`).join('');
  const frames = art.map((_, k) => `${k * 20}%,${k * 20 + 14}%{transform:translateX(${-k * step}px)}`).join('');
  const css = fontCss('display', 'text') +
    `.row{animation:row 14s cubic-bezier(.6,0,.2,1) infinite}@keyframes row{${frames}100%{transform:translateX(${-5 * step}px)}}`;
  return svg({
    w: W, h: H, css,
    title: 'FilmBuddy: search films and browse what is trending, using the TMDB API. Animation: a row of film posters.',
    body: frame(W, H, FLAG.yellow, heading('FilmBuddy', ['Search films and browse what’s trending.'], INK) + `<g class="row">${row}</g>`),
  });
}
