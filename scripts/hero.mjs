import { FLAG } from './config.mjs';
import { svg, fontCss, n, mix, ramp, random, noise, shortDate, monthName, dayNumber } from './svg.mjs';

// The contribution calendar as terrain: weeks run left to right, weekdays run
// front to back, and each day's count is the height of a summit at that spot.

const THEMES = {
  dark: {
    sky: ['#0B1230', '#1B2A57', '#4A5584', '#C58F8C'],
    haze: '#8E7C97',
    snow: ['#4B5A8C', '#8089B4', '#E3B9AE', '#FFE9D2'],
    rock: ['#1A2346', '#2B3560', '#5B5474', '#A67C78'],
    valley: ['#0F1832', '#16233F', '#25344F', '#44475F'],
    ink: '#FFFFFF', month: '#E3E8F7', floor: '#0B1230', rope: '#E9ECF6', mist: '#C9B4C0',
  },
  light: {
    sky: ['#5FA6DA', '#93C5E8', '#C8E2F2', '#EEF6FA'],
    haze: '#C9DFEC',
    snow: ['#8FB0D0', '#BFD4E6', '#F2F7FB', '#FFFFFF'],
    rock: ['#4C6079', '#6B7F92', '#96A0A4', '#C2BFB2'],
    valley: ['#2F5A4C', '#44735A', '#6F9468', '#A3B77C'],
    ink: '#0D2140', month: '#FFFFFF', floor: '#26493F', rope: '#22364F', mist: '#FFFFFF',
  },
};

