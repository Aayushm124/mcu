import { $, calm, esc } from '../lib/utils.js';
import { NAMES } from '../data/lands.js';
import { LAND_MAP, MAP_SIZE } from '../data/landMap.js';

/*
  The flat map of Battleworld: every land at once, with its name, which the globe can never show.
  The picture holds the colours and borders. The shapes over it are invisible until a land is pointed at.
  Picking a land closes the map and the globe flies there.
*/
const [W, H] = MAP_SIZE;
const numbers = Object.keys(LAND_MAP).map(Number);

function label(n) {
  const { at, room, name } = LAND_MAP[n];
  const [x, y] = at;
  // the wall has no ground to write on, so its number and name share a line
  if (!room) return `<g class="map-name is-wall"><text x="${x}" y="${y}">${n} ${esc(name[0])}</text></g>`;
  const longest = Math.max(...name.map((s) => s.length));
  const size = Math.max(9, Math.min(12.5, (room * 2) / (longest * 0.5)));
  const line = size * 1.14;
  const top = y - (20 + name.length * line) / 2 + 16;
  return `<g class="map-name"><text class="map-number" x="${x}" y="${top}">${n}</text>${name
    .map((s, i) => `<text x="${x}" y="${(top + line * (i + 1)).toFixed(1)}" font-size="${size}">${esc(s)}</text>`)
    .join('')}</g>`;
}

export function initLandMap(globe, { go }) {
  const page = $('sw-map');
  let last = null; // what had the focus before
  let lit = 0;

  // only made when somebody asks for it
  function build() {
    page.innerHTML = `
      <div class="det-bar"><button type="button" data-close>← Back to the globe</button></div>
      <div class="map-body">
        <div class="map-first">
        <header>
          <h2 tabindex="-1">Battleworld sector map</h2>
          <p>The names come from the 2015 comics. The layout is our own. Pick a land to fly there.</p>
        </header>
        <div class="map-sheet">
          <img src="./images/battleworld-map.webp" width="${W}" height="${H}" alt="" />
          <svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
            ${numbers.map((n) => `<path class="map-land" data-land="${n}" d="${LAND_MAP[n].path}" />`).join('')}
            ${numbers.map(label).join('')}
          </svg>
        </div>
        <button type="button" class="map-down" data-down>See the list of all 41 lands ↓</button>
        </div>
        <ol class="map-index" aria-label="All 41 lands">
          ${numbers
            .map(
              (n) =>
                `<li><button type="button" data-land="${n}"><i style="background:${LAND_MAP[n].colour};border-color:${LAND_MAP[n].accent}"></i><b>${n}</b>${esc(NAMES[n])}</button></li>`,
            )
            .join('')}
        </ol>
      </div>`;
  }

  /** Light a land on the map and in the list (0: none). */
  function light(n) {
    if (n === lit) return;
    lit = n;
    page.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
    if (n) page.querySelectorAll(`[data-land="${n}"]`).forEach((el) => el.classList.add('lit'));
  }
  const landOf = (e) => +(e.target.closest('[data-land]')?.dataset.land ?? 0);

  function open() {
    if (!page.hidden) return;
    if (!page.firstChild) build();
    last = document.activeElement;
    page.hidden = false;
    page.scrollTop = 0;
    globe.pause();
    page.querySelector('h2').focus({ preventScroll: true });
  }
  function close() {
    if (page.hidden) return;
    light(0);
    page.hidden = true;
    globe.photosDone();
    last?.focus?.({ preventScroll: true });
  }

  page.addEventListener('pointerover', (e) => e.pointerType !== 'touch' && light(landOf(e)));
  page.addEventListener('pointerleave', () => light(0));
  page.addEventListener('focusin', (e) => light(landOf(e)));
  page.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return close();
    if (e.target.closest('[data-down]'))
      return page.querySelector('.map-index').scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' });
    const n = landOf(e);
    if (!n) return;
    close();
    go(n);
  });
  addEventListener('keydown', (e) => {
    if (page.hidden || e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    close();
  });
  $('sw-open-map').addEventListener('click', open);
  return { open, close };
}
