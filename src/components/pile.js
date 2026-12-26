import anime from 'animejs/lib/anime.es.js';
import { $, rnd, calm } from '../lib/utils.js';
import { pool } from '../lib/data.js';
import { state } from '../lib/state.js';
import { cardHTML } from './card.js';
import { wake } from '../lib/posters.js';

const PILE_SIZE = 12;
let cloud;

/** Set a pile node's position, width, depth, tilt and stacking order. */
function setPos(el, x, y, w, z, r, zi) {
  const s = el.style;
  s.setProperty('--x', `${x}px`);
  s.setProperty('--y', `${y}px`);
  s.setProperty('--w', `${w}px`);
  s.setProperty('--z', z);
  s.setProperty('--r', `${r}deg`);
  s.setProperty('--zi', zi);
}

export function initPile() {
  cloud = $('cloud');
  // mouse parallax: front cards move more than back cards
  cloud.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = cloud.getBoundingClientRect();
    cloud.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5) * 2);
    cloud.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5) * 2);
  });
  cloud.addEventListener('pointerleave', () => {
    cloud.style.setProperty('--mx', 0);
    cloud.style.setProperty('--my', 0);
  });
  new ResizeObserver(() => layout()).observe(cloud);
}

/**
 * Build the pile: a random 12 are visible ("featured"); every other title is
 * rendered hidden so search can pull it forward too.
 */
export function renderPile() {
  const all = pool(state.type);
  const featured = [...all].sort((a, b) => rnd(a.i, 11) - rnd(b.i, 11)).slice(0, PILE_SIZE);
  featured.sort((a, b) => rnd(a.i, 9) - rnd(b.i, 9));
  const list = featured.concat(all.filter((x) => !featured.includes(x)));

  cloud.innerHTML = list
    .map((x, k) => {
      const bob = `--bd:${(5 + rnd(x.i, 3) * 4).toFixed(2)}s;--bdl:-${(rnd(x.i, 4) * 6).toFixed(2)}s`;
      return `<div class="fl${k < featured.length ? '' : ' extra'}" data-f="${x.i}">
        <div class="in"><div class="bob" style="${bob}">${cardHTML(x, '', k >= featured.length)}</div></div>
      </div>`;
    })
    .join('');

  state.nodes = list.map((x, k) => ({
    x,
    feat: k < featured.length,
    el: cloud.querySelector(`[data-f="${x.i}"]`),
  }));
  $('count').textContent = all.length;
  layout();
  if (state.revealed) pileIn();
}

/** Scatter the featured cards over a loose grid; back cards are smaller and darker. */
export function layout() {
  const W = cloud.clientWidth;
  const F = state.nodes.filter((o) => o.feat);
  const n = F.length;
  if (!W || !n) return;

  const cols = W < 600 ? 3 : W < 1000 ? 4 : 6;
  const cw = W / cols;
  const ch = cw * 1.15;
  const rows = Math.ceil(n / cols);
  const H = Math.max(W < 600 ? 520 : 460, rows * ch + cw * 0.75);
  cloud.style.height = `${H}px`;

  // spread depth evenly across the cards, in random order
  const order = F.map((o, k) => k).sort((a, b) => rnd(F[a].x.i, 1) - rnd(F[b].x.i, 1));

  F.forEach((o, k) => {
    const i = o.x.i;
    const z = n > 1 ? order.indexOf(k) / (n - 1) : 1;
    const w = Math.round(cw * (0.5 + z * 0.62));
    let x = (k % cols) * cw + (cw - w) / 2 + (rnd(i, 5) - 0.5) * cw * 0.5;
    let y = Math.floor(k / cols) * ch + (rnd(i, 6) - 0.5) * ch * 0.35 + (1 - z) * cw * 0.25 + 14;
    x = Math.min(Math.max(x, -w * 0.05), W - w * 0.95);
    y = Math.max(y, 0);
    o.base = { x, y, w, z, r: ((rnd(i, 7) - 0.5) * 16).toFixed(1), zi: 1 + Math.round(z * 60) };
    setPos(o.el, x, y, w, z, o.base.r, o.base.zi);
  });

  // hidden titles wait in the middle until a search needs them
  const sw = Math.min(140, W * 0.24);
  state.nodes
    .filter((o) => !o.feat)
    .forEach((o) => {
      o.base = { x: W / 2 - sw / 2, y: H / 2 - sw * 0.75, w: sw, z: 1, r: 0, zi: 100 };
      setPos(o.el, o.base.x, o.base.y, sw, 1, 0, 100);
    });

  if (state.hits.length) placeHits();
}

