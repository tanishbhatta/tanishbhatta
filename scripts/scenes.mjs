import { FLAG, FOCUS, TOOLS } from './config.mjs';
import { svg, fontCss, n, mix, random, shortDate } from './svg.mjs';

// Moving 3D scenes. GitHub strips JavaScript from images, so each one is projected
// here and stored as keyframes: every object on a ring shares one path and simply
// starts at a different point along it.

const INK = '#10203A';
const NIGHT = '#101A3C';

const frame = (w, h, fill, body, defs = '') =>
  `<defs><clipPath id="f"><rect width="${w}" height="${h}" rx="8"/></clipPath>${defs}</defs><g clip-path="url(#f)"><rect width="${w}" height="${h}" fill="${fill}"/>${body}</g>`;

// Where a point on a horizontal ring lands on screen, seen from slightly above.
function onRing(angle, radius, tilt, lens) {
  const z = radius * Math.cos(angle);
  const p = lens / (lens - z * Math.cos(tilt));
  return { x: radius * Math.sin(angle) * p, y: z * Math.sin(tilt) * p, s: p, z };
}
const place = (p) => `transform:translate(${n(p.x)}px,${n(p.y)}px) scale(${p.s.toFixed(3)})`;

// --- Streak: every day of the longest run, on a turntable --------------------
export function streaks(days) {
  let run = [], best = [];
  for (const d of days) {
    run = d.count ? [...run, d] : [];
    if (run.length >= best.length) best = run;
  }
  // Today may simply not have happened yet, so an empty last day does not end a run.
  let i = days.length - 1;
  if (i >= 0 && !days[i].count) i--;
  let current = 0;
  while (i >= 0 && days[i].count) { current++; i--; }
  return { best, current };
}

