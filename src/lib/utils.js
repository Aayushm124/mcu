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

// A new seed on every page load, so the pile is reshuffled on each visit.
const SEED = Math.random() * 1000;

/** Deterministic pseudo-random number in [0, 1) for item i and salt s, stable within one visit. */
export const rnd = (i, s) => {
  const v = Math.sin(i * 12.9898 + (s + SEED) * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
