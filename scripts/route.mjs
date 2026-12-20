import { ROUTE, FLAG } from './config.mjs';
import { svg, fontCss, n, dayNumber, monthName } from './svg.mjs';

// Running total of contributions, with each project planted on the day its repo began.
const THEMES = {
  dark: { ink: '#E6EBF5', soft: '#A3AEC4', grid: '#2A3346', line: '#8FB7F0', fill: '#8FB7F0', edge: '#E6EBF5' },
  light: { ink: '#10203A', soft: '#55637A', grid: '#DCE3EC', line: '#1D4F9C', fill: '#1D4F9C', edge: '#10203A' },
};

export function route({ days, created, theme, narrow }) {
  const c = THEMES[theme];
  const W = narrow ? 420 : 840, H = narrow ? 400 : 340;
  const m = { l: narrow ? 34 : 40, r: narrow ? 24 : 30, t: 56, b: 34 };
  const [d0, d1] = [dayNumber(days[0].date), dayNumber(days.at(-1).date)];
  let sum = 0;
  const pts = days.map((d) => ({ date: d.date, total: (sum += d.count) }));
  const step = [50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => sum / s <= 5) ?? 10000;
  const X = (date) => m.l + ((dayNumber(date) - d0) / Math.max(d1 - d0, 1)) * (W - m.l - m.r);
  const Y = (v) => H - m.b - (v / (Math.max(sum, 1) * 1.04)) * (H - m.t - m.b);

  let grid = '';
  for (let v = 0; v <= sum; v += step)
    grid += `<path d="M${m.l} ${n(Y(v))}H${W - m.r}" stroke="${c.grid}"/><text class="text" x="${m.l - 8}" y="${n(Y(v) + 4)}" font-size="12" text-anchor="end" fill="${c.soft}">${v}</text>`;
  let lastX = -99;
  for (const d of days) {
    const x = X(d.date);
    if (!d.date.endsWith('-01') || x - lastX < 38 || x > W - m.r - 12) continue;
    lastX = x;
    grid += `<text class="text" x="${n(x)}" y="${H - 12}" font-size="12" fill="${c.soft}">${monthName(d.date)}</text>`;
  }

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${n(X(p.date))} ${n(Y(p.total))}`).join('');
  const area = `${line}L${n(X(days.at(-1).date))} ${n(Y(0))}L${n(X(days[0].date))} ${n(Y(0))}z`;

  // Labels sit left of their flag, above the line, at the first height that is free.
  const size = narrow ? 13 : 14;
  const boxes = [];
  const stops = ROUTE.filter((s) => created[s.repo]).sort((a, b) => (created[a.repo] < created[b.repo] ? -1 : 1));
  let flags = '';
  stops.forEach((s, k) => {
    const date = created[s.repo] < days[0].date ? days[0].date : created[s.repo];
    const x = X(date);
    const ground = Y((pts.find((p) => p.date >= date) ?? pts.at(-1)).total);
    const width = s.label.length * size * 0.47 + 6;
    const right = x - 5 - width < 2;
    const [bx0, bx1] = right ? [x - 2, x + 22 + width] : [x - 5 - width, x + 18];
    let top = ground - 34;
    const lineTop = (a, b) => Math.min(...pts.filter((p) => X(p.date) >= a && X(p.date) <= b).map((p) => Y(p.total)));
    while (top > 14 && (boxes.some((b) => bx0 < b[1] && bx1 > b[0] && top - 4 < b[3] && top + 17 > b[2]) || (right && top + 20 > lineTop(bx0, bx1)))) top -= 3;
    boxes.push([bx0, bx1, top - 4, top + 17], [x - 3, x + 3, top, ground]);
    const colour = s.flag ? FLAG[s.flag] : c.soft;
    flags += `<g class="plant" style="animation-delay:${n(0.5 + k * 0.28)}s"><path d="M${n(x)} ${n(ground)}V${n(top)}" stroke="${c.edge}" stroke-width="1.5"/><path d="M${n(x)} ${n(top)}h16v11h-16z" fill="${colour}" stroke="${c.edge}" stroke-width="1"/><circle cx="${n(x)}" cy="${n(ground)}" r="4" fill="${c.edge}"/><text class="strong" x="${n(right ? x + 22 : x - 6)}" y="${n(top + 11)}" font-size="${size}" text-anchor="${right ? 'start' : 'end'}" fill="${c.ink}">${s.label}</text></g>`;
  });

  const css = fontCss('text', 'strong') +
    `.trail{stroke-dasharray:1;animation:trail 2.6s ease-out both}@keyframes trail{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.plant{animation:plant .5s ease-out both}@keyframes plant{from{opacity:0}}`;
  return svg({
    w: W, h: H, css,
    title: `Running total of my GitHub contributions, ${sum} so far. Projects in order: ${stops.map((s) => s.label).join(', ')}.`,
    body: `<text class="strong" x="0" y="16" font-size="15" fill="${c.ink}">${sum} contributions since ${monthName(days[0].date)} ${days[0].date.slice(0, 4)}</text>${grid}<path d="${area}" fill="${c.fill}" opacity=".13"/><path class="trail" pathLength="1" d="${line}" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/>${flags}`,
  });
}
