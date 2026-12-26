import TITLES from '../data/titles.js';
import CONNECTIONS from '../data/connections.js';
import LINKS from '../data/links.js';
import HEROES from '../data/heroes.js';
import GROUPS from '../data/groups.js';
import { formatDate, parseDate, parseWindow, plain, today } from './utils.js';

/** All titles, normalised with parsed dates and a search key. */
export const DATA = TITLES.map((t, i) => {
  const date = parseDate(t.release);
  return {
    ...t,
    i,
    id: t.id ?? t.title,
    date,
    year: date.getFullYear(),
    upcoming: date > today,
    season: t.nextSeason ? { number: t.nextSeason.number, ...parseWindow(t.nextSeason.release) } : null,
    plain: plain(t.title),
    key: plain(`${t.title} ${t.cast} ${t.director}`),
  };
});

const byDate = [...DATA].sort((a, b) => a.date - b.date);
const byTitle = new Map(DATA.map((x) => [x.id, x]));
const chrono = (a, b) => a.date - b.date;

// Wire up the watch path: before = direct prerequisites, after = titles that build on this one.
DATA.forEach((x) => {
  x.before = [];
  x.after = [];
});
for (const [title, prereqs] of Object.entries(CONNECTIONS)) {
  const x = byTitle.get(title);
  if (!x) continue;
  for (const p of prereqs) {
    const y = byTitle.get(p);
    if (!y) continue;
    x.before.push(y);
    y.after.push(x);
  }
}
DATA.forEach((x) => {
  x.before.sort(chrono);
  x.after.sort(chrono);
});

/** Characters with their searchable names and the titles they appear in. */
export const CHARACTERS = HEROES.map((c) => ({
  name: c.name,
  names: [c.name, ...c.aka].map(plain),
  titles: new Set(c.in.map((t) => byTitle.get(t)).filter(Boolean)),
}));

/** Why `later` builds on `earlier`: what carries over between them. */
export const why = (later, earlier) => LINKS[later.id]?.[earlier.id] ?? '';

/** Direct prerequisites of x with the most important one first (the order they are written in links.js). */
export const mainBefore = (x) => {
  const order = Object.keys(LINKS[x.id] ?? {});
  return [...x.before].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
};

/** Every title on the road to x (prerequisites of prerequisites…), in release order. */
export const ancestors = (x) => {
  const seen = new Set();
  const walk = (t) =>
    t.before.forEach((p) => {
      if (!seen.has(p)) {
        seen.add(p);
        walk(p);
      }
    });
  walk(x);
  return [...seen].sort(chrono);
};

/** Titles for the current filter: 'all', 'film' or 'series'. */
export const pool = (type) => DATA.filter((x) => type === 'all' || x.type === type);

/** The releases just before and after a title, in release order. */
export const neighbours = (x) => {
  const k = byDate.indexOf(x);
  return [byDate[k - 1], byDate[k + 1]];
};

/** The nearest thing still to come: a new title, or a new season of a series. */
export const nextRelease = () =>
  DATA.flatMap((x) => [
    ...(x.upcoming ? [{ x, date: x.date, exact: true, text: formatDate(x.date), label: '' }] : []),
    ...(x.season && x.season.date > today ? [{ x, ...x.season, label: `Season ${x.season.number}` }] : []),
  ]).sort((a, b) => a.date - b.date)[0];

export const typeLabel = (x) => (x.type === 'film' ? 'Film' : 'Series');

/** Where a title belongs: 'Phase 3', or the name of its group. */
export const placeLabel = (x) => (x.group ? GROUPS[x.group].name : `Phase ${x.phase}`);

/** The same as a heading for the archive, and its place in the order: the phases first, then the groups. */
export const placeHeading = (x) => (x.group ? GROUPS[x.group].heading : `Phase ${x.phase}`);
export const placeOrder = (x) => (x.group ? 100 + Object.keys(GROUPS).indexOf(x.group) : x.phase);