export function streak({ days, narrow }) {
  const { best, current } = streaks(days);
  const W = narrow ? 410 : 840, H = narrow ? 400 : 440;
  const R = narrow ? 158 : 318, cy = narrow ? 272 : 268, tilt = 0.36, lens = R * 4.2;
  const shown = best.slice(-72);
  const slots = Math.max(shown.length + 5, 30); // the gap marks where the run starts and ends
  const turn = 40, steps = 72;
  const colW = narrow ? 8 : 15, tall = narrow ? 62 : 104;
  const most = Math.max(...shown.map((d) => d.count), 1);

  // Split the ring into quarters, each drawn in its own back-to-front order.
  const quarters = [
    { name: 'fr', from: 0, order: -1 }, { name: 'br', from: 1, order: 1 },
    { name: 'bl', from: 2, order: -1 }, { name: 'fl', from: 3, order: 1 },
  ];
  let css = fontCss('display', 'text', 'strong');
  for (const q of quarters) {
    let k = '';
    for (let j = 0; j <= steps; j++) {
      const p = onRing((j / steps) * 2 * Math.PI, R, tilt, lens);
      const pct = (j / steps) * 100, quarter = steps / 4;
      const start = q.from * quarter, stop = start + quarter;
      const inside = j >= start && j <= stop;
      if (j === start && j) k += `${(pct - 0.01).toFixed(2)}%{visibility:hidden}`;
      k += `${pct.toFixed(2)}%{${place(p)};visibility:${inside && j !== stop ? 'visible' : 'hidden'}}`;
    }
    css += `.${q.name}{animation:${q.name} ${turn}s linear infinite}@keyframes ${q.name}{${k}}`;
  }

  const column = (d) => {
    const h = 8 + (tall - 8) * Math.sqrt(d.count / most), r = colW / 2, e = r * 0.42;
    const base = mix('#DD4A2C', FLAG.yellow, Math.min(Math.sqrt(d.count / most) * 1.1, 1));
    const shadow = '#6B1220';
    const body = (x0, x1, c) => `<path fill="${c}" d="M${n(x0)} ${n(-h)}V0H${n(x1)}V${n(-h)}z"/>`;
    return `<ellipse rx="${n(r)}" ry="${n(e)}" fill="${mix(base, shadow, 0.5)}"/>${body(-r, 0.1, mix(base, shadow, 0.42))}${body(0, r, base)}<ellipse cy="${n(-h)}" rx="${n(r)}" ry="${n(e)}" fill="${mix(base, '#FFFFFF', 0.45)}"/>`;
  };
  const defs = shown.map((d, k) => `<g id="d${k}">${column(d)}</g>`).join('');
  const layer = (q) => {
    const list = shown.map((_, k) => {
      const part = k / slots;
      const quarter = Math.floor(part * 4) % 4;
      const p = onRing(part * 2 * Math.PI, R, tilt, lens);
      return `<use href="#d${k}" class="${q.name}" style="${place(p)};visibility:${quarter === q.from ? 'visible' : 'hidden'};animation-delay:${(-part * turn).toFixed(2)}s"/>`;
    });
    return (q.order < 0 ? list.reverse() : list).join('');
  };
  const [fr, br, bl, fl] = quarters.map(layer);

  // The turntable itself, with its rim.
  const disc = (r) => {
    const a = onRing(0, r, tilt, lens), b = onRing(Math.PI, r, tilt, lens);
    const ry = (a.y - b.y) / 2;
    return { c: (a.y + b.y) / 2, rx: r * 1.03, ry };
  };
  const outer = disc(R + colW * 1.6), inner = disc(R - colW * 1.6);
  const ellipse = (d, dy, attrs) => `<ellipse cy="${n(d.c + dy)}" rx="${n(d.rx)}" ry="${n(d.ry)}" ${attrs}/>`;
  const table = ellipse(outer, 9, 'fill="#070D24"') + ellipse(outer, 0, 'fill="#23336B"') + ellipse(inner, 0, 'fill="#182552"');

  const size = narrow ? 116 : 196;
  const number = `<text class="display" y="${narrow ? 22 : 34}" font-size="${size}" letter-spacing="-3" text-anchor="middle" fill="#fff">${best.length}</text>`;
  const x = narrow ? 24 : 36;
  const dates = best.length ? `${shortDate(best[0].date)} to ${shortDate(best.at(-1).date)}` : '';
  const now = `Current streak: ${current} ${current === 1 ? 'day' : 'days'}`;
  const text =
    `<text class="display" x="${x}" y="${narrow ? 46 : 60}" font-size="${narrow ? 30 : 36}" fill="#fff">Days in a row</text>` +
    `<text class="text" x="${x + 1}" y="${narrow ? 70 : 88}" font-size="${narrow ? 15 : 18}" fill="#D5DCF2">${dates}</text>` +
    (narrow
      ? `<text class="text" x="${x + 1}" y="91" font-size="15" fill="#D5DCF2">${now}</text>`
      : `<text class="strong" x="${W - 36}" y="58" font-size="18" text-anchor="end" fill="${FLAG.yellow}">${now}</text>`);
  return svg({
    w: W, h: H, css,
    title: `My longest GitHub streak is ${best.length} days in a row, ${dates}. ${now}. Animation: a turntable with one column for each of those days, taller for more contributions.`,
    body: frame(W, H, NIGHT, `<g transform="translate(${W / 2} ${cy})">${table}${br}${bl}${number}${fr}${fl}</g>${text}`, defs),
  });
}

