/*
  Finds the official poster of every title on TMDB (themoviedb.org) and writes src/data/posters.json.
  It runs before every build (see "prebuild" in package.json), so new posters arrive by themselves.
  It needs a free TMDB key in the environment, or in a .env file:   TMDB_API_KEY=...
  The key is only used here. It never ends up in the site.
  Without a key, or when TMDB cannot be reached, the build goes on with the posters it already knows.
*/
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import TITLES from '../../src/data/titles.js';

const FILE = new URL('../../src/data/posters.json', import.meta.url);
const ENV = new URL('../../.env', import.meta.url);
const inEnvFile = existsSync(ENV) ? readFileSync(ENV, 'utf8').match(/^TMDB_API_KEY\s*=\s*["']?([^"'\s]+)/m)?.[1] : '';
const KEY = (process.env.TMDB_API_KEY || inEnvFile || '').trim();
const known = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};

const same = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/^marvel['’]s /, '') // "Marvel's Daredevil"
    .normalize('NFD')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');

// TMDB has two kinds of keys: a short one that goes in the address, and a long "read access token"
async function ask(path, params) {
  const token = KEY.length > 60;
  const query = new URLSearchParams(token ? params : { ...params, api_key: KEY });
  const res = await fetch(`https://api.themoviedb.org/3/${path}?${query}`, {
    headers: token ? { Authorization: `Bearer ${KEY}` } : {},
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 401) throw new Error('TMDB does not accept this key');
  if (!res.ok) throw new Error(`TMDB answered ${res.status}`);
  return (await res.json()).results ?? [];
}

/** Only an exact title from the right year counts: no poster is better than the wrong one. */
async function findPoster({ title: ours, tmdb, release, type }) {
  const title = tmdb ?? ours;
  const year = +release.slice(0, 4);
  const kinds = type === 'film' ? ['movie'] : ['tv', 'movie']; // TMDB files one-off specials under films
  for (const kind of kinds) {
    const results = await ask(`search/${kind}`, { query: title.replace(/[…*]/g, '') });
    const match = results
      .filter((r) => [r.title, r.name, r.original_title, r.original_name].some((t) => t && same(t) === same(title)))
      .filter((r) => {
        const date = r.release_date || r.first_air_date;
        return date ? Math.abs(+date.slice(0, 4) - year) <= 1 : year >= new Date().getFullYear();
      })
      .sort((a, b) => b.popularity - a.popularity)
      .find((r) => r.poster_path);
    if (match) return match.poster_path;
  }
  return null;
}

if (!KEY) console.log(`Posters: no TMDB_API_KEY, so nothing new is fetched (${Object.keys(known).length} known).`);
else {
  try {
    const found = {};
    const id = (t) => t.id ?? t.title;
    const missing = [];
    const queue = [...TITLES];
    const worker = async () => {
      for (let t; (t = queue.shift());) {
        const poster = await findPoster(t);
        if (poster) found[id(t)] = poster;
        else missing.push(id(t));
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    const sorted = Object.fromEntries(TITLES.filter((t) => found[id(t)]).map((t) => [id(t), found[id(t)]]));
    writeFileSync(FILE, `${JSON.stringify(sorted, null, 2)}\n`);
    console.log(`Posters: ${Object.keys(sorted).length} of ${TITLES.length} found.`);
    if (missing.length) console.log(`  These keep their drawn card: ${missing.join(', ')}`);
  } catch (err) {
    console.warn(`Posters: ${err.message}. Going on with the ${Object.keys(known).length} already known.`);
  }
}
