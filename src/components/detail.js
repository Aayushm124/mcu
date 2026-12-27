import { $, esc, formatDate, daysUntil } from '../lib/utils.js';
import { DATA, mainBefore, neighbours, placeLabel, typeLabel, why } from '../lib/data.js';
import { spoilersShown, spoilerLabel, toggleSpoilers } from '../lib/spoilers.js';
import { cardHTML } from './card.js';
import { openPath } from './path.js';
import { TAB_OPEN } from '../lib/theories.js';

const status = (x) => {
  if (!x.upcoming) return 'Released';
  const d = daysUntil(x.date);
  return d === 0 ? 'Out today' : `In ${d} days`;
};

/** Button that opens the fan theories about this title. */
const theoriesButton = (x) => (TAB_OPEN ? `<button class="dt-theories" data-theories="${x.i}">Theories</button>` : '');

/** Button that opens the 3D watch path (only when the title connects to something). */
const pathButton = (x) =>
  x.before.length || x.after.length ? `<button class="pathbtn" data-path="${x.i}">See the path</button>` : '';

const FEW = 3; // notes shown before "Show more"

/** How this title connects to others: what it picks up from, then what it leads to. */
function connections(x) {
  const rows = [
    ...mainBefore(x).map((y) => ({ lead: 'Picks up from', y, text: why(x, y) })),
    ...x.after.map((y) => ({ lead: 'Leads to', y, text: why(y, x) })),
  ].filter((r) => r.text);
  if (!rows.length) return '';
  // keep both directions in view: when there are many, the first "leads to" moves up into the short list
  const firstAfter = rows.findIndex((r) => r.lead === 'Leads to');
  if (firstAfter >= FEW) rows.splice(FEW - 1, 0, ...rows.splice(firstAfter, 1));
  const extra = rows.length - FEW;
  return `
    <section class="links ${spoilersShown() ? 'open' : 'veiled'}" aria-labelledby="links-h">
      <div class="links-h">
        <h3 id="links-h">How it connects</h3>
        <button class="pl-toggle" type="button" data-spoil>${spoilerLabel()}</button>
      </div>
      ${rows
        .map(
          (r, k) => `<div class="pl-row"${k >= FEW ? ' hidden' : ''}>
            <span class="pl-lead">${r.lead} <button type="button" data-go="${r.y.i}">${esc(r.y.title)}</button></span>
            <p class="pl-text">${esc(r.text)}</p>
          </div>`,
        )
        .join('')}
      ${extra > 0 ? `<button class="links-more" type="button" data-more>Show ${extra} more</button>` : ''}
    </section>`;
}

/** Released titles that need nothing else watched first say so, instead of showing an empty path. */
const standalone = (x) =>
  x.standalone ? `<p class="solo"><b>Standalone, watch it any time.</b> ${esc(x.standalone)}</p>` : '';

/** Open the detail panel for title index i. */
export function openDetail(i) {
  const x = DATA[i];
  const [prev, next] = neighbours(x);
  $('dlc').innerHTML = `
    ${cardHTML(x, 'tabindex="-1"')}
    <div class="dbody">
      <button class="x" id="xb" aria-label="Close">×</button>
      <h2 id="dt">${esc(x.title)}</h2>
      <div class="meta"><span>${typeLabel(x)}</span><span>${placeLabel(x)}</span><span>${status(x)}</span></div>
      <p>${esc(x.synopsis)}</p>
      ${standalone(x)}
      <dl class="facts">
        <dt>Release</dt><dd>${formatDate(x.date)}</dd>
        <dt>${x.type === 'film' ? 'Director' : 'Lead creative'}</dt><dd>${esc(x.director)}</dd>
        <dt>Starring</dt><dd>${esc(x.cast)}</dd>
        ${x.season ? `<dt>Season ${x.season.number}</dt><dd>${x.season.text}</dd>` : ''}
      </dl>
      ${connections(x)}
      <div class="dt-doors">${pathButton(x)}${theoriesButton(x)}</div>
      <div class="nav">
        ${prev ? `<button data-go="${prev.i}">← ${esc(prev.title)}</button>` : ''}
        ${next ? `<button data-go="${next.i}">${esc(next.title)} →</button>` : ''}
      </div>
    </div>`;
  const dlg = $('dlg');
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  $('xb').focus();
}

/** onTheories(title): somebody wants to read what people think about this title. */
export function initDetail({ onTheories }) {
  const dlg = $('dlg');
  dlg.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) return openDetail(+go.dataset.go);
    const path = e.target.closest('[data-path]');
    if (path) return openPath(+path.dataset.path);
    const theories = e.target.closest('[data-theories]');
    if (theories) {
      dlg.close();
      return onTheories(DATA[+theories.dataset.theories]);
    }
    if (e.target.closest('[data-spoil], .veiled .pl-text')) {
      const shown = toggleSpoilers();
      const box = dlg.querySelector('.links');
      box.classList.toggle('open', shown);
      box.classList.toggle('veiled', !shown);
      box.querySelector('[data-spoil]').textContent = spoilerLabel();
      return;
    }
    const more = e.target.closest('[data-more]');
    if (more) {
      dlg.querySelectorAll('.links .pl-row[hidden]').forEach((r) => (r.hidden = false));
      more.remove();
      return;
    }
    if (e.target.id === 'xb' || e.target === dlg) dlg.close();
  });
}
