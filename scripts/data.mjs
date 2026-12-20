import { USER, JOINED } from './config.mjs';

const token = process.env.GITHUB_TOKEN;
const headers = {
  'User-Agent': 'profile-readme-builder',
  Accept: 'application/vnd.github+json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${path}: ${res.status}`);
  return res.json();
}

async function calendarFromGraphQL(from, to) {
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){
    contributionsCollection(from:$from,to:$to){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query,
      variables: { login: USER, from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` },
    }),
  });
  const body = await res.json();
  const weeks = body.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!weeks) throw new Error(`GraphQL: ${JSON.stringify(body.errors ?? body.message)}`);
  return weeks.flatMap((w) => w.contributionDays.map((d) => [d.date, d.contributionCount]));
}

// Same numbers, read from the public profile page. Needs no token.
export function parseCalendarHtml(html) {
  const tips = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) tips.set(m[1], m[2]);
  const days = [];
  for (const [td] of html.matchAll(/<td[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const id = td.match(/\bid="([^"]+)"/)?.[1];
    const text = tips.get(id);
    if (text === undefined) throw new Error('Contribution page markup changed');
    days.push([td.match(/data-date="([^"]+)"/)[1], parseInt(text.replace(/,/g, ''), 10) || 0]);
  }
  if (!days.length) throw new Error('Contribution page had no days');
  return days;
}

async function calendarFromPage(from, to) {
  const res = await fetch(`https://github.com/users/${USER}/contributions?from=${from}&to=${to}`, {
    headers: { 'User-Agent': headers['User-Agent'] },
  });
  if (!res.ok) throw new Error(`Contribution page: ${res.status}`);
  return parseCalendarHtml(await res.text());
}

async function calendar(today) {
  const days = new Map();
  for (let y = +JOINED.slice(0, 4); y <= +today.slice(0, 4); y++) {
    const from = `${y}-01-01`;
    const to = `${y}-12-31` < today ? `${y}-12-31` : today;
    let chunk;
    try {
      if (!token) throw new Error('no token');
      chunk = await calendarFromGraphQL(from, to);
    } catch (err) {
      if (token) console.warn(`${err.message}; using the public page instead`);
      chunk = await calendarFromPage(from, to);
    }
    for (const [date, count] of chunk) if (date >= JOINED && date <= today) days.set(date, count);
  }
  return [...days].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, count]) => ({ date, count }));
}

// How many of my recent commits fall in each hour of the day, Kathmandu time.
async function commitHours(repos) {
  const lists = await Promise.all(
    repos
      .filter((r) => !r.fork && !r.private && r.size > 0 && r.name !== USER)
      .map((r) => api(`/repos/${USER}/${r.name}/commits?author=${USER}&per_page=100`)),
  );
  const hours = Array(24).fill(0);
  for (const c of lists.flat()) {
    const local = new Date(Date.parse(c.commit.author.date) + (5 * 60 + 45) * 60e3);
    hours[local.getUTCHours()]++;
  }
  return hours;
}

export async function loadData() {
  const today = new Date().toISOString().slice(0, 10);
  const [days, repos, solutions] = await Promise.all([
    calendar(today),
    api(`/users/${USER}/repos?per_page=100&sort=pushed`),
    api(`/repos/${USER}/LeetCode-Solutions/contents`),
  ]);
  return {
    days,
    created: Object.fromEntries(repos.map((r) => [r.name, r.created_at.slice(0, 10)])),
    solved: solutions.filter((f) => f.type === 'dir' && /^\d{4}-/.test(f.name)).length,
    hours: await commitHours(repos),
  };
}
