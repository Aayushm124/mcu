import { $, esc } from '../lib/utils.js';
import { LANDS, NAMES } from '../data/lands.js';
import { LAND_VISUALS } from '../data/landVisuals.js';

/*
  "More details" of a Battleworld land: real comic artwork for the domain and its characters,
  a visual world guide (terrain, atmosphere, landmarks), expanded character profiles,
  and official marvel.com reading links.
*/

// Fallback signs if a character portrait ever fails to load, drawn on a 24 x 24 grid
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

  // Reusable modal lightbox for full-size inspection of comic land art & character portraits
  const lightbox = document.createElement('dialog');
  lightbox.className = 'det-lightbox';
  lightbox.setAttribute('closedby', 'any');
  lightbox.setAttribute('aria-labelledby', 'det-lb-title');
  document.body.appendChild(lightbox);

  // Fallback light-dismiss for browsers without <dialog closedby> support (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    lightbox.addEventListener('click', (event) => {
      if (event.target !== lightbox) return;
      const rect = lightbox.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) lightbox.close();
    });
  }

  function openLightbox({ img, alt, title, badge, lines }) {
    lightbox.innerHTML = `
      <div class="det-lb-shell">
        <button class="det-lb-close" type="button" aria-label="Close artwork preview">✕</button>
        <div class="det-lb-media">
          <img src="${esc(img)}" alt="${esc(alt)}" />
        </div>
        <div class="det-lb-meta">
          ${badge ? `<span class="det-lb-badge">${esc(badge)}</span>` : ''}
          <h3 id="det-lb-title">${esc(title)}</h3>
          ${lines.map(([label, text]) => (label ? `<p><b>${esc(label)}:</b> ${esc(text)}</p>` : `<p>${esc(text)}</p>`)).join('')}
        </div>
      </div>`;
    lightbox.querySelector('.det-lb-close').addEventListener('click', () => lightbox.close());
    lightbox.showModal();
  }

  const html = (n, l, v) => {
    const heroSrc = `./images/lands/${v.hero.img}`;
    return `
    <div class="det-bar"><button data-close>← Back to the globe</button>
      <span><button data-step="-1" aria-label="Previous land with a story">←</button><button data-step="1" aria-label="Next land with a story">→</button></span></div>
    <header class="det-hero">
      <img src="${heroSrc}" alt="${esc(`${l.name} — comic art from ${v.hero.source}`)}"
           width="${v.hero.w}" height="${v.hero.h}" fetchpriority="high"
           style="object-position:${v.hero.pos}" />
      <button type="button" class="det-hero-zoom" data-zoom="hero" aria-label="Inspect full comic art of ${esc(l.name)}">
        <span>${esc(v.hero.source)}</span> ↗
      </button>
      <div><p>Land ${n} of 41 · Battleworld</p><h2 tabindex="-1">${esc(NAMES[n])}</h2><p class="det-line">${esc(l.line)}</p></div>
    </header>
    <div class="det-body">
      <section class="det-story">
        <div>
          <p>${esc(l.story)}</p>
          ${l.secret ? `<button class="land-secret" data-secret><span>Show the spoiler</span><em>${esc(l.secret)}</em></button>` : ''}
        </div>
        <dl>
          <dt>Ruled by</dt><dd>${esc(l.ruler)}</dd>
          <dt>Made from</dt><dd>${esc(l.from)}</dd>
          <dt>Terrain</dt><dd>${esc(v.terrain)}</dd>
          <dt>Atmosphere</dt><dd>${esc(v.atmosphere)}</dd>
          <dt>Map sector</dt><dd>Land ${n} of 41</dd>
        </dl>
      </section>

      <section class="det-visual">
        <div class="det-sec-head">
          <h3>What it looks like</h3>
          <p class="det-scene">${esc(v.scene)}</p>
        </div>
        <ul class="det-landmarks">
          ${v.landmarks
            .map(
              ([place, desc]) => `
            <li>
              <span class="det-pin" aria-hidden="true">◆</span>
              <div><b>${esc(place)}</b><p>${esc(desc)}</p></div>
            </li>`,
            )
            .join('')}
        </ul>
      </section>

      <section>
        <div class="det-sec-head">
          <h3>Inside the comics</h3>
          <p class="det-sub">Original Marvel comic artwork from this domain. Click any panel or cover to inspect full-size.</p>
        </div>
        <div class="det-gallery">
          ${v.gallery
            .map((g, i) => {
              const portrait = g.w / g.h < 0.92;
              return `
            <figure class="det-card ${portrait ? 'is-cover' : 'is-panel'}">
              <button type="button" class="det-card-btn" data-zoom="gallery" data-idx="${i}" aria-label="View full art: ${esc(g.title)}">
                <div class="det-frame">
                  <img src="./images/lands/${g.img}" alt="${esc(`${g.title} — ${g.source}`)}"
                       width="${g.w}" height="${g.h}" loading="lazy" />
                  <span class="det-zoom-pill" aria-hidden="true">Inspect ↗</span>
                </div>
              </button>
              <figcaption>
                <div class="det-cap-top"><b>${esc(g.title)}</b><span>${esc(g.source)}</span></div>
                <p>${esc(g.caption)}</p>
              </figcaption>
            </figure>`;
            })
            .join('')}
        </div>
      </section>

      <section>
        <div class="det-sec-head">
          <h3>Who you meet here</h3>
          <p class="det-sub">Comic portraits, visual appearance, and powers of the key figures in ${esc(NAMES[n])}. Click a portrait for a closer look.</p>
        </div>
        <ul class="det-cast">
          ${l.cast
            .map(([name, role, s], i) => {
              const cv = v.cast[i];
              return `
            <li class="det-char">
              <button type="button" class="det-char-art" data-zoom="char" data-idx="${i}" aria-label="Inspect portrait of ${esc(name)}">
                <img src="./images/characters/${cv.img}" alt="${esc(`${name} — Marvel Comics portrait`)}"
                     width="${cv.w}" height="${cv.h}" loading="lazy" style="object-position:${cv.pos}" />
                <span class="det-char-fallback" hidden>${sign(s)}</span>
              </button>
              <div class="det-char-info">
                <div class="det-char-head">
                  <b>${esc(name)}</b>
                  <span class="det-reality">${esc(cv.reality)}</span>
                </div>
                <p class="det-char-role">${esc(role)}</p>
                <dl class="det-char-specs">
                  <div><dt>Look</dt><dd>${esc(cv.look)}</dd></div>
                  <div><dt>Powers</dt><dd>${esc(cv.powers)}</dd></div>
                </dl>
              </div>
            </li>`;
            })
            .join('')}
        </ul>
      </section>

      <section><h3>Read the official comics</h3>
        ${l.comics
          .map(([a, b, url]) => {
            const text = `<b>${esc(a)} <i>(2015)</i></b><span>By ${esc(makers(b))}</span>`;
            return `<a class="det-comic" href="${url ?? GUIDE}" target="_blank" rel="noopener">${text}<em>${url ? 'Open on marvel.com' : 'Find it in the guide on marvel.com'} ↗</em></a>`;
          })
          .join('')}</section>
    </div>`;
  };

  function show(n) {
    const l = LANDS[n];
    const v = LAND_VISUALS[n];
    if (!l || !v) return;
    if (!open) last = document.activeElement;
    open = n;
    page.innerHTML = html(n, l, v);
    page.hidden = false;
    page.scrollTop = 0;
    stage.classList.add('detailed');
    globe.pause?.();
    page.querySelector('h2').focus({ preventScroll: true });

    // Attach graceful fallback if any portrait ever fails to load
    page.querySelectorAll('.det-char-art img').forEach((img) => {
      img.addEventListener('error', () => {
        img.hidden = true;
        const fb = img.nextElementSibling;
        if (fb) fb.hidden = false;
      });
    });
  }

  function close() {
    if (!open) return;
    if (lightbox.open) lightbox.close();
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
    const secret = e.target.closest('[data-secret]');
    if (secret) {
      secret.classList.add('open');
      return;
    }
    const zoom = e.target.closest('[data-zoom]');
    if (zoom && open) {
      const l = LANDS[open];
      const v = LAND_VISUALS[open];
      const kind = zoom.dataset.zoom;
      if (kind === 'hero') {
        openLightbox({
          img: `./images/lands/${v.hero.img}`,
          alt: `${l.name} — ${v.hero.source}`,
          title: NAMES[open],
          badge: v.hero.source,
          lines: [
            ['', v.scene],
            ['Terrain', v.terrain],
            ['Atmosphere', v.atmosphere],
          ],
        });
      } else if (kind === 'gallery') {
        const g = v.gallery[+zoom.dataset.idx];
        if (g) {
          openLightbox({
            img: `./images/lands/${g.img}`,
            alt: `${g.title} — ${g.source}`,
            title: g.title,
            badge: g.source,
            lines: [['', g.caption]],
          });
        }
      } else if (kind === 'char') {
        const i = +zoom.dataset.idx;
        const c = l.cast[i];
        const cv = v.cast[i];
        if (c && cv) {
          openLightbox({
            img: `./images/characters/${cv.img}`,
            alt: `${c[0]} — Marvel Comics portrait`,
            title: c[0],
            badge: `${cv.reality} · ${NAMES[open]}`,
            lines: [
              ['Role', c[1]],
              ['Look', cv.look],
              ['Powers', cv.powers],
            ],
          });
        }
      }
    }
  });

  addEventListener('keydown', (e) => {
    if (!open || e.key !== 'Escape' || lightbox.open) return;
    e.stopImmediatePropagation();
    close();
  });
  addEventListener('hashchange', close); // left the tab while the page was open
  return { open: show, close, isOpen: () => !!open };
}
