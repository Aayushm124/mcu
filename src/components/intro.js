import { smallPoster } from '../lib/posters.js';
import anime from 'animejs/lib/anime.es.js';
import { $, esc, calm } from '../lib/utils.js';
import { DATA } from '../lib/data.js';
import { state } from '../lib/state.js';
import { pileIn } from './pile.js';

/*
  Opening sequence (first visit, ~5.5s):
    1. film-leader countdown 3-2-1 with projector flicker
    2. camera flies forward through floating posters, accelerating, speed streaks grow
    3. flash + screen shake
    4. the wordmark assembles from glowing particles, colour split, light sweep
    5. the wordmark flies into the header logo while the page reveals underneath
  It plays in full on every load (Skip, a click, Esc, Space or Enter jump past it).
*/

const ABORT = Symbol('abort');
const WORD = 'THE MCU REEL';

let run = 0; // increments on every play/skip; stale sequences stop themselves
let fontReady = Promise.resolve();

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const randomTitle = () => DATA[Math.floor(Math.random() * DATA.length)];
const guard = (id) => {
  if (id !== run) throw ABORT;
};
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const viewW = () => innerWidth || document.documentElement.clientWidth || 0;
const viewH = () => innerHeight || document.documentElement.clientHeight || 0;

/** Wait until the page has a real size (a preview panel may still be opening), up to 1.5s. */
async function waitForSize() {
  for (let t = 0; t < 1500 && (viewW() < 120 || viewH() < 120); t += 50) await wait(50);
}

// ---------- page reveal ----------

function splitHeadline() {
  const h1 = document.querySelector('.hero h1');
  h1.innerHTML = h1.textContent
    .split(' ')
    .map((w) => `<span class="w">${esc(w)}</span>`)
    .join(' ');
}

function reveal() {
  if (state.revealed) return;
  state.revealed = true;
  document.body.classList.remove('introing');
  if (calm) return;
  anime({
    targets: '.hero h1 .w',
    translateY: [60, 0],
    rotate: [6, 0],
    opacity: [0, 1],
    delay: anime.stagger(55, { start: 200 }),
    duration: 1100,
    easing: 'easeOutExpo',
  });
  anime({
    targets: ['.hero p', '#next', '.sbox', '.chips', '#th-tab'],
    translateY: [20, 0],
    opacity: [0, 1],
    delay: anime.stagger(110, { start: 450 }),
    duration: 900,
    easing: 'easeOutQuad',
  });
  pileIn();
}

function finish() {
  document.body.classList.remove('brand-wait');
  $('intro').style.display = 'none';
}

// ---------- 1. countdown ----------

async function countdown(id) {
  const leader = $('ileader');
  const num = $('inum');
  const sweep = $('isweep');
  leader.style.opacity = 1;
  for (const n of [3, 2, 1]) {
    guard(id);
    num.textContent = n;
    anime({ targets: num, scale: [1.3, 1], opacity: [0.3, 1], duration: 280, easing: 'easeOutQuad' });
    anime({
      targets: leader,
      opacity: [
        { value: 0.55, duration: 40 },
        { value: 1, duration: 50 },
        { value: 0.8, duration: 40 },
        { value: 1, duration: 60 },
      ],
      easing: 'linear',
    });
    const o = { a: 0 };
    await anime({
      targets: o,
      a: 360,
      duration: 290,
      easing: 'linear',
      update: () => sweep.style.setProperty('--a', `${o.a}deg`),
    }).finished;
  }
  guard(id);
  await anime({ targets: leader, opacity: 0, scale: [1, 2.4], duration: 260, easing: 'easeInQuad' }).finished;
}

// ---------- 2. fly-through ----------

async function flyThrough(id) {
  guard(id);
  const tunnel = $('itunnel');
  const warp = $('iwarp');
  const vw = viewW();
  const vh = viewH();
  const count = vw < 600 ? 26 : 42;
  const tw = Math.round(Math.min(220, vw * 0.36));
  const ring = Math.hypot(vw, vh) * 0.42;
  const gap = 260;
  const depth = count * gap;

  tunnel.style.setProperty('--tw', `${tw}px`);
  tunnel.innerHTML = Array.from({ length: count }, () => {
    const x = randomTitle();
    const art = smallPoster(x);
    return `<div class="itile" style="--h:${x.hue}">${esc(x.title)}${art ? `<img class="art" src="${art}" alt="" />` : ''}</div>`;
  }).join('');

  // scatter posters around the flight path (golden-angle spiral), receding into depth
  const tiles = [...tunnel.children].map((el, j) => {
    const a = j * 2.39996 + Math.random() * 0.4;
    const r = ring * (0.42 + Math.random() * 0.62);
    return {
      el,
      x: Math.cos(a) * r - tw / 2,
      y: Math.sin(a) * r * 0.82 - tw * 0.75,
      z: -400 - j * gap - Math.random() * 120,
      rz: (Math.random() - 0.5) * 24,
    };
  });

  const cam = { z: 0 };
  const end = depth + 500;
  const place = () => {
    for (const t of tiles) {
      const wz = t.z + cam.z;
      const fadeIn = clamp01((wz + 4200) / 1400);
      const fadeOut = clamp01((560 - wz) / 260);
      const o = wz > 560 ? 0 : fadeIn * fadeOut;
      t.el.style.opacity = o;
      if (o > 0) t.el.style.transform = `translate3d(${t.x}px, ${t.y}px, ${wz}px) rotate(${t.rz}deg)`;
    }
    const p = cam.z / end;
    warp.style.opacity = p * p * 0.85;
    warp.style.transform = `scale(${1 + p * 0.6})`;
  };

  await anime({ targets: cam, z: [0, end], duration: 1450, easing: 'easeInCubic', update: place }).finished;
}

