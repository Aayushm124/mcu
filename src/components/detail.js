import { $, esc, formatDate, daysUntil } from '../lib/utils.js';
import { DATA, neighbours, typeLabel } from '../lib/data.js';
import { cardHTML } from './card.js';
import { openPath } from './path.js';

const status = (x) => {
  if (!x.upcoming) return 'Released';
  const d = daysUntil(x.date);
  return d === 0 ? 'Out today' : `In ${d} days`;
};

const chips = (list) =>
  list.map((y) => `<button class="wchip" data-go="${y.i}" style="--h:${y.hue}">${esc(y.title)}</button>`).join('');

/** The "Watch path" section: what to watch before, and what it leads to. */
const watchHTML = (x) => `
  <section class="watch" aria-label="Watch path">
    <h3>Watch path</h3>
    <div class="wrow">
      <span>Watch before</span>
      ${x.before.length ? `<div class="wchips">${chips(x.before)}</div>` : '<p class="wnone">Nothing required. A great starting point.</p>'}
    </div>
    <div class="wrow">
      <span>Leads to</span>
      ${x.after.length ? `<div class="wchips">${chips(x.after)}</div>` : '<p class="wnone">Nothing announced after it yet.</p>'}
    </div>
    ${x.before.length || x.after.length ? `<button class="pathbtn" data-path="${x.i}">See the road in 3D →</button>` : ''}
  </section>`;

/** Open the detail panel for title index i. */
export function openDetail(i) {
  const x = DATA[i];
  const [prev, next] = neighbours(x);
  $('dlc').innerHTML = `
    ${cardHTML(x, 'tabindex="-1"')}
    <div class="dbody">
      <button class="x" id="xb" aria-label="Close">×</button>
      <h2 id="dt">${esc(x.title)}</h2>
      <div class="meta"><span>${typeLabel(x)}</span><span>Phase ${x.phase}</span><span>${status(x)}</span></div>
      <p>${esc(x.synopsis)}</p>
      <dl class="facts">
        <dt>Release</dt><dd>${formatDate(x.date)}</dd>
        <dt>${x.type === 'film' ? 'Director' : 'Lead creative'}</dt><dd>${esc(x.director)}</dd>
        <dt>Starring</dt><dd>${esc(x.cast)}</dd>
      </dl>
      <div class="nav">
        ${prev ? `<button data-go="${prev.i}">← ${esc(prev.title)}</button>` : ''}
        ${next ? `<button data-go="${next.i}">${esc(next.title)} →</button>` : ''}
      </div>
      ${watchHTML(x)}
    </div>`;
  const dlg = $('dlg');
  if (!dlg.open) dlg.showModal();
  $('xb').focus();
}

export function initDetail() {
  const dlg = $('dlg');
  dlg.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) return openDetail(+go.dataset.go);
    const path = e.target.closest('[data-path]');
    if (path) return openPath(+path.dataset.path);
    if (e.target.id === 'xb' || e.target === dlg) dlg.close();
  });
}
