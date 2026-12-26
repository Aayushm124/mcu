import { $, esc } from '../lib/utils.js';
import { LANDS, NAMES } from '../data/lands.js';

/*
  "More details" of a land: pictures, the story, who lives there and where to read it.
  The pictures are photos of our own globe, taken when the page opens (globe.photos), or a painting of ours.
  No comic art is used: the last part links to the official page of each comic instead.
*/

// simple signs for the character cards, drawn on a 24 x 24 grid
const SIGNS = {
  crown: 'M3 18h18M4 15 3 6l5 4 4-6 4 6 5-4-1 9z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 7v10M8 11h8',
  blade: 'M20 3l-1 5L9 18l-3-3L16 5zM5 13l6 6M7 17l-4 4',
  claw: 'M5 20C5 12 7 7 10 3M11 21c0-8 1-13 4-17M17 21c0-6 1-11 4-14',
  flask: 'M9 3h6M10 3v6l-6 10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2L14 9V3M7 15h10',
  chain: 'M9 12h6M10 8H7a4 4 0 0 0 0 8h3M14 8h3a4 4 0 0 1 0 8h-3',
  moon: 'M20 14.5A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10.500z',
  fist: 'M6 11V7a1.8 1.8 0 0 1 3.5 0 1.8 1.8 0 0 1 3.5 0 1.8 1.8 0 0 1 3.5 0A1.8 1.8 0 0 1 20 8v6c0 4-3 7-7 7s-7-3-7-6zM6 11h6a2 2 0 0 1 0 4H9',
  ghost: 'M5 21V11a7 7 0 0 1 14 0v10l-3-2-2 2-2-2-2 2-2-2zM9.5 11v.5M14.5 11v.5',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3 0-6 2-9z',
  web: 'M12 2v20M2 12h20M5 5l14 14M19 5L5 19M12 7l3.5 1.500L17 12l-1.5 3.500L12 17l-3.5-1.500L7 12l1.5-3.500z',
  gear: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.800M16.2 16.200L19 19M19 5l-2.8 2.800M7.8 16.200L5 19',
  star: 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.200L12 17l-5.6 3 1.2-6.200L3 9.500l6.3-.8z',
  gem: 'M7 4h10l4 6-9 11L3 10zM3 10h18M9 10l3 11 3-11-3-6z',
  skull:
    'M5 11a7 7 0 0 1 14 0c0 3-1 4-2.5 5v3h-9v-3C6 15 5 14 5 11zM9 11.500v.5M15 11.500v.5M12 14v1.500M10.5 19v-2M13.5 19v-2',
  leaf: 'M4 20C4 10 10 4 20 4c0 10-6 16-14 14M4 20c3-6 6-9 11-11',
  wave: 'M2 9c3-4 6-4 9 0s6 4 11-1M2 16c3-4 6-4 9 0s6 4 11-1',
  hammer: 'M5 4h14v7H5zM12 11v10M10 21h4',
  eye: 'M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  mask: 'M3 7c5 1 6 2 9 2s4-1 9-2c0 8-3 12-6 12-2 0-2-2-3-2s-1 2-3 2C6 19 3 15 3 7zM7 12l3 1M17 12l-3 1',
  wing: 'M3 5c8 0 14 3 18 14-4-3-7-3-10-3 1-1 2-1 2-2-3 0-5 0-7-2 1 0 2 0 3-1-3-1-5-3-6-6z',
  bow: 'M6 3c10 2 13 8 12 18M6 3l12 18M3 21L15 9M3 21l1-5M3 21l5-1',
};

// for comics whose own page we do not have
const GUIDE = 'https://www.marvel.com/comics/guides/538/secret-wars-warzones';

const sign = (name) =>
  `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SIGNS[name] ?? SIGNS.star}"/></svg>`;

const makers = (s) => s.replace(/, ([^,]*)$/, ' and $1');

export function initLandDetails(globe, { go }) {
  const page = $('sw-details');
  const stage = $('sw');
  let open = 0;
  let last = null; // what had the focus before

  const photo = (i, alt) => `<img data-photo="${i}" alt="${esc(alt)}" />`;
  const html = (n, l) => `
    <div class="det-bar"><button data-close>← Back to the globe</button>
      <span><button data-step="-1" aria-label="Previous land with a story">←</button><button data-step="1" aria-label="Next land with a story">→</button></span></div>
    <header class="det-hero">${photo(0, `${l.name} from above, on our 3D globe`)}
      <div><p>Land ${n} of 41</p><h2 tabindex="-1">${esc(NAMES[n])}</h2><p class="det-line">${esc(l.line)}</p></div></header>
    <div class="det-body">
      <section class="det-story">
        <div><p>${esc(l.story)}</p>
          ${l.secret ? `<button class="land-secret" data-secret><span>Show the spoiler</span><em>${esc(l.secret)}</em></button>` : ''}</div>
        <dl><dt>Ruled by</dt><dd>${esc(l.ruler)}</dd><dt>Made from</dt><dd>${esc(l.from)}</dd><dt>Number on the map</dt><dd>${n}</dd></dl>
      </section>
      <section><h3>Look around</h3>
        <div class="det-photos ${l.picture ? 'painted' : ''}">
          ${l.picture ? `<img src="./images/lands/${l.picture}" alt="Our painting of ${esc(l.name)}" loading="lazy" />` : ''}
          ${photo(1, `${l.name} up close`)}${photo(2, `${l.name} from the ground`)}</div></section>
      <section><h3>Who you meet here</h3>
        <ul class="det-cast">${l.cast.map(([a, b, s]) => `<li>${sign(s)}<div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join('')}</ul></section>
      <section><h3>See the real comic art</h3>
        ${l.comics
          .map(([a, b, url]) => {
            const text = `<b>${esc(a)} <i>(2015)</i></b><span>By ${esc(makers(b))}</span>`;
            return `<a class="det-comic" href="${url ?? GUIDE}" target="_blank" rel="noopener">${text}<em>${url ? 'Open on marvel.com' : 'Find it in the guide on marvel.com'} ↗</em></a>`;
          })
          .join('')}</section>
    </div>`;

  async function show(n) {
    const l = LANDS[n];
    if (!l) return;
    if (!open) last = document.activeElement;
    open = n;
    page.innerHTML = html(n, l);
    page.hidden = false;
    page.scrollTop = 0;
    stage.classList.add('detailed');
    page.querySelector('h2').focus({ preventScroll: true });
    // the page covers the globe now, so the globe can hold still for its photos
    await new Promise((r) => setTimeout(r, 60));
    const taken = await globe.photos(n);
    if (open !== n) return;
    page.querySelectorAll('[data-photo]').forEach((img) => {
      img.src = taken[+img.dataset.photo];
      img.classList.add('taken');
    });
  }
  function close() {
    if (!open) return;
    open = 0;
    page.hidden = true;
    page.innerHTML = '';
    stage.classList.remove('detailed');
    globe.photosDone();
    last?.focus?.({ preventScroll: true });
  }
  const told = Object.keys(LANDS).map(Number);
  page.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return close();
    const step = e.target.closest('[data-step]');
    if (step) {
      const n = told[(told.indexOf(open) + +step.dataset.step + told.length) % told.length];
      go(n);
      return show(n);
    }
    e.target.closest('[data-secret]')?.classList.add('open');
  });
  addEventListener('keydown', (e) => {
    if (!open || e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    close();
  });
  addEventListener('hashchange', close); // left the tab while the page was open
  return { open: show, close, isOpen: () => !!open };
}