// ---------- 3. flash ----------

async function flash(id) {
  guard(id);
  anime({ targets: '#iwhite', opacity: [0, 0.85, 0], duration: 520, easing: 'easeOutQuad' });
  anime({ targets: '#iflash', opacity: [0, 1, 0], scale: [0.2, 1.5], duration: 1000, easing: 'easeOutQuad' });
  anime({
    targets: '#istage',
    translateX: [{ value: -16 }, { value: 13 }, { value: -8 }, { value: 4 }, { value: 0 }],
    translateY: [{ value: 9 }, { value: -7 }, { value: 5 }, { value: -2 }, { value: 0 }],
    duration: 500,
    easing: 'easeOutQuad',
  });
  $('itunnel').innerHTML = '';
  anime({ targets: '#iwarp', opacity: 0, duration: 300, easing: 'linear' });
  await wait(90);
}

// ---------- 4. particle wordmark ----------

/** Sample the wordmark's pixels into target points. */
function sampleWord(fs, W, H) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${fs}px Anton, Impact, sans-serif`;
  g.textBaseline = 'middle';
  const tw = g.measureText(WORD).width;
  const x0 = (W - tw) / 2;
  const y0 = H / 2;
  g.fillText(WORD, x0, y0);
  const red0 = x0 + g.measureText('THE ').width;
  const red1 = x0 + g.measureText('THE MCU').width;
  const data = g.getImageData(0, 0, W, H).data;
  const step = Math.max(2, Math.round(fs / 24));
  const pts = [];
  for (let y = Math.max(0, Math.floor(y0 - fs)); y < Math.min(H, y0 + fs); y += step)
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x0 + tw); x += step)
      if (data[(y * W + x) * 4 + 3] > 140) pts.push({ x, y, red: x >= red0 && x <= red1 });
  return pts;
}

async function particles(id, duration) {
  guard(id);
  await fontReady;
  guard(id);
  const line = $('iline');
  const canvas = $('ipart');
  const W = viewW();
  const H = viewH();
  const fs = parseFloat(getComputedStyle(line).fontSize);
  const pts = W >= 120 && H >= 120 ? sampleWord(fs, W, H) : [];
  if (!pts.length) {
    // no room to draw particles: just bring the title in
    anime({ targets: line, opacity: [0, 1], duration: 400, easing: 'easeOutQuad' });
    anime({ targets: '#iword small', opacity: [0, 1], duration: 400, easing: 'easeOutQuad' });
    return;
  }
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.opacity = 1;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const reach = Math.max(W, H) * 0.65;
  const colours = { white: '#fff4de', gold: '#f2b84b', red: '#ff3d55', pink: '#ffd1d6' };
  const groups = { white: [], gold: [], red: [], pink: [] };
  for (const p of pts) {
    const a = Math.random() * Math.PI * 2;
    const d = (0.12 + Math.random()) * reach;
    const key = p.red ? (Math.random() < 0.3 ? 'pink' : 'red') : Math.random() < 0.35 ? 'gold' : 'white';
    groups[key].push({
      ...p,
      sx: Math.cos(a) * d,
      sy: Math.sin(a) * d,
      dl: Math.random() * 0.35,
      sz: 1 + Math.random() * 1.6,
    });
  }

  const prog = { v: 0 };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const [key, list] of Object.entries(groups)) {
      ctx.fillStyle = colours[key];
      for (const p of list) {
        const t = clamp01((prog.v - p.dl) / 0.65);
        const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        const k = 1 - e;
        const sw = k * 1.4; // swirl in as it lands
        const cos = Math.cos(sw);
        const sin = Math.sin(sw);
        const x = p.x + (p.sx * cos - p.sy * sin) * k;
        const y = p.y + (p.sx * sin + p.sy * cos) * k;
        ctx.fillRect(x, y, p.sz, p.sz);
      }
    }
  };
  await anime({ targets: prog, v: 1, duration, easing: 'linear', update: draw }).finished;
  guard(id);

  // hand over from particles to the real text, with a quick colour split
  anime({ targets: canvas, opacity: 0, duration: 380, easing: 'easeOutQuad' });
  anime({ targets: line, opacity: [0, 1], duration: 300, easing: 'easeOutQuad' });
  anime({
    targets: line,
    textShadow: [
      '-7px 0 0 rgba(255,0,60,.85), 7px 0 0 rgba(0,220,255,.85), 0 0 50px rgba(242,184,75,.55)',
      '0px 0 0 rgba(255,0,60,0), 0px 0 0 rgba(0,220,255,0), 0 0 50px rgba(242,184,75,.55)',
    ],
    duration: 600,
    easing: 'easeOutExpo',
  });
  anime({
    targets: '#iword small',
    opacity: [0, 1],
    translateY: [10, 0],
    delay: 200,
    duration: 450,
    easing: 'easeOutQuad',
  });
  anime({
    targets: '.ishine',
    backgroundPosition: ['-150% 0%', '250% 0%'],
    delay: 150,
    duration: 900,
    easing: 'easeInOutQuad',
  });
}

// ---------- 5. fly into the header logo ----------

async function flyToLogo(id) {
  guard(id);
  const line = $('iline');
  const brand = document.querySelector('.brand');
  const lr = line.getBoundingClientRect();
  const br = brand.getBoundingClientRect();
  const scale = lr.width ? br.width / lr.width : 1;
  const dx = br.left + br.width / 2 - (lr.left + lr.width / 2);
  const dy = br.top + br.height / 2 - (lr.top + lr.height / 2);

  reveal();
  anime({ targets: '#iword small', opacity: 0, duration: 250, easing: 'linear' });
  anime({ targets: '#ibg', opacity: [1, 0], duration: 750, easing: 'easeInOutQuad' });
  await anime({
    targets: line,
    translateX: dx,
    translateY: dy,
    scale,
    textShadow: '0px 0 0 rgba(255,0,60,0), 0px 0 0 rgba(0,220,255,0), 0 0 0px rgba(242,184,75,0)',
    duration: 800,
    easing: 'easeInOutCubic',
  }).finished;
  guard(id);
  finish();
}

// ---------- control ----------

function resetStage() {
  const targets = [
    '#ileader',
    '#inum',
    '#iwarp',
    '#iflash',
    '#iwhite',
    '#ipart',
    '#iline',
    '#iword small',
    '#ibg',
    '#istage',
    '.ishine',
  ];
  anime.remove(targets);
  $('itunnel').innerHTML = '';
  anime.set('#ileader', { opacity: 0, scale: 1 });
  anime.set(['#iwarp', '#iflash', '#iwhite', '#iword small'], { opacity: 0 });
  anime.set('#ibg', { opacity: 1 });
  anime.set('#istage', { translateX: 0, translateY: 0 });
  anime.set('#iline', { opacity: 0, translateX: 0, translateY: 0, scale: 1 });
  $('iline').style.textShadow = '';
  const c = $('ipart');
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
}

/** Play the intro: the full version by default, the short one (steps 3-5) with { full: false }. */
export async function playIntro({ full } = {}) {
  const intro = $('intro');
  if (calm) return endIntro();

  // the full intro plays on every load; pass { full: false } for the short version
  const long = full ?? true;

  const id = ++run;
  state.revealed = false;
  document.body.classList.add('introing', 'brand-wait');
  intro.style.display = '';
  resetStage();

  // never leave the visitor stuck behind the intro
  const watchdog = setTimeout(() => id === run && endIntro(), long ? 10000 : 5000);

  try {
    await Promise.all([fontReady, waitForSize()]);
    guard(id);
    if (long) {
      await countdown(id);
      await flyThrough(id);
      await flash(id);
      await particles(id, 1000);
      await wait(550);
    } else {
      await wait(120);
      await flash(id);
      await particles(id, 800);
      await wait(450);
    }
    await flyToLogo(id);
  } catch (e) {
    if (e !== ABORT) {
      console.warn('Intro failed, showing the page instead:', e);
      if (id === run) endIntro();
    }
  } finally {
    clearTimeout(watchdog);
  }
}

export function endIntro() {
  run++;
  resetStage();
  finish();
  reveal();
}

export function initIntro() {
  splitHeadline();
  if (document.fonts)
    fontReady = Promise.race([
      Promise.all([document.fonts.load('100px Anton'), document.fonts.load('500 16px Barlow')]),
      wait(1500),
    ]).catch(() => {});

  $('skip').addEventListener('click', endIntro);
  $('intro').addEventListener('click', (e) => {
    if (e.target.id !== 'skip') endIntro();
  });
  $('replay').addEventListener('click', () => {
    scrollTo({ top: 0, behavior: 'instant' });
    playIntro({ full: true });
  });
  // Esc, Space or Enter skip the intro
  document.addEventListener(
    'keydown',
    (e) => {
      if (document.body.classList.contains('introing') && ['Escape', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        endIntro();
      }
    },
    true,
  );
}