export function hero({ days, theme, narrow }) {
  const c = THEMES[theme];
  const W = narrow ? 420 : 840;
  const H = narrow ? 470 : 440;
  const titleBox = narrow ? { right: W, bottom: 172 } : { right: 470, bottom: 178 };
  const topLimit = narrow ? 200 : 62;

  // --- calendar grid -----------------------------------------------------
  const weekday = (d) => new Date(d).getUTCDay();
  const first = dayNumber(days[0].date) - weekday(days[0].date);
  let cells = days.map((d) => ({ ...d, week: Math.floor((dayNumber(d.date) - first) / 7), dow: weekday(d.date) }));
  const keep = narrow ? 18 : 53;
  const lastWeek = cells.at(-1).week;
  const firstWeek = Math.max(0, lastWeek - keep + 1);
  cells = cells.filter((d) => d.week >= firstWeek);
  const weeks = lastWeek - firstWeek + 1;

  // --- camera ------------------------------------------------------------
  const span = narrow ? 16 : 31.5;
  const unit = span / Math.max(weeks - 1, 1);
  const rowGap = 1.9;
  const pitch = 0.4, dist = 46, focal = 22.4 * dist;
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
  const baseY = H - 92;
  const project = (x, y, z) => {
    const dy = y - dist * sin, dz = z + dist * cos;
    const depth = dz * cos - dy * sin;
    return [W / 2 + (focal * x) / depth, baseY - (focal * (dy * cos + dz * sin)) / depth];
  };
  const worldX = (week) => (week - firstWeek - (weeks - 1) / 2) * unit - (narrow ? 0.7 : 1.4);
  const worldZ = (dow) => (dow - 3) * rowGap;

  // Pick the two best days to label, then find the tallest scale that keeps
  // every summit (and those labels) on the canvas and clear of the name.
  const lift = (count) => count ** 0.75;
  const peaks = cells.filter((d) => d.count).map((d) => ({ ...d, x: worldX(d.week), z: worldZ(d.dow) }));
  const footX = (p) => project(p.x, 0, p.z)[0];
  const top = [];
  for (const p of [...peaks].sort((a, b) => b.count - a.count)) {
    if (top.every((q) => Math.abs(footX(q) - footX(p)) > 150)) top.push(p);
    if (top.length === 2) break;
  }
  top.sort((a, b) => a.x - b.x);

  let scale = 3;
  for (const p of peaks) {
    const labelled = top.includes(p);
    const underName = footX(p) < titleBox.right + (labelled ? 50 : 0);
    const limit = underName ? Math.max(titleBox.bottom + (labelled ? 46 : 0), topLimit) : topLimit;
    while (project(p.x, lift(p.count) * scale, p.z)[1] < limit) scale *= 0.98;
  }
  for (const p of peaks) {
    p.h = lift(p.count) * scale;
    p.r = 1 + p.h * 0.72;
    p.spin = random(p.week, p.dow, 7) * 6.28;
  }
  const maxH = Math.max(...peaks.map((p) => p.h), 1);

  const ground = (x, z) => {
    let sum = 0;
    for (const p of peaks) {
      const dx = x - p.x, dz = z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > p.r * 1.4) continue;
      const a = Math.atan2(dz, dx);
      const r = p.r * (1 + 0.2 * Math.sin(5 * a + p.spin) + 0.1 * Math.sin(9 * a - p.spin));
      if (d < r) sum += (p.h * (1 - d / r) ** 1.3) ** 4;
    }
    return sum ** 0.25 + noise(x * 0.8, z * 0.8, 3) * 0.55 + noise(x * 0.25, z * 0.25, 5) * 0.5;
  };

  // --- mesh --------------------------------------------------------------
  const stepX = unit / 2 > 0.4 ? unit / 2 : unit;
  const stepZ = rowGap / 3;
  const halfCols = Math.ceil((span / 2 + 7) / stepX);
  const originX = worldX(firstWeek + Math.floor((weeks - 1) / 2));
  const [zNear, zFar] = [-21, 18];
  const grid = [];
  for (let j = zNear; j <= zFar; j++) {
    const row = [];
    for (let i = -halfCols; i <= halfCols; i++) {
      const onDay = j % 3 === 0 && Math.abs(j) <= 9;
      const x = originX + i * stepX + (onDay ? 0 : (random(i, j, 11) - 0.5) * stepX * 0.6);
      const z = j * stepZ + (onDay ? 0 : (random(i, j, 13) - 0.5) * stepZ * 0.5);
      const y = ground(x, z);
      row.push({ x, y, z, s: project(x, y, z) });
    }
    grid.push(row);
  }

  const light = [0.74, 0.5, -0.45];
  const shade = (a, b, d) => {
    const u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [d.x - a.x, d.y - a.y, d.z - a.z];
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...m) * (m[1] < 0 ? -1 : 1) || 1;
    m = m.map((k) => k / len);
    return { lit: m[0] * light[0] + m[1] * light[1] + m[2] * light[2], up: m[1] };
  };
  const snowline = maxH * 0.24;

  const strips = [];
  for (let j = grid.length - 2; j >= 0; j--) {
    const z = (zNear + j) * stepZ;
    const far = Math.max(0, (z - zNear * stepZ) / ((zFar - zNear) * stepZ));
    const fog = far ** 2.2 * 0.85;
    const byColour = new Map();
    const tri = (a, b, d, i, k) => {
      const [p, q, r] = [a.s, b.s, d.s];
      if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) >= 0) return;
      const xs = [p[0], q[0], r[0]], ys = [p[1], q[1], r[1]];
      if (Math.max(...xs) < -14 || Math.min(...xs) > W + 14 || Math.min(...ys) > H) return;
      const { lit, up } = shade(a, b, d);
      const alt = (a.y + b.y + d.y) / 3 + (random(i, j, 17 + k) - 0.5) * maxH * 0.08;
      const set = alt > snowline && up > 0.3 ? c.snow : alt > maxH * 0.11 ? c.rock : c.valley;
      const tone = Math.round(Math.min(Math.max(lit * 0.95 + 0.12, 0), 1) * 8) / 8;
      const colour = mix(ramp(set, tone), c.haze, fog);
      const path = `M${n(p[0])} ${n(p[1])}l${n(q[0] - p[0])} ${n(q[1] - p[1])} ${n(r[0] - q[0])} ${n(r[1] - q[1])}z`;
      byColour.set(colour, (byColour.get(colour) ?? '') + path);
    };
    for (let i = 0; i < grid[0].length - 1; i++) {
      const a = grid[j][i], b = grid[j][i + 1], d = grid[j + 1][i], e = grid[j + 1][i + 1];
      if ((i + j) % 2) { tri(a, b, e, i, 0); tri(a, e, d, i, 1); }
      else { tri(a, b, d, i, 0); tri(b, e, d, i, 1); }
    }
    strips.push({
      z,
      base: project(0, 0, z)[1],
      body: [...byColour].map(([k, d]) => `<path color="${k}" d="${d}"/>`).join(''),
    });
  }

  // --- things placed in the scene ---------------------------------------
  const sway = (z) => n(2.5 + 5 * (1 - (z - zNear * stepZ) / ((zFar - zNear) * stepZ)));
  const summit = (p) => project(p.x, p.h + 0.4, p.z);
  const labels = top.map((p) => {
    const [x, y] = summit(p);
    const anchor = x > W - 70 ? 'end' : x < 70 ? 'start' : 'middle';
    const lx = anchor === 'end' ? Math.min(x + 20, W - 14) : anchor === 'start' ? Math.max(x - 20, 14) : x;
    return `<text class="strong" x="${n(lx)}" y="${n(y - 24)}" text-anchor="${anchor}" font-size="15" fill="${c.ink}">${shortDate(p.date)}</text><text class="text" x="${n(lx)}" y="${n(y - 9)}" text-anchor="${anchor}" font-size="13" fill="${c.ink}">${p.count} contributions</text>`;
  }).join('');

  let flags = '';
  if (top.length === 2) {
    const [a, b] = top.map(summit);
    const sag = Math.abs(b[0] - a[0]) * 0.3;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
    const at = (t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * mid[k] + t * t * b[k]);
    const count = Math.max(5, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 17));
    const colours = Object.values(FLAG);
    flags = `<path d="M${a.map(n).join(' ')}Q${mid.map(n).join(' ')} ${b.map(n).join(' ')}" fill="none" stroke="${c.rope}" stroke-width="1.1"/>`;
    for (let i = 0; i < count; i++) {
      const [p, q] = [at((i + 0.14) / count), at((i + 0.86) / count)];
      flags += `<path class="flag" style="animation-delay:${n(-i * 0.37)}s;transform-origin:${p.map((v) => n(v) + 'px').join(' ')}" fill="${colours[i % 5]}" d="M${p.map(n).join(' ')}L${q.map(n).join(' ')}l-1 12.5L${n(p[0] - 1)} ${n(p[1] + 12.5)}z"/>`;
    }
  }

  let months = '';
  let lastX = -99;
  for (const d of cells) {
    if (+d.date.slice(8) !== 1) continue;
    const x = project(worldX(d.week), 0, 0)[0];
    if (x < 14 || x > W - 34 || x - lastX < 34) continue;
    lastX = x;
    months += `<text class="text" x="${n(x)}" y="${H - 14}" font-size="13" fill="${c.month}">${monthName(d.date)}</text>`;
  }

  let sky = '';
  if (theme === 'dark') {
    for (let i = 0; i < (narrow ? 45 : 90); i++) {
      const x = random(i, 1, 23) * W, y = random(i, 2, 23) ** 1.5 * H * 0.5;
      if (x < titleBox.right && y > 30 && y < titleBox.bottom) continue;
      sky += `<circle${i % 6 ? '' : ` class="star" style="animation-delay:${n(-random(i, 4, 23) * 5)}s"`} cx="${n(x)}" cy="${n(y)}" r="${n(0.5 + random(i, 3, 23) * 0.8)}" fill="#fff" opacity="${n(0.85 - y / H)}"/>`;
    }
  }

  const mist = (y, w, dur, delay) =>
    `<ellipse class="mist" style="animation-duration:${dur}s;animation-delay:${delay}s" cx="${W / 2}" cy="${n(y)}" rx="${w}" ry="17" fill="url(#m)"/>`;

  let terrain = '';
  strips.forEach((s, k) => {
    terrain += `<g class="sway" style="--a:${sway(s.z)}px"><g class="rise" style="transform-origin:0 ${n(s.base)}px;animation-delay:${n(k * 0.04)}s">${s.body}</g></g>`;
    if (k === 9) terrain += mist(s.base - 14, W * 0.42, 70, -20);
    if (k === 19) terrain += mist(s.base - 8, W * 0.3, 55, -38);
  });

  const size = narrow ? 64 : 88;
  const left = narrow ? 24 : 36;
  const css =
    fontCss('display', 'text', 'strong', 'nepali') +
    `.t path{fill:currentColor;stroke:currentColor;stroke-width:.7;stroke-linejoin:round}
.rise{animation:rise 1.5s cubic-bezier(.2,.8,.2,1) both}@keyframes rise{from{transform:scaleY(.3)}}
.sway{animation:sway 16s ease-in-out infinite alternate}@keyframes sway{from{transform:translateX(calc(var(--a)*-1))}to{transform:translateX(var(--a))}}
.late{animation:late .8s 2.2s both}@keyframes late{from{opacity:0}}
.flag{animation:flag 1.9s ease-in-out infinite alternate}@keyframes flag{from{transform:skewX(13deg) scaleY(.94)}to{transform:skewX(-11deg)}}
.star{animation:star 5s ease-in-out infinite}@keyframes star{50%{opacity:.15}}
.mist{animation:mist 60s ease-in-out infinite alternate}@keyframes mist{from{transform:translateX(-${W * 0.4}px)}to{transform:translateX(${W * 0.4}px)}}`;

  const body = `<defs><clipPath id="f"><rect width="${W}" height="${H}" rx="8"/></clipPath>
<linearGradient id="s" x2="0" y2="1">${c.sky.map((k, i) => `<stop offset="${[0, 0.28, 0.52, 0.72][i]}" stop-color="${k}"/>`).join('')}</linearGradient>
<linearGradient id="g" x2="0" y2="1"><stop stop-color="${c.floor}" stop-opacity="0"/><stop offset=".75" stop-color="${c.floor}" stop-opacity=".92"/></linearGradient>
<radialGradient id="m"><stop stop-color="${c.mist}" stop-opacity=".55"/><stop offset="1" stop-color="${c.mist}" stop-opacity="0"/></radialGradient></defs>
<g clip-path="url(#f)"><rect width="${W}" height="${H}" fill="url(#s)"/>${sky}
<text class="display" x="${left}" y="${narrow ? 78 : 104}" font-size="${size}" letter-spacing="-1" fill="${c.ink}">Tanish Bhatta</text>
<text class="text" x="${left + 3}" y="${narrow ? 108 : 136}" font-size="${narrow ? 17 : 20}" fill="${c.ink}">Student developer, learning C++ the slow way</text>
<text class="nepali" x="${left + 3}" y="${narrow ? 134 : 164}" font-size="${narrow ? 16 : 18}" fill="${c.ink}">काठमाडौं, नेपाल</text>
<g class="t">${terrain}</g>
<rect y="${H - 70}" width="${W}" height="70" fill="url(#g)"/>${months}
<g class="sway" style="--a:${sway(0)}px"><g class="late">${flags}${labels}</g></g></g>`;

  const total = cells.reduce((s, d) => s + d.count, 0);
  return svg({
    w: W, h: H, css, body,
    title: `Tanish Bhatta, student developer in Kathmandu, Nepal. A mountain range drawn from ${total} GitHub contributions between ${shortDate(cells[0].date)} and ${shortDate(cells.at(-1).date)}; each peak is one day.`,
  });
}
