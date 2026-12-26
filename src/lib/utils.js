// Small shared helpers.

export const $ = (id) => document.getElementById(id);

/** Escape text before it goes into an HTML string. */
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Plain form for matching: "Spider-Man", "spiderman" and "Spider-man:" all compare equal, accents ignored. */
export const plain = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f.\-'’…?*]/g, '')
    .replace(/[^\p{L}\p{N}&]+/gu, ' ')
    .trim();

export const formatDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Parse YYYY-MM-DD as a local date (not UTC). */
export const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/**
 * A release that may not have an exact day yet: '2027-01-13', '2027-03' or '2027'.
 * date is the last possible day, so a month or a year still counts as upcoming until it is over.
 */
export const parseWindow = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  if (d) return { date: parseDate(s), exact: true, text: formatDate(parseDate(s)) };
  if (!m) return { date: new Date(y, 11, 31), exact: false, text: String(y) };
  const date = new Date(y, m, 0);
  return { date, exact: false, text: date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) };
};

export const today = (() => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
})();

export const daysUntil = (d) => Math.round((d - today) / 864e5);

export const initials = (title) =>
  title
    .replace(/[^A-Za-z0-9 ]/g, '')
    .split(' ')
    .filter((w) => w && !/^(the|of|and|a)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/** True when the visitor asked for reduced motion: skip the intro and animations. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True on phones and coarse-pointer touch devices, where heavy shaders and blurs cause frame drops. */
export const mobile = Math.min(innerWidth, innerHeight) <= 760 || matchMedia('(pointer: coarse)').matches;

/** True on phones and tablets only. A laptop window is often less than 760 high, and must not get the globe for phones. */
export const handheld = Math.min(innerWidth, innerHeight) <= 600 || matchMedia('(pointer: coarse)').matches;

// A new seed on every page load, so the pile is reshuffled on each visit.
const SEED = Math.random() * 1000;

/** Deterministic pseudo-random number in [0, 1) for item i and salt s, stable within one visit. */
export const rnd = (i, s) => {
  const v = Math.sin(i * 12.9898 + (s + SEED) * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
