// Redraws every image in assets/.
//   node scripts/build.mjs                 fetch fresh data
//   node scripts/build.mjs --cache d.json  reuse d.json if it exists, else create it
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadData } from './data.mjs';
import { hero } from './hero.mjs';
import { route } from './route.mjs';
import { batoKhulla, leetcode, pong, portal, filmBuddy } from './cards.mjs';
import { streak, stairs, globe, skyline } from './scenes.mjs';

const root = new URL('../', import.meta.url);
const cache = process.argv.includes('--cache') && process.argv[process.argv.indexOf('--cache') + 1];
const data = cache && existsSync(cache) ? JSON.parse(readFileSync(cache, 'utf8')) : await loadData();
if (cache && !existsSync(cache)) writeFileSync(cache, JSON.stringify(data));

const images = {
  'card-bato-khulla': batoKhulla(false),
  'card-bato-khulla-narrow': batoKhulla(true),
  'card-leetcode': leetcode(data.solved),
  'card-pong': pong(),
  'card-portal': portal(),
  'card-filmbuddy': filmBuddy(),
  streak: streak(data),
  'streak-narrow': streak({ ...data, narrow: true }),
  stairs: stairs(false),
  'stairs-narrow': stairs(true),
  tools: globe(),
  hours: skyline(data.hours),
};
for (const theme of ['dark', 'light'])
  for (const narrow of [false, true]) {
    const suffix = `${theme}${narrow ? '-narrow' : ''}`;
    images[`hero-${suffix}`] = hero({ ...data, theme, narrow });
    images[`route-${suffix}`] = route({ ...data, theme, narrow });
  }

// Write only once everything above has succeeded, so a failed run changes nothing.
mkdirSync(new URL('assets/', root), { recursive: true });
for (const [name, content] of Object.entries(images)) writeFileSync(new URL(`assets/${name}.svg`, root), content);
for (const [name, content] of Object.entries(images)) console.log(name.padEnd(26), `${Math.round(content.length / 1024)} KB`);
