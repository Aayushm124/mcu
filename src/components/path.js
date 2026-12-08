import anime from 'animejs/lib/anime.es.js';
import { $, esc, calm } from '../lib/utils.js';
import { DATA, ancestors, why } from '../lib/data.js';
import { cardHTML } from './card.js';
import { openDetail } from './detail.js';

// The 3D watch path: titles laid out along a road in depth, joined by a glowing string.

let root = null; // destination title
let mode = 'essentials'; // 'essentials' = direct prerequisites, 'full' = the whole road
let list = []; // titles on the road, in order
let items = []; // .pc elements
let focus = 0; // index of the focused card
let rootIndex = 0;
let raf = 0;
const progress = { v: 1 }; // how much of the string is drawn (0–1)

// The "why it connects" notes give away plot, so they stay veiled until the viewer reveals them.
const SPOIL_KEY = 'mcu-reel-spoilers';
let spoilers = false;
try {
  spoilers = localStorage.getItem(SPOIL_KEY) === '1';
} catch {}

let stage, track, canvas, ctx;

const isOpen = () => document.body.classList.contains('pathing');

function chain() {
  const before = mode === 'full' ? ancestors(root) : root.before;
  return [...before, root, ...root.after];
}

function tagFor(k) {
  if (k < rootIndex) return `Watch #${k + 1}`;
  if (k === rootIndex) return 'Your destination';
  return k === rootIndex + 1 ? 'Up next' : 'Then';
}

function header() {
  const b = rootIndex;
  const a = list.length - rootIndex - 1;
  $('ptitle').innerHTML = `Road to <em>${esc(root.title)}</em>`;
  let sub;
  if (!b && !a) sub = 'This one stands on its own: nothing required before it, and nothing announced after it yet.';
  else {
    sub = b
      ? `Watch ${b === 1 ? 'this 1 title' : `these ${b} titles`} first`
      : 'A great starting point: nothing required before it';
    if (a) sub += `, then it leads to ${a === 1 ? '1 more' : `${a} more`}`;
    sub += '.';
  }
  $('psub').textContent = sub;
  // hide the Full road option when it would show the same thing
  const same = ancestors(root).length === root.before.length;
  $('pseg').hidden = same;
}

/** Position every card along the road, centred on the focused one. */
function place() {
  const vw = stage.clientWidth;
  const vh = stage.clientHeight;
  const pw = Math.round(Math.min(190, vw * 0.34, vh * 0.38));
  const step = Math.min(240, vw * 0.3);
  track.style.setProperty('--pw', `${pw}px`);

  items.forEach((el, k) => {
    const d = k - focus;
    const ad = Math.abs(d);
    const x = d === 0 ? 0 : d * step * 0.78 + Math.sign(d) * step * 0.32;
    const y = Math.sin(k * 1.1) * pw * 0.12;
    const z = -ad * 150;
    const ry = Math.max(-55, Math.min(55, -d * 20));
    el.style.transform = `translate3d(${x - pw / 2}px, ${y - pw * 0.75}px, ${z}px) rotateY(${ry}deg)`;
    el.style.opacity = ad > 6 ? 0 : 1;
    el.style.pointerEvents = ad > 6 ? 'none' : '';
    el.classList.toggle('focus', d === 0);
  });

  const x = list[focus];
  $('pfocus').textContent = x.title;
  $('pprev').disabled = focus === 0;
  $('pnext').disabled = focus === list.length - 1;
  $('proot').hidden = x === root;
  explain(x);
}

/** The connections worth explaining for the focused title, nearest to the destination first. */
function linksFor(x) {
  const k = list.indexOf(x);
  const rank = (y) => (y === root ? -1 : Math.abs(list.indexOf(y) - k));
  if (k < rootIndex) {
    // a prerequisite: what it feeds into on the way to the destination
    return x.after
      .filter((y) => list.includes(y) && list.indexOf(y) <= rootIndex)
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 2)
      .map((y) => ({ lead: 'Why it leads to', other: y, text: why(y, x) }));
  }
  // after the destination: what it picks up from
  return x.before
    .filter((y) => list.includes(y))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 2)
    .map((y) => ({ lead: 'What it picks up from', other: y, text: why(x, y) }));
}

function explain(x) {
  const box = $('plink');
  if (list.length < 2) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.style.animation = 'none';
  void box.offsetWidth; // restart the fade-in for each new title
  box.style.animation = '';
  if (x === root) {
    box.className = 'plink lead';
    box.innerHTML = `<p class="pl-hint">Step along the road to see how each title connects to <em>${esc(root.title)}</em>.</p>`;
    return;
  }
  const rows = linksFor(x).filter((l) => l.text);
  box.className = `plink ${spoilers ? 'open' : 'veiled'}`;
  box.innerHTML = `
    <div class="pl-rows">${rows
      .map(
        (l) => `<div class="pl-row">
          <span class="pl-lead">${l.lead} <b>${esc(l.other.title)}</b></span>
          <p class="pl-text">${esc(l.text)}</p>
        </div>`,
      )
      .join('')}</div>
    <button class="pl-toggle" type="button" data-spoil>${spoilers ? 'Hide spoilers' : 'Contains spoilers · Reveal'}</button>`;
}