/** Send every card back to its resting place. */
export function resetPile() {
  state.nodes.forEach((o) => {
    o.el.classList.remove('hit', 'hero');
    delete o.el.dataset.pop;
    const b = o.base;
    if (b) setPos(o.el, b.x, b.y, b.w, b.z, b.r, b.zi);
  });
}

/** Move search matches to the centre of the screen: best match large, the rest fanned left and right. */
export function placeHits() {
  const top = document.querySelector('.top').offsetHeight;
  let rc = cloud.getBoundingClientRect();
  if (!(rc.top <= top + 4 && rc.bottom >= innerHeight)) {
    scrollTo({ top: scrollY + rc.top - top, behavior: 'instant' });
    rc = cloud.getBoundingClientRect();
  }

  const W = cloud.clientWidth;
  const H = cloud.clientHeight;
  const vh = innerHeight - top;
  const hw = Math.round(Math.min(260, W * 0.42, vh * 0.42));
  const sw = Math.round(Math.min(150, W * 0.26, vh * 0.24));
  const cy = Math.min(Math.max(top + vh / 2 - rc.top, hw * 0.8), H - hw * 0.8);
  const cx = W / 2;
  cloud.style.setProperty('--cy', `${cy}px`);
  const m = state.hits.length - 1;

  state.hits.forEach((x, k) => {
    const o = state.nodes.find((n) => n.x === x);
    if (!o) return;
    if (!o.el.classList.contains('hit')) {
      // a search during the entrance: this card stops flying in and stands straight at once
      const inner = o.el.firstElementChild;
      anime.remove(inner);
      inner.style.transform = '';
      inner.style.opacity = '';
    }
    o.el.classList.add('hit');
    wake(o.el);
    o.el.classList.toggle('hero', k === 0);

    if (k === 0) {
      setPos(o.el, cx - hw / 2, cy - hw * 0.75, hw, 1, 0, 140);
      if (!calm && o.el.dataset.pop !== String(x.i)) {
        o.el.dataset.pop = x.i;
        anime({ targets: o.el.firstElementChild, scale: [0.8, 1], duration: 900, easing: 'easeOutElastic(1, .6)' });
      }
      return;
    }

    const side = k % 2 ? -1 : 1;
    const j = Math.floor((k - 1) / 2);
    const perSide = side < 0 ? Math.ceil(m / 2) : Math.floor(m / 2);
    const gap = Math.min(sw * 1.25, (vh - sw * 1.5) / Math.max(1, perSide - 1));
    let px = cx + side * (hw / 2 + sw * 0.15 + (j % 2) * sw * 0.6) - (side < 0 ? sw : 0);
    const py = cy + (j - (perSide - 1) / 2) * gap - sw * 0.75;
    px = Math.min(Math.max(px, -sw * 0.12), W - sw * 0.88);
    setPos(o.el, px, py, sw, 1, (side * 4 + (j % 2 ? -3 : 3)).toFixed(1), 120 - k);
  });
}

/** Cards spring out from the centre into their places. */
export function pileIn() {
  if (calm) return;
  const W = cloud.clientWidth;
  const H = cloud.clientHeight;
  if (!W) return; // hidden: the visitor arrived straight at Secret Wars
  const F = state.nodes.filter((o) => o.feat);
  const targets = F.map((o) => o.el.firstElementChild);
  anime.remove(targets);
  anime({
    targets,
    translateX: (el, i) => [W / 2 - F[i].base.x - F[i].base.w / 2, 0],
    translateY: (el, i) => [H * 0.35 - F[i].base.y, 0],
    scale: [0.15, 1],
    rotate: (el, i) => [(i % 2 ? 1 : -1) * (30 + i * 6), 0],
    opacity: [0, 1],
    delay: anime.stagger(70, { start: 150 }),
    duration: 1500,
    easing: 'easeOutElastic(1, .7)',
  });
}
