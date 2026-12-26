import { $, esc } from '../lib/utils.js';
import { LANDS, NAMES } from '../data/lands.js';
import { LAND_VISUALS } from '../data/landVisuals.js';
import { LAND_DOSSIERS, FACTIONS, RELATION_KINDS } from '../data/landDossiers.js';

/*
  "More details" of a Battleworld land:
  - Real comic artwork for the domain and its characters
  - Tactical dossier: Doom's Law / Local Rules & Survival / Threat Rating meters
  - Origin World vs. Battleworld comparison
  - Border tensions, rivalries, wars and alliances (clickable cross-domain jumps)
  - Visual world guide (terrain, atmosphere, landmarks) & Inside the comics gallery
  - Character portrait dossiers with Role / Faction badges and "Also appears in…" cross-links
  - Swipeable / keyboard-navigable full-size lightbox gallery across all domain art & portraits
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

const dangerTier = (v) =>
  v >= 90
    ? ['Lethal', 'high']
    : v >= 75
      ? ['Extreme', 'high']
      : v >= 55
        ? ['High', 'mid']
        : v >= 35
          ? ['Moderate', 'low']
          : ['Low', 'safe'];

const magicTechLabel = (v) =>
  v <= 20 ? 'Pure Magic' : v <= 40 ? 'Mystic-Leaning' : v <= 60 ? 'Balanced' : v <= 80 ? 'Tech-Leaning' : 'Pure Tech';

const loyaltyLabel = (v) =>
  v >= 85 ? 'Devoted' : v >= 60 ? 'Loyal' : v >= 40 ? 'Uneasy' : v >= 15 ? 'Rebellious' : 'Quarantined';

export function initLandDetails(globe, { go }) {
  const page = $('sw-details');
  const stage = $('sw');
  let open = 0;
  let last = null; // what had the focus before

  // Swipeable & keyboard-navigable modal lightbox across all artwork & character portraits of the open land
  const lightbox = document.createElement('dialog');
  lightbox.className = 'det-lightbox';
  lightbox.setAttribute('closedby', 'any');
  lightbox.setAttribute('aria-labelledby', 'det-lb-title');
  document.body.appendChild(lightbox);

  let lbSlides = [];
  let lbIndex = 0;
  let touchStartX = null;
  let touchStartY = null;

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

  function buildSlides(n) {
    const l = LANDS[n];
    const v = LAND_VISUALS[n];
    const d = LAND_DOSSIERS[n];
    const slides = [
      {
        img: `./images/lands/${v.hero.img}`,
        alt: `${l.name} — ${v.hero.source}`,
        title: NAMES[n],
        badge: v.hero.source,
        lines: [
          ['', v.scene],
          ['Terrain', v.terrain],
          ['Atmosphere', v.atmosphere],
        ],
      },
      {
        img: `./images/origins/${d.compare.originImg}`,
        alt: `${d.compare.originTitle} — ${d.compare.originLabel}`,
        title: d.compare.originTitle,
        badge: `Original Comics · ${d.compare.originLabel}`,
        faction: 'hero',
        lines: [
          ['Original World', d.compare.origin],
          ['Battleworld Twist', d.compare.twist],
        ],
      },
      ...v.gallery.map((g) => ({
        img: `./images/lands/${g.img}`,
        alt: `${g.title} — ${g.source}`,
        title: g.title,
        badge: g.source,
        lines: [['', g.caption]],
      })),
      ...l.cast.map(([name, role], i) => {
        const cv = v.cast[i];
        const fKey = d.factions[i];
        return {
          person: i,
          img: cv.img && `./images/characters/${cv.img}`,
          alt: `${name} — Marvel Comics portrait`,
          title: name,
          badge: `${FACTIONS[fKey]} · ${cv.reality}`,
          faction: fKey,
          lines: [
            ['Role', role],
            ['Look', cv.look],
            ['Powers', cv.powers],
          ],
        };
      }),
    ];
    // somebody we have no right picture of yet has a card on the page, but no slide
    return slides.filter((s) => s.img);
  }

  function renderLightbox() {
    const item = lbSlides[lbIndex];
    if (!item) return;
    lightbox.innerHTML = `
      <div class="det-lb-shell">
        <button class="det-lb-close" type="button" data-lb-close aria-label="Close artwork preview">✕</button>
        <div class="det-lb-media">
          <button class="det-lb-nav prev" type="button" data-lb-step="-1" aria-label="Previous artwork">←</button>
          <img src="${esc(item.img)}" alt="${esc(item.alt)}" />
          <button class="det-lb-nav next" type="button" data-lb-step="1" aria-label="Next artwork">→</button>
          <span class="det-lb-count">${lbIndex + 1} / ${lbSlides.length}</span>
        </div>
        <div class="det-lb-meta">
          ${item.badge ? `<span class="det-lb-badge${item.faction ? ` is-${item.faction}` : ''}">${esc(item.badge)}</span>` : ''}
          <h3 id="det-lb-title">${esc(item.title)}</h3>
          ${item.lines.map(([label, text]) => (label ? `<p><b>${esc(label)}:</b> ${esc(text)}</p>` : `<p>${esc(text)}</p>`)).join('')}
          <p class="det-lb-hint">Swipe or use ← / → keys to flip through ${esc(NAMES[open])}.</p>
        </div>
      </div>`;
  }

  function openLightbox(index) {
    if (!open) return;
    lbSlides = buildSlides(open);
    lbIndex = ((index % lbSlides.length) + lbSlides.length) % lbSlides.length;
    renderLightbox();
    if (!lightbox.open) lightbox.showModal();
  }

  function stepLightbox(dir) {
    if (!lightbox.open || !lbSlides.length) return;
    lbIndex = (lbIndex + dir + lbSlides.length) % lbSlides.length;
    renderLightbox();
  }

  lightbox.addEventListener('click', (e) => {
    if (e.target.closest('[data-lb-close]')) return lightbox.close();
    const step = e.target.closest('[data-lb-step]');
    if (step) stepLightbox(+step.dataset.lbStep);
  });

  lightbox.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true },
  );

  lightbox.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = touchStartY = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    },
    { passive: true },
  );

  const html = (n, l, v, d) => {
    const heroSrc = `./images/lands/${v.hero.img}`;
    const [dLabel, dTone] = dangerTier(d.ratings.danger);
    const mtLabel = magicTechLabel(d.ratings.magicTech);
    const lLabel = loyaltyLabel(d.ratings.loyalty);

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

      <section class="det-dossier">
        <div class="det-rules-box">
          <h3>Doom’s Law &amp; local rules</h3>
          <ul class="det-rules">
            ${d.rules.map((r) => `<li><span class="det-rule-dot" aria-hidden="true">▸</span><span>${esc(r)}</span></li>`).join('')}
          </ul>
        </div>
        <div class="det-meters-box">
          <h3>Survival &amp; threat rating</h3>
          <div class="det-meter">
            <div class="det-meter-top"><span>Danger level</span><b class="tone-${dTone}">${dLabel} · ${d.ratings.danger}/100</b></div>
            <div class="det-bar-track" role="img" aria-label="Danger level ${d.ratings.danger} out of 100 (${dLabel})">
              <div class="det-bar-fill tone-${dTone}" style="width:${d.ratings.danger}%"></div>
            </div>
          </div>
          <div class="det-meter">
            <div class="det-meter-top"><span>Magic vs. Tech</span><b>${mtLabel}</b></div>
            <div class="det-spectrum-track" role="img" aria-label="Magic versus Tech balance: ${mtLabel}">
              <span class="det-spectrum-pin" style="left:${d.ratings.magicTech}%"></span>
            </div>
            <div class="det-spectrum-ends"><span>Magic</span><span>Tech</span></div>
          </div>
          <div class="det-meter">
            <div class="det-meter-top"><span>Loyalty to Doom</span><b>${lLabel} · ${d.ratings.loyalty}%</b></div>
            <div class="det-bar-track" role="img" aria-label="Loyalty to Doom ${d.ratings.loyalty} percent (${lLabel})">
              <div class="det-bar-fill tone-gold" style="width:${d.ratings.loyalty}%"></div>
            </div>
          </div>
        </div>
      </section>

      <section class="det-compare-sec">
        <div class="det-sec-head">
          <h3>Origin world vs. Battleworld</h3>
          <p class="det-sub">Drag the divider left or right to compare the original comic era with Doom’s Battleworld.</p>
        </div>
        <div class="det-wipe" style="--split:50%">
          <div class="det-wipe-layer bw">
            <img class="det-wipe-img" src="${heroSrc}" alt="${esc(`${NAMES[n]} — Battleworld comic art`)}"
                 width="${v.hero.w}" height="${v.hero.h}" loading="lazy" />
          </div>
          <div class="det-wipe-layer orig">
            <img class="det-wipe-img" src="./images/origins/${d.compare.originImg}"
                 alt="${esc(`${d.compare.originTitle} — original comic art`)}"
                 width="${d.compare.originW}" height="${d.compare.originH}" loading="lazy" />
          </div>
          <span class="det-wipe-pill orig" aria-hidden="true">Original · ${esc(d.compare.originLabel)}</span>
          <span class="det-wipe-pill bw" aria-hidden="true">Battleworld · ${esc(v.hero.source)}</span>
          <div class="det-wipe-line" aria-hidden="true"></div>
          <span class="det-wipe-handle" aria-hidden="true">◄ ►</span>
          <input class="det-wipe-range" type="range" min="0" max="100" value="50"
                 aria-label="Slide to compare ${esc(d.compare.originTitle)} with Battleworld's ${esc(NAMES[n])}" />
        </div>
        <div class="det-compare">
          <div class="det-cmp-col origin">
            <div class="det-cmp-top">
              <span class="det-cmp-tag">Original comics · ${esc(d.compare.originTitle)}</span>
              <button type="button" class="det-cmp-zoom" data-zoom="origin">View cover ↗</button>
            </div>
            <p>${esc(d.compare.origin)}</p>
          </div>
          <div class="det-cmp-col twist">
            <div class="det-cmp-top">
              <span class="det-cmp-tag">How Doom twisted it</span>
              <button type="button" class="det-cmp-zoom" data-zoom="hero">View art ↗</button>
            </div>
            <p>${esc(d.compare.twist)}</p>
          </div>
        </div>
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
          <h3>Border tensions &amp; alliances</h3>
          <p class="det-sub">Rivalries, wars, and routes connecting ${esc(NAMES[n])} to other Battleworld domains. Click any land to jump there.</p>
        </div>
        <ul class="det-relations">
          ${d.relations
            .map(
              (rel) => `
            <li class="det-rel kind-${rel.kind}">
              <button type="button" class="det-rel-btn" data-jump="${rel.land}">
                <div class="det-rel-top">
                  <span class="det-rel-badge kind-${rel.kind}">${esc(RELATION_KINDS[rel.kind])}</span>
                  <span class="det-rel-go">Land ${rel.land} →</span>
                </div>
                <b>${esc(NAMES[rel.land])}</b>
                <p>${esc(rel.note)}</p>
              </button>
            </li>`,
            )
            .join('')}
        </ul>
      </section>

      <section>
        <div class="det-sec-head">
          <h3>Inside the comics</h3>
          <p class="det-sub">Original Marvel comic artwork from this domain. Click any panel or cover to open the swipeable gallery.</p>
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
          <p class="det-sub">Comic portraits, faction roles, appearance, powers, and variant cross-links in ${esc(NAMES[n])}. Click any portrait to open the gallery.</p>
        </div>
        <ul class="det-cast">
          ${l.cast
            .map(([name, role, s], i) => {
              const cv = v.cast[i];
              const fKey = d.factions[i];
              const also = d.alsoIn[i] || [];
              return `
            <li class="det-char">
${
  cv.img
    ? `<button type="button" class="det-char-art" data-zoom="char" data-idx="${i}" aria-label="Inspect portrait of ${esc(name)}">
                <img src="./images/characters/${cv.img}" alt="${esc(`${name} — Marvel Comics portrait`)}"
                     width="${cv.w}" height="${cv.h}" loading="lazy" style="object-position:${cv.pos}" />
                <span class="det-char-fallback" hidden>${sign(s)}</span>
              </button>`
    : `<span class="det-char-art is-empty">${sign(s)}</span>`
}
              <div class="det-char-info">
                <div class="det-char-head">
                  <b>${esc(name)}</b>
                  <span class="det-char-tags">
                    <span class="det-faction is-${fKey}">${esc(FACTIONS[fKey])}</span>
                    <span class="det-reality">${esc(cv.reality)}</span>
                  </span>
                </div>
                <p class="det-char-role">${esc(role)}</p>
                <dl class="det-char-specs">
                  <div><dt>Look</dt><dd>${esc(cv.look)}</dd></div>
                  <div><dt>Powers</dt><dd>${esc(cv.powers)}</dd></div>
                </dl>
                ${
                  also.length
                    ? `<div class="det-also"><span>Also appears in</span>${also
                        .map(
                          ([landId, variant]) =>
                            `<button type="button" class="det-also-chip" data-jump="${landId}" title="Jump to ${esc(NAMES[landId])} (${esc(variant)})">${esc(NAMES[landId])} ↗</button>`,
                        )
                        .join('')}</div>`
                    : ''
                }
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
    const d = LAND_DOSSIERS[n];
    if (!l || !v || !d) return;
    if (lightbox.open) lightbox.close();
    if (!open) last = document.activeElement;
    open = n;
    page.innerHTML = html(n, l, v, d);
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
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      const targetLand = +jump.dataset.jump;
      if (LANDS[targetLand]) {
        go(targetLand);
        return show(targetLand);
      }
    }
    const secret = e.target.closest('[data-secret]');
    if (secret) {
      secret.classList.add('open');
      return;
    }
    const zoom = e.target.closest('[data-zoom]');
    if (zoom && open) {
      const kind = zoom.dataset.zoom;
      if (kind === 'hero') return openLightbox(0);
      if (kind === 'origin') return openLightbox(1);
      if (kind === 'gallery') return openLightbox(2 + +zoom.dataset.idx);
      if (kind === 'char') return openLightbox(buildSlides(open).findIndex((s) => s.person === +zoom.dataset.idx));
    }
  });

  page.addEventListener('input', (e) => {
    const range = e.target.closest('.det-wipe-range');
    if (range) range.closest('.det-wipe')?.style.setProperty('--split', `${range.value}%`);
  });

  addEventListener('keydown', (e) => {
    if (!open) return;
    if (lightbox.open) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      }
      return;
    }
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    close();
  });
  addEventListener('hashchange', close); // left the tab while the page was open
  return { open: show, close, isOpen: () => !!open };
}