function build(animate) {
  list = chain();
  rootIndex = list.indexOf(root);
  focus = rootIndex;
  track.innerHTML = list
    .map((x, k) => {
      const side = k < rootIndex ? 'before' : k > rootIndex ? 'after' : 'now';
      return `<div class="pc ${side}" data-k="${k}">
        <div class="pin"><span class="tag">${tagFor(k)}</span>${cardHTML(x, 'tabindex="-1"')}</div>
      </div>`;
    })
    .join('');
  items = [...track.children];
  header();
  place();

  if (animate && !calm) {
    progress.v = 0;
    anime.remove(progress);
    anime({
      targets: items.map((el) => el.firstElementChild),
      translateZ: [-1800, 0],
      rotateY: [-70, 0],
      opacity: [0, 1],
      delay: anime.stagger(90, { from: rootIndex }),
      duration: 1300,
      easing: 'easeOutExpo',
    });
    anime({ targets: progress, v: [0, 1], delay: 250, duration: 1200 + list.length * 70, easing: 'easeInOutQuad' });
  } else progress.v = 1;
}

function setFocus(k) {
  focus = Math.max(0, Math.min(list.length - 1, k));
  place();
}

// ---------- the string ----------

function tracePath(pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    );
  }
}

function frame(t) {
  raf = requestAnimationFrame(frame);
  const dpr = devicePixelRatio || 1;
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const sr = stage.getBoundingClientRect();
  const pts = items
    .filter((el) => el.style.opacity !== '0')
    .map((el) => {
      const r = el.querySelector('.card').getBoundingClientRect();
      return { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2, k: +el.dataset.k };
    });
  if (pts.length < 2) return;

  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);

  // gold on the way in, red on the way out
  const first = pts[0].x;
  const last = pts[pts.length - 1].x;
  const nowPt = pts.find((p) => p.k === rootIndex);
  const split = nowPt && last > first ? Math.min(1, Math.max(0, (nowPt.x - first) / (last - first))) : 0.5;
  const grad = ctx.createLinearGradient(first, 0, last, 0);
  grad.addColorStop(0, '#f2b84b');
  grad.addColorStop(split, '#ffe2a8');
  grad.addColorStop(Math.min(1, split + 0.001), '#ff6b7d');
  grad.addColorStop(1, '#e6253a');

  ctx.lineCap = 'round';
  ctx.setLineDash([progress.v * len, len + 1]);
  tracePath(pts);
  ctx.strokeStyle = grad;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 10;
  ctx.shadowColor = 'rgba(242,184,75,.8)';
  ctx.shadowBlur = 24;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // energy pulses travelling forward along the road
  if (progress.v >= 1 && !calm) {
    ctx.setLineDash([2, 26]);
    ctx.lineDashOffset = -t * 0.06;
    tracePath(pts);
    ctx.strokeStyle = 'rgba(255,246,228,.95)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.lineDashOffset = 0;
  }
}

// ---------- open / close ----------

export function openPath(i) {
  root = DATA[i];
  const dlg = $('dlg');
  if (dlg.open) dlg.close();
  document.body.classList.add('pathing');
  $('path').classList.add('on');
  build(true);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  $('pclose').focus();
}

export function closePath() {
  document.body.classList.remove('pathing');
  $('path').classList.remove('on');
  cancelAnimationFrame(raf);
}

export function initPath() {
  stage = $('pstage');
  track = $('ptrack');
  canvas = $('pcanvas');
  ctx = canvas.getContext('2d');

  $('pclose').addEventListener('click', closePath);
  $('pprev').addEventListener('click', () => setFocus(focus - 1));
  $('pnext').addEventListener('click', () => setFocus(focus + 1));
  $('pdetail').addEventListener('click', () => openDetail(list[focus].i));
  $('plink').addEventListener('click', (e) => {
    if (!e.target.closest('[data-spoil], .veiled .pl-rows')) return;
    spoilers = !spoilers;
    try {
      localStorage.setItem(SPOIL_KEY, spoilers ? '1' : '0');
    } catch {}
    explain(list[focus]);
  });
  $('proot').addEventListener('click', () => openPath(list[focus].i));

  const segs = $('pseg').querySelectorAll('button');
  segs.forEach((b) =>
    b.addEventListener('click', () => {
      mode = b.dataset.m;
      segs.forEach((s) => s.setAttribute('aria-pressed', s === b));
      build(true);
    }),
  );

  // click a card: focus it, or open details if it's already focused
  track.addEventListener('click', (e) => {
    const pc = e.target.closest('.pc');
    if (!pc || dragged) return;
    const k = +pc.dataset.k;
    if (k === focus) openDetail(list[k].i);
    else setFocus(k);
  });

  // tilt the road with the mouse
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    track.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
    track.style.setProperty('--rx', `${8 - ((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
  });

  // drag to travel
  let dragX = null;
  let dragged = false;
  stage.addEventListener('pointerdown', (e) => {
    dragX = e.clientX;
    dragged = false;
  });
  addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    const step = Math.min(160, stage.clientWidth * 0.2);
    const dx = e.clientX - dragX;
    if (Math.abs(dx) > step) {
      setFocus(focus - Math.sign(dx));
      dragX = e.clientX;
      dragged = true;
    }
  });
  addEventListener('pointerup', () => {
    dragX = null;
    setTimeout(() => (dragged = false), 0);
  });

  // scroll to travel
  let wheelLock = 0;
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 8 || performance.now() < wheelLock) return;
      wheelLock = performance.now() + 220;
      setFocus(focus + Math.sign(d));
    },
    { passive: false },
  );

  document.addEventListener('keydown', (e) => {
    if (!isOpen() || $('dlg').open) return;
    if (e.key === 'ArrowRight') setFocus(focus + 1);
    else if (e.key === 'ArrowLeft') setFocus(focus - 1);
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') openDetail(list[focus].i);
    else if (e.key === 'Escape') closePath();
    else return;
    e.preventDefault();
  });

  new ResizeObserver(() => isOpen() && place()).observe(stage);
}