// --- What I'm working on: a staircase with a ball working its way up ---------
export function stairs(narrow) {
  const W = narrow ? 410 : 840, H = narrow ? 400 : 430;
  const depth = narrow ? 48 : 84, rise = narrow ? 40 : 34, wide = narrow ? 78 : 190;
  const [cx, sx] = [0.866, 0.5];
  const x0 = narrow ? 158 : 300, y0 = narrow ? 322 : 318;
  // along = up the stairs, across = along each tread, up = height
  const at = (along, across, up) => [x0 + (along + across) * cx, y0 + (across - along) * sx - up];
  const poly = (pts, fill) => `<path d="M${pts.map((p) => p.map(n).join(' ')).join('L')}z" fill="${fill}" stroke="${fill}" stroke-width=".6"/>`;
  const colours = [FLAG.blue, FLAG.red, FLAG.green, FLAG.yellow];
  const here = FOCUS.findIndex((f) => f.now);
  const SKY = '#CFE6F5';

  let blocks = '';
  let labels = '';
  for (let k = FOCUS.length - 1; k >= 0; k--) {
    // Steps I haven't reached yet are faded into the sky.
    const face = (t, towards) => mix(mix(colours[k % 4], towards, t), SKY, k <= here ? 0 : 0.45);
    const dark = ['#0A1E45', '#4A0A10', '#06331D', '#A34E00'][k % 4];
    const a0 = k * depth, a1 = a0 + depth, top = (k + 1) * rise;
    const ground = -60;
    blocks += poly([at(a0, wide, ground), at(a1, wide, ground), at(a1, wide, top), at(a0, wide, top)], face(0.5, dark));
    blocks += poly([at(a0, 0, ground), at(a0, wide, ground), at(a0, wide, top), at(a0, 0, top)], face(0.18, dark));
    blocks += poly([at(a0, 0, top), at(a0, wide, top), at(a1, wide, top), at(a1, 0, top)], face(0.22, '#FFFFFF'));
    const [lx, ly] = at(a0, 0, top);
    const tx = lx - (narrow ? 8 : 16), f = FOCUS[k];
    labels += `<text class="strong" x="${n(tx)}" y="${n(ly + (narrow ? 12 : 4))}" font-size="${narrow ? 14 : 19}" text-anchor="end" fill="${INK}">${narrow ? f.short ?? f.name : f.name}</text>`;
    if (!narrow) labels += `<text class="text" x="${n(tx)}" y="${n(ly + 24)}" font-size="15" text-anchor="end" fill="${INK}">${f.note}</text>`;
  }

  // The ball hops step to step, then drops back to the bottom.
  const spot = (k) => at((k + 0.5) * depth, wide * 0.5, (k + 1) * rise);
  const count = FOCUS.length, r = narrow ? 11 : 17, hop = narrow ? 34 : 52;
  let ball = '', shade = '';
  const total = count + 0.6;
  const key = (t, x, y, s, o = 1) => `${((t / total) * 100).toFixed(2)}%{transform:translate(${n(x)}px,${n(y)}px) scale(${s});opacity:${o}}`;
  for (let k = 0; k < count; k++) {
    const a = spot(k), b = spot(Math.min(k + 1, count - 1));
    for (let j = 0; j < 10; j++) {
      const t = j / 10;
      const squash = j === 0 ? '1.16,.8' : j === 1 || j === 9 ? '.95,1.06' : '1,1';
      ball += key(k + t, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - r - hop * 4 * t * (1 - t), squash);
    }
    shade += key(k, ...a, 1, 0.35) + key(k + 0.35, ...a, 0.5, 0.12) + key(k + 0.5, ...a, 0.5, 0) + key(k + 0.501, ...b, 0.5, 0) + key(k + 0.7, ...b, 0.6, 0.15);
  }
  const [last, first] = [spot(count - 1), spot(0)];
  ball += key(count, last[0], last[1] - r, '1.16,.8') + key(count + 0.12, last[0], last[1] - r, '0,0', 0) + key(count + 0.13, first[0], first[1] - r - 150, '1,1', 0) + key(count + 0.25, first[0], first[1] - r - 130, '1,1') + `100%{transform:translate(${n(first[0])}px,${n(first[1] - r)}px) scale(1.16,.8);opacity:1}`;
  shade += key(count, ...last, 1, 0.35) + key(count + 0.12, ...last, 0.2, 0) + key(count + 0.13, ...first, 0.4, 0) + `100%{transform:translate(${n(first[0])}px,${n(first[1])}px) scale(1);opacity:.35}`;
  const rest = spot(here);
  const css = fontCss('display', 'text', 'strong') +
    `.ball{transform:translate(${n(rest[0])}px,${n(rest[1] - r)}px);animation:ball 6.4s linear infinite}@keyframes ball{${ball}}
.shade{transform:translate(${n(rest[0])}px,${n(rest[1])}px);opacity:.35;animation:shade 6.4s linear infinite}@keyframes shade{${shade}}
.cloth{animation:cloth 1.8s ease-in-out infinite alternate}@keyframes cloth{from{transform:skewY(-7deg)}to{transform:skewY(6deg) scaleX(.94)}}`;

  // A flag marks the step I'm on now.
  const [fx, fy] = at((here + 0.5) * depth, wide * 0.88, (here + 1) * rise);
  const pole = narrow ? 50 : 74, fw = narrow ? 38 : 54, fh = narrow ? 20 : 28;
  const flag = `<g transform="translate(${n(fx)} ${n(fy)})"><path d="M0 0V${-pole}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><g transform="translate(1 ${-pole})"><g class="cloth"><rect width="${fw}" height="${fh}" fill="#fff" stroke="${INK}" stroke-width="1.2"/><text class="strong" x="${fw / 2}" y="${n(fh * 0.7)}" font-size="${narrow ? 13 : 17}" text-anchor="middle" fill="${INK}">Now</text></g></g></g>`;
  return svg({
    w: W, h: H, css,
    title: `What I'm working on, as steps: ${FOCUS.map((f) => `${f.name}${f.now ? ' (now)' : ''}`).join(', ')}. Animation: a ball bouncing up a staircase.`,
    body: frame(W, H, SKY, `${blocks}${labels}${flag}<ellipse class="shade" rx="${r}" ry="${n(r * 0.5)}" fill="${INK}"/><g class="ball"><circle r="${r}" fill="url(#b)"/></g>`,
      `<radialGradient id="b" cx=".36" cy=".3"><stop stop-color="#fff"/><stop offset=".45" stop-color="#F3F6FA"/><stop offset="1" stop-color="#93A7C4"/></radialGradient>`),
  });
}

