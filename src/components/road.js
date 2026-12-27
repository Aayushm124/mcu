import { $, calm, esc } from '../lib/utils.js';
import { PATH, SHORT_WAY, EDGE } from '../data/road.js';
import { stoneKeys, LEFT, RIGHT, CROSS } from './stoneKeys.js';

/*
  "See the path": the comics that lead to Secret Wars, as a chart that grows into the globe.
  The globe steps aside to the right edge, and the roads run from the oldest comics on the left into it.
  Where there is no room for a chart (phones, narrow windows) it is one road from top to bottom.
  A comic opens as a card with its story, its pictures and its ending behind a button.
*/
const byId = new Map(PATH.map((c) => [c.id, c]));
const END = PATH.at(-1);
const COLUMNS = 5;
const ROWS = 4;
const TOP = 86; // the bar with the title
const clamp = (a, x, b) => Math.max(a, Math.min(x, b));

export function initRoad(stage, globe) {
  const page = $('sw-path');
  const card = document.createElement('dialog');
  card.className = 'path-card';
  card.setAttribute('aria-labelledby', 'path-card-title');
  document.body.append(card);
  let last = null; // what had the focus before
  let size = ''; // the stage this chart was drawn for
  let shown = 0; // the comic on the card
  let picture = 0;

  const issues = (c) => esc(c.issues).replace(/#(\d+)–(\d+)/g, '<nobr>#$1–$2</nobr>');
  const slab = (c, w, h, line) =>
    stoneKeys(
      h,
      [
        {
          w,
          label: `${c.title}, ${c.issues}, ${c.year}`,
          data: { comic: c.id },
          html: `<small>${c.year}</small><b>${esc(c.title)}</b><i>${issues(c)}</i>${line ? `<em>${esc(c.line)}</em>` : ''}`,
        },
      ],
      `path-slab${c.gold ? ' is-gold' : ''}`,
      { gold: c.gold, stone: PATH.indexOf(c) },
    );

  const head = `
    <header class="path-head">
      <button type="button" data-close>← Back to the globe</button>
      <div>
        <h2 id="path-title" tabindex="-1">The road to Secret Wars</h2>
        <p>Pick a comic to see what happens in it.</p>
      </div>
      <ul>
        <li class="is-gold">The short way: ${SHORT_WAY} issues</li>
        <li>The whole story</li>
      </ul>
    </header>`;

  /** The chart, beside the globe. */
  function chart(W, H) {
    const left = Math.max(28, W * 0.035);
    const right = W * (1 - EDGE) - 30;
    const w = Math.round(clamp(170, (right - left - (COLUMNS - 1) * 36) / COLUMNS, 276));
    const step = (right - left - w) / (COLUMNS - 1);
    const pitch = (H - TOP - 34) / ROWS;
    const line = w > 188 && pitch > 134;
    const big = w > 250 && pitch > 170; // large screens get larger letters
    const h = Math.round(Math.min(big ? 146 : line ? 122 : 92, pitch - 14));
    const box = (c) => {
      const [col, row] = c.at;
      return { x: left + col * step, y: TOP + row * pitch + (pitch - h) / 2, w, h };
    };
    const globeX = W * (1 - EDGE) + 14;
    const middle = H / 2;

    const roads = [];
    for (const c of PATH)
      for (const [id, kind] of Object.entries(c.to)) {
        const a = box(c);
        const end = id === END.id;
        const goal = byId.get(id);
        const b = end ? { x: globeX, y: middle, w: 0, h: 0 } : box(goal);
        const x1 = a.x + a.w - 3;
        const y1 = a.y + a.h / 2;
        const x2 = b.x + (end ? 0 : 4);
        let y2 = b.y + b.h / 2;
        // roads that end at the same stone arrive one below the other
        if (!end) {
          const into = PATH.filter((o) => o.to[id]);
          into.sort((o, p) => o.at[1] - p.at[1]);
          y2 += (into.indexOf(c) - (into.length - 1) / 2) * Math.min(13, (b.h * 0.7) / into.length);
        }
        let d;
        if (kind === 'dotted') {
          const low = H - 16;
          d = `M${a.x + a.w / 2} ${a.y + a.h}C${a.x + a.w / 2} ${low} ${a.x + a.w} ${low} ${a.x + a.w * 1.5} ${low}L${right - w} ${low}C${right} ${low} ${globeX - 20} ${H * 0.86} ${globeX + 6} ${H * 0.72}`;
        } else {
          // straight on past the empty places, then across in the last gap
          const bend = end ? x1 : x2 - (step - w) * 1.25;
          const m = (Math.max(bend, x1) + x2) / 2;
          d = `M${x1} ${y1}${bend > x1 ? `L${bend} ${y1}` : ''}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`;
        }
        roads.push({ d, kind, from: c.at[0], long: kind === 'dotted' || goal.at?.[0] - c.at[0] > 1 });
      }
    roads.sort((a, b) => (a.kind === 'gold') - (b.kind === 'gold')); // gold lies on top

    page.classList.toggle('is-big', big);
    page.innerHTML = `${head}
      <svg class="path-roads" viewBox="0 0 ${W} ${H}" aria-hidden="true">${roads
        .map(
          (r) =>
            `<g class="is-${r.kind}" style="--at:${(0.35 + r.from * 0.42).toFixed(2)}s;--time:${r.long ? 1.5 : 0.5}s">${[
              'wide',
              'base',
              'core',
              'flow',
            ]
              .map((k) => `<path class="${k}" d="${r.d}" pathLength="100"/>`)
              .join('')}</g>`,
        )
        .join('')}</svg>
      <button type="button" class="path-end" data-comic="${END.id}" style="left:${W * (1 - EDGE)}px">
        <b>${esc(END.title)}</b><span>${issues(END).replace(`${END.title} `, '')}</span>
      </button>`;
    for (const c of PATH) {
      if (c.end) continue;
      const b = box(c);
      const el = slab(c, w, h, line);
      Object.assign(el.style, { left: `${b.x}px`, top: `${b.y}px` });
      el.style.setProperty('--at', `${(0.2 + c.at[0] * 0.42).toFixed(2)}s`);
      page.append(el);
    }
  }

  /** One road from top to bottom. */
  function list(W) {
    page.innerHTML = `${head}<ol class="path-list"></ol>`;
    const w = Math.min(W - 36 - 34, 460);
    PATH.forEach((c) => {
      const li = document.createElement('li');
      li.className = `${c.gold ? 'is-gold' : ''}${c.to[END.id] === 'dotted' ? ' is-dotted' : ''}`;
      li.innerHTML = `<p>${esc(c.road)}</p>`;
      li.append(slab(c, w, 118, true));
      page.lastElementChild.append(li);
    });
  }

  function draw() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!W || !H || size === `${W} ${H}`) return;
    size = `${W} ${H}`;
    const wide = W >= 1140 && H >= 470;
    page.classList.toggle('is-list', !wide);
    if (wide) chart(W, H);
    else list(W);
    globe.aside(wide);
    // on a list nobody sees the globe
    if (wide) globe.photosDone();
    else globe.pause();
  }

  function open() {
    if (!page.hidden) return;
    last = document.activeElement;
    page.hidden = false;
    page.classList.remove('settled');
    stage.classList.add('on-path');
    size = '';
    draw();
    page.scrollTop = 0;
    page.querySelector('h2').focus({ preventScroll: true });
  }
  function close() {
    if (page.hidden) return;
    if (card.open) card.close();
    page.hidden = true;
    page.innerHTML = '';
    stage.classList.remove('on-path');
    globe.aside(false);
    globe.photosDone();
    last?.focus?.({ preventScroll: true });
  }

  // ---------- the card of one comic ----------
  const key = (html, label, data) => ({ w: 58, html, label, data });
  const keys = stoneKeys(
    48,
    [
      key(LEFT, 'Previous comic', { turn: -1 }),
      key(RIGHT, 'Next comic', { turn: 1 }),
      key(CROSS, 'Close', { turn: 0 }),
    ],
    'path-keys',
  );

  function fill() {
    const c = PATH[shown];
    const photos = c.pictures ?? [];
    const p = photos[picture];
    const held = card.contains(document.activeElement) && document.activeElement;
    card.className = `path-card${c.gold ? ' is-gold' : ''}${p ? ' has-pictures' : ''}`;
    card.innerHTML = `
      ${
        p
          ? `<figure>
              <img src="./images/path/${p.img}" alt="${esc(p.title)}" />
              <figcaption>${esc(p.title)}${p.source ? `<small>${esc(p.source)}</small>` : ''}</figcaption>
              ${photos.length > 1 ? `<div>${photos.map((q, i) => `<button type="button" data-picture="${i}" aria-label="${esc(q.title)}" aria-pressed="${i === picture}"><img src="./images/path/${q.img}" alt="" loading="lazy" /></button>`).join('')}</div>` : ''}
            </figure>`
          : ''
      }
      <div class="path-text">
        <p class="path-road">${esc(c.road)}, ${c.year}</p>
        <h3 id="path-card-title">${esc(c.title)}</h3>
        <p class="path-issues">${issues(c)}${c.gold ? '<span>Part of the short way</span>' : ''}</p>
        <p>${esc(c.story)}</p>
        <h4>Why it matters</h4>
        <p>${esc(c.why)}</p>
        <button type="button" class="land-secret" data-secret><span>Show the spoiler</span><em>${esc(c.spoiler)}</em></button>
        ${c.end ? '<button type="button" class="path-go" data-globe>Look around on the planet</button>' : ''}
      </div>`;
    card.querySelector('.path-text').append(keys);
    held?.focus?.({ preventScroll: true });
    card.scrollTop = 0;
    page.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
    const lit = page.querySelector(`[data-comic="${c.id}"]`);
    lit?.classList.add('lit');
  }
  function show(i) {
    shown = (i + PATH.length) % PATH.length;
    picture = 0;
    fill();
    if (!card.open) card.showModal();
  }

  card.addEventListener('click', (e) => {
    if (e.target === card) return card.close(); // beside the card
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.turn) {
      if (+b.dataset.turn) show(shown + +b.dataset.turn);
      else card.close();
    } else if (b.dataset.picture) {
      picture = +b.dataset.picture;
      fill();
      card.querySelector(`[data-picture="${picture}"]`)?.focus();
    } else if ('secret' in b.dataset) b.classList.add('open');
    else if ('globe' in b.dataset) close();
  });
  // a picture that is not there leaves no hole
  card.addEventListener(
    'error',
    (e) => {
      if (!e.target.matches?.('figure > img')) return;
      e.target.parentNode.remove();
      card.classList.remove('has-pictures');
    },
    true,
  );
  card.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(shown + 1);
    if (e.key === 'ArrowLeft') show(shown - 1);
    e.stopPropagation(); // Escape closes the card, not what is behind it
  });
  card.addEventListener('close', () => {
    page.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
    page.querySelector(`[data-comic="${PATH[shown].id}"]`)?.focus({ preventScroll: true });
  });

  page.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return close();
    const id = e.target.closest('[data-comic]')?.dataset.comic;
    if (id) show(PATH.findIndex((c) => c.id === id));
  });
  addEventListener('keydown', (e) => {
    if (page.hidden || card.open || e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    close();
  });
  let wait = 0;
  new ResizeObserver(() => {
    if (page.hidden) return;
    clearTimeout(wait);
    wait = setTimeout(() => {
      page.classList.add('settled'); // the roads don't grow again
      draw();
    }, 120);
  }).observe(stage);
  if (calm) page.classList.add('is-calm');
  $('sw-open-path').addEventListener('click', open);
  return { open, close };
}
