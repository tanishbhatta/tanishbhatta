// Redraws every image in assets/ and the live list in README.md.
//   node scripts/build.mjs                 fetch fresh data
//   node scripts/build.mjs --cache d.json  reuse d.json if it exists, else create it
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { USER } from './config.mjs';
import { loadData } from './data.mjs';
import { shortDate } from './svg.mjs';
import { hero } from './hero.mjs';
import { route } from './route.mjs';
import { batoKhulla, leetcode, pong, portal, filmBuddy } from './cards.mjs';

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
};
for (const theme of ['dark', 'light'])
  for (const narrow of [false, true]) {
    const suffix = `${theme}${narrow ? '-narrow' : ''}`;
    images[`hero-${suffix}`] = hero({ ...data, theme, narrow });
    images[`route-${suffix}`] = route({ ...data, theme, narrow });
  }

const plain = (s) => {
  const short = s.length > 80 ? `${s.slice(0, 79).trimEnd()}…` : s;
  return short.replace(/[\\`*_{}[\]<>#|~@]/g, (ch) => (ch === '@' ? '@\u200b' : `\\${ch}`));
};
const list = data.now
  .map((c) => `- **[${c.repo}](https://github.com/${USER}/${c.repo})**, ${shortDate(c.date)}: [${plain(c.message)}](${c.url})`)
  .join('\n');
const readme = readFileSync(new URL('README.md', root), 'utf8');
const marker = /(<!-- now:start -->)[\s\S]*?(<!-- now:end -->)/;
if (!marker.test(readme)) throw new Error('README.md has lost its now:start / now:end markers');

// Write only once everything above has succeeded, so a failed run changes nothing.
mkdirSync(new URL('assets/', root), { recursive: true });
for (const [name, content] of Object.entries(images)) writeFileSync(new URL(`assets/${name}.svg`, root), content);
writeFileSync(new URL('README.md', root), readme.replace(marker, (_, a, b) => `${a}\n${list}\n${b}`));
for (const [name, content] of Object.entries(images)) console.log(name.padEnd(26), `${Math.round(content.length / 1024)} KB`);