// --- Tools: a globe of words --------------------------------------------------
export function globe() {
  const W = 410, H = 400, R = 136, cy = 232, tilt = 0.3, lens = 560, steps = 48, turn = 26;
  const rings = [[0.82, 3], [0.42, 5], [0, 5], [-0.42, 5], [-0.82, 3]];
  let css = fontCss('display', 'strong');
  let words = '';
  let t = 0;
  rings.forEach(([lat, count], k) => {
    const radius = R * Math.cos(lat) * 1.06, height = -R * Math.sin(lat) * Math.cos(tilt);
    const pos = (a) => { const p = onRing(a, radius, tilt, lens); return { ...p, y: p.y + height }; };
    const fade = (p) => n(0.2 + 0.8 * Math.min(Math.max((p.z / R + 0.35) / 0.9, 0), 1));
    let keys = '';
    for (let j = 0; j <= steps; j++) {
      const p = pos((j / steps) * 2 * Math.PI);
      keys += `${((j / steps) * 100).toFixed(1)}%{${place(p)};opacity:${fade(p)}}`;
    }
    css += `.w${k}{animation:w${k} ${turn}s linear infinite}@keyframes w${k}{${keys}}`;
    for (let j = 0; j < count && t < TOOLS.length; j++, t++) {
      const part = (j / count + k * 0.13) % 1;
      const p = pos(part * 2 * Math.PI);
      words += `<text class="strong w${k}" style="${place(p)};opacity:${fade(p)};animation-delay:${n(-part * turn)}s" text-anchor="middle" y="6" font-size="${t < 0 ? 22 : 18}" fill="${INK}">${TOOLS[t]}</text>`;
    }
  });
  // Meridians squeeze and stretch as the sphere turns.
  const lines = 5;
  let squeeze = '';
  for (let j = 0; j <= 24; j++) squeeze += `${n((j / 24) * 100)}%{transform:scaleX(${Math.cos((j / 24) * Math.PI).toFixed(3)})}`;
  css += `.m{animation:m ${turn / 2}s linear infinite}@keyframes m{${squeeze}}`;
  let wire = `<circle r="${R}"/>`;
  for (let j = 0; j < lines; j++) wire += `<circle class="m" style="transform:scaleX(${Math.cos((j / lines) * Math.PI).toFixed(3)});animation-delay:${n((-j / lines) * (turn / 2))}s" r="${R}" vector-effect="non-scaling-stroke"/>`;
  for (const [lat] of rings) wire += `<ellipse cy="${n(-R * Math.sin(lat) * Math.cos(tilt))}" rx="${n(R * Math.cos(lat))}" ry="${n(R * Math.cos(lat) * Math.sin(tilt))}"/>`;
  return svg({
    w: W, h: H, css,
    title: `What I work with: ${TOOLS.join(', ')}. Animation: a turning globe of these words.`,
    body: frame(W, H, FLAG.yellow, `<text class="display" x="24" y="46" font-size="30" fill="${INK}">What I work with</text><g transform="translate(${W / 2} ${cy})"><circle r="${R}" fill="#FFF" opacity=".22"/><g fill="none" stroke="${INK}" stroke-opacity=".26">${wire}</g>${words}</g>`),
  });
}

