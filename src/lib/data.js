import TITLES from '../data/titles.js';
import { parseDate, today } from './utils.js';

/** All titles, normalised with parsed dates and a search key. */
export const DATA = TITLES.map((t, i) => {
  const date = parseDate(t.release);
  return {
    ...t,
    i,
    date,
    year: date.getFullYear(),
    upcoming: date > today,
    key: `${t.title} ${t.cast} ${t.director}`.toLowerCase(),
  };
});

const byDate = [...DATA].sort((a, b) => a.date - b.date);

/** Titles for the current filter: 'all', 'film' or 'series'. */
export const pool = (type) => DATA.filter((x) => type === 'all' || x.type === type);

/** The releases just before and after a title, in release order. */
export const neighbours = (x) => {
  const k = byDate.indexOf(x);
  return [byDate[k - 1], byDate[k + 1]];
};

export const nextRelease = () => byDate.find((x) => x.upcoming);

export const typeLabel = (x) => (x.type === 'film' ? 'Film' : 'Series');
