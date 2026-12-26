import POSTERS from '../data/posters.json';
import { $ } from './utils.js';

/*
  Official posters, shown straight from TMDB's servers. tools/posters/fetch.mjs finds them before every build.
  The drawn card is always underneath: it shows while a poster loads, and stays if there is none.
*/
const at = (path, width) => `https://image.tmdb.org/t/p/w${width}${path}`;

/** The <img> that covers a card, or nothing. later: do not load it until wake() is called. */
export function posterHTML(x, later = false) {
  const path = POSTERS[x.title];
  if (!path) return '';
  const wait = later ? 'data-' : '';
  const sizes = [185, 342, 500].map((w) => `${at(path, w)} ${w}w`).join(', ');
  return `<img class="art" ${wait}src="${at(path, 342)}" ${wait}srcset="${sizes}" sizes="(max-width: 600px) 140px, 230px" alt="" loading="lazy" decoding="async" />`;
}

/** A small one, for the intro. */
export const smallPoster = (x) => (POSTERS[x.title] ? at(POSTERS[x.title], 185) : '');

/** Load a poster that was told to wait. */
export function wake(el) {
  const img = el.querySelector('img[data-src]');
  if (!img) return;
  img.srcset = img.dataset.srcset;
  img.src = img.dataset.src;
  img.removeAttribute('data-src');
  img.removeAttribute('data-srcset');
}

export function initPosters() {
  // load and error do not bubble, so they are caught on the way down (an image's load never reaches the window)
  document.addEventListener('load', (e) => e.target.classList?.contains('art') && e.target.classList.add('in'), true);
  document.addEventListener('error', (e) => e.target.classList?.contains('art') && e.target.remove(), true);
  if (!Object.keys(POSTERS).length) return;
  $('about-posters').textContent = 'Posters belong to their studios and are shown from TMDB.';
  $('tmdb').hidden = false;
  const logo = $('tmdb').querySelector('img');
  logo.src = logo.dataset.logo;
}