// --- When I code: commit hours as a city at night ----------------------------
export function skyline(hours) {
  const W = 410, H = 400, x0 = 22, step = 15.2, bw = 11.4, side = 4.2, ground = 352, tall = 206;
  const most = Math.max(...hours, 1);
  const peak = hours.indexOf(Math.max(...hours));
  const clock = (h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
  let city = '';
  hours.forEach((count, h) => {
    const x = x0 + h * step, height = 5 + (tall * count) / most, y = ground - height;
    const c = h === peak ? FLAG.red : h >= 6 && h < 18 ? '#4D86DB' : '#33509C';
    let lit = '';
    for (let wy = 0; wy * 9 < height - 12; wy++) for (let wx = 0; wx < 2; wx++) {
      const q = random(h * 3 + wx, wy, 91);
      if (q < 0.34) continue;
      lit += `<rect${q > 0.82 ? ` class="win" style="animation-delay:${n(-q * 40 + 30)}s"` : ''} x="${n(x + 2.2 + wx * 4)}" y="${n(y + 6 + wy * 9)}" width="2.8" height="4" fill="${FLAG.yellow}"/>`;
    }
    city += `<g class="tower" style="animation-delay:${n(h * 0.05)}s"><path fill="${mix(c, NIGHT, 0.5)}" d="M${n(x + bw)} ${n(y)}l${side} -3.4V${n(ground - 3.4)}l${-side} 3.4z"/><path fill="${mix(c, '#FFFFFF', 0.4)}" d="M${n(x)} ${n(y)}l${side} -3.4h${bw}l${-side} 3.4z"/><rect x="${n(x)}" y="${n(y)}" width="${bw}" height="${n(height)}" fill="${c}"/>${lit}</g>`;
  });
  let stars = '';
  for (let i = 0; i < 34; i++) stars += `<circle class="${i % 3 ? '' : 'win'}" style="animation-delay:${n(-random(i, 5, 71) * 6)}s" cx="${n(random(i, 1, 71) * W)}" cy="${n(84 + random(i, 2, 71) * 130)}" r="${n(0.5 + random(i, 3, 71) * 0.7)}" fill="#fff" opacity=".7"/>`;
  const marks = [0, 6, 12, 18].map((h) => `<text class="text" x="${n(x0 + h * step)}" y="${ground + 24}" font-size="14" fill="#D5DCF2">${['Midnight', '6am', 'Noon', '6pm'][h / 6]}</text>`).join('');
  const css = fontCss('display', 'text') +
    `.tower{transform-origin:0 ${ground}px;animation:tower 1.1s cubic-bezier(.2,.8,.2,1) both}@keyframes tower{from{transform:scaleY(.1)}}
.win{animation:win 6s ease-in-out infinite}@keyframes win{0%,60%,100%{opacity:1}75%,85%{opacity:.12}}
.moon{offset-path:path('M-30 190Q205 20 440 190');offset-rotate:0deg;offset-distance:68%;animation:moon 48s linear infinite}@keyframes moon{from{offset-distance:0%}to{offset-distance:100%}}`;
  return svg({
    w: W, h: H, css,
    title: `When I code, by hour in Kathmandu. Busiest around ${clock(peak)}. Animation: a city skyline where each tower is one hour of the day.`,
    body: frame(W, H, NIGHT, `${stars}<g class="moon"><circle r="15" fill="#FFF3D6"/><circle cx="-5" cy="-3" r="3" fill="#E6D7B4"/><circle cx="5" cy="5" r="2.2" fill="#E6D7B4"/></g><text class="display" x="24" y="46" font-size="30" fill="#fff">When I code</text><text class="text" x="25" y="70" font-size="15" fill="#D5DCF2">Busiest around ${clock(peak)}, Kathmandu time</text>${city}<path d="M0 ${ground}H${W}" stroke="#4A5FA5" stroke-width="1.5"/>${marks}`),
  });
}
