import anime from 'animejs/lib/anime.es.js';
import { $, calm } from '../lib/utils.js';
import { placeHeading, placeOrder, pool } from '../lib/data.js';
import { state } from '../lib/state.js';
import { cardHTML } from './card.js';

const sorters = {
  phase: (a, b) => placeOrder(a) - placeOrder(b) || a.date - b.date,
  new: (a, b) => b.date - a.date,
  az: (a, b) => a.title.localeCompare(b.title),
};

const isOpen = () => !$('grid').hidden;

/** The button says how many titles the current filter (All, Movies or Series) holds. */
function label() {
  const kind = { all: 'titles', film: 'films', series: 'series' }[state.type];
  $('arch-toggle').textContent = isOpen() ? 'Close the archive' : `Browse all ${pool(state.type).length} ${kind}`;
}

export function renderArchive() {
  const mode = $('sort').value;
  const list = [...pool(state.type)].sort(sorters[mode]);
  let html = '';
  let last = '';
  for (const x of list) {
    if (mode === 'phase' && placeHeading(x) !== last) {
      last = placeHeading(x);
      html += `<div class="phase-h">${last}</div>`;
    }
    html += cardHTML(x);
  }
  $('grid').innerHTML = html;
  label();
}

export function initArchive() {
  $('sort').addEventListener('change', renderArchive);
  $('arch-toggle').addEventListener('click', (e) => {
    const open = !isOpen();
    $('grid').hidden = !open;
    $('sort-wrap').hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', open);
    label();
    if (!open || calm) return;
    const cards = document.querySelectorAll('#grid .card');
    anime.remove(cards);
    anime({
      targets: cards,
      opacity: [0, 1],
      translateY: [40, 0],
      delay: (el, i) => Math.min(i, 24) * 18,
      duration: 600,
      easing: 'easeOutCubic',
      // hand transforms back to CSS so the hover lift works
      complete: () => cards.forEach((c) => c.style.removeProperty('transform')),
    });
  });
}
