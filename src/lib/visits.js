import { inject, pageview } from '@vercel/analytics';

/*
  Counts visits with Vercel Web Analytics: how many people, from where, on what device. No cookies and no names.
  The numbers are in the Vercel dashboard, under Analytics. The home page, Secret Wars and the theories are counted as
  pages, and so is a press on the question in Secret Wars (/secret-wars/question, askStone.js).
*/
const live = !['localhost', '127.0.0.1'].includes(location.hostname);
const counted = new Set();

/** Count this page, once in a visit. */
export function countPage(path) {
  if (!live || counted.has(path)) return;
  if (!counted.size) inject({ mode: 'production', disableAutoTrack: true });
  counted.add(path);
  pageview({ route: path, path });
}
