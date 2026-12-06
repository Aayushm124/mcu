import { esc, initials } from '../lib/utils.js';
import { typeLabel } from '../lib/data.js';

/** HTML for one generated poster card. */
export const cardHTML = (x, extra = '') => `
  <button class="card" style="--h:${x.hue}" data-i="${x.i}" ${extra} aria-label="${esc(x.title)}, ${x.year}">
    <span class="yr">${x.year}</span>
    <span class="tp">${typeLabel(x)}</span>
    ${x.upcoming ? '<span class="soon">Coming soon</span>' : ''}
    <span class="big" aria-hidden="true">${initials(x.title)}</span>
    <h3>${esc(x.title)}</h3>
    <span class="sub">Phase ${x.phase} · ${typeLabel(x)}</span>
  </button>`;
