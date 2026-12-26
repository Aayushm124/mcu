import { esc, initials } from '../lib/utils.js';
import { placeLabel, typeLabel } from '../lib/data.js';
import { posterHTML } from '../lib/posters.js';

/** HTML for one poster card: a drawn one, covered by the official poster when there is one. */
export const cardHTML = (x, extra = '', later = false) => `
  <button class="card" style="--h:${x.hue}" data-i="${x.i}" ${extra} aria-label="${esc(x.title)}, ${x.year}">
    <span class="yr">${x.year}</span>
    <span class="tp">${typeLabel(x)}</span>
    <span class="big" aria-hidden="true">${initials(x.title)}</span>
    <h3>${esc(x.title)}</h3>
    <span class="sub">${placeLabel(x)}${x.group === 'xmen' ? '' : ` · ${typeLabel(x)}`}</span>
    ${posterHTML(x, later)}
    ${x.upcoming ? '<span class="soon">Coming soon</span>' : ''}
  </button>`;
