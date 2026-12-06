import anime from 'animejs/lib/anime.es.js';
import { $, esc, calm } from '../lib/utils.js';
import { DATA } from '../lib/data.js';
import { state } from '../lib/state.js';
import { pileIn } from './pile.js';

const WORDMARK = 'THE MCU REEL';
const TAGLINE = 'Every Marvel Studios film and series';

let shuffleTimer = null;
let timeline = null;

const randomTitle = () => DATA[Math.floor(Math.random() * DATA.length)];

/** Split the hero headline into words so they can animate one by one. */
function splitHeadline() {
  const h1 = document.querySelector('.hero h1');
  h1.innerHTML = h1.textContent
    .split(' ')
    .map((w) => `<span class="w">${esc(w)}</span>`)
    .join(' ');
}

/** Show the page: headline, header and pile animate in. */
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
    delay: anime.stagger(55),
    duration: 1100,
    easing: 'easeOutExpo',
  });
  anime({
    targets: ['.hero p', '#next', '.top'],
    translateY: [20, 0],
    opacity: [0, 1],
    delay: anime.stagger(120, { start: 350 }),
    duration: 900,
    easing: 'easeOutQuad',
  });
  pileIn();
}

export function endIntro() {
  clearInterval(shuffleTimer);
  if (timeline) timeline.pause();
  $('intro').style.display = 'none';
  reveal();
}

/**
 * The opening sequence: a tilted wall of poster tiles flips in, zooms while
 * tiles keep flipping to new titles, collapses into a light burst, and the
 * wordmark drops in before the intro fades into the page.
 */
export function playIntro() {
  const intro = $('intro');
  if (calm) return endIntro();

  state.revealed = false;
  document.body.classList.add('introing');
  intro.style.display = '';
  intro.style.opacity = 1;

  // tile wall, oversized so it covers the screen while tilted
  const cols = innerWidth < 600 ? 4 : 7;
  const tileW = (innerWidth * 1.3) / cols;
  const rows = Math.ceil((innerHeight * 1.35) / (tileW * 1.5 + 10)) + 1;
  const grid = $('igrid');
  grid.style.gridTemplateColumns = `repeat(${cols}, ${tileW - 10}px)`;
  grid.style.transform = 'rotate(-7deg)';
  grid.innerHTML = Array.from({ length: cols * rows }, () => {
    const x = randomTitle();
    return `<div class="itile" style="--h:${x.hue}">${esc(x.title)}</div>`;
  }).join('');
  const tiles = grid.children;

  $('iword').innerHTML =
    [...WORDMARK]
      .map((c, k) => (c === ' ' ? ' ' : `<span class="l${k >= 4 && k <= 6 ? ' r' : ''}">${c}</span>`))
      .join('') + `<small>${TAGLINE}</small>`;

  const shuffle = () => {
    for (let k = 0; k < 5; k++) {
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      const x = randomTitle();
      t.style.setProperty('--h', x.hue);
      t.textContent = x.title;
      anime({ targets: t, rotateY: [90, 0], duration: 260, easing: 'easeOutQuad' });
    }
  };
  const gridOrder = { grid: [cols, rows], from: 'center' };

  timeline = anime.timeline({ easing: 'easeOutExpo', complete: endIntro });
  timeline
    .add({
      targets: tiles,
      opacity: [0, 1],
      rotateY: [100, 0],
      scale: [0.5, 1],
      delay: anime.stagger(22, gridOrder),
      duration: 600,
    })
    .add(
      {
        targets: grid,
        scale: [1, 1.55],
        rotate: [-7, -3],
        duration: 1700,
        easing: 'easeInQuad',
        begin: () => (shuffleTimer = setInterval(shuffle, 60)),
      },
      '-=350',
    )
    .add(
      {
        targets: tiles,
        opacity: 0,
        scale: 0.2,
        rotateY: -90,
        delay: anime.stagger(12, gridOrder),
        duration: 500,
        easing: 'easeInBack',
        begin: () => clearInterval(shuffleTimer),
      },
      '-=450',
    )
    .add({ targets: '#iflash', opacity: [0, 1, 0], scale: [0.2, 1.4], duration: 900, easing: 'easeOutQuad' }, '-=350')
    .add(
      {
        targets: '#iword .l',
        opacity: [0, 1],
        translateY: [90, 0],
        rotateX: [-100, 0],
        scale: [1.6, 1],
        delay: anime.stagger(45),
        duration: 900,
        easing: 'easeOutElastic(1, .75)',
      },
      '-=750',
    )
    .add(
      { targets: '#iword small', opacity: [0, 1], translateY: [12, 0], duration: 500, easing: 'easeOutQuad' },
      '-=500',
    )
    .add({ targets: '#iword', scale: [1, 1.06], duration: 800, easing: 'linear' }, '-=200')
    .add({ targets: '#intro', opacity: [1, 0], duration: 650, easing: 'easeInOutQuad', begin: reveal });
}

export function initIntro() {
  splitHeadline();
  $('skip').addEventListener('click', endIntro);
  $('intro').addEventListener('click', (e) => {
    if (e.target.id !== 'skip') endIntro();
  });
  $('replay').addEventListener('click', () => {
    scrollTo({ top: 0, behavior: 'instant' });
    playIntro();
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
