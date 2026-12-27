import { STONE } from '../lib/theories.js';
import { calm } from '../lib/utils.js';

/*
  The upvote: a small stone that cracks open when it is pressed, and green light comes out.
  The stone itself changes with the votes: whole, then cracked with green light, then gold.
*/
const NS = 'http://www.w3.org/2000/svg';
// prettier-ignore
const RIM = [[9, 7], [53, 1], [92, 9], [99, 50], [89, 85], [47, 90], [8, 83], [1, 41]];
const HEART = [51, 47]; // where the cracks meet
const SHARDS = [
  [0, 1],
  [1, 2, 3],
  [3, 4],
  [4, 5, 6],
  [6, 7, 0],
];
// lit side, dark side
const FACES = [
  ['#4b565e', '#262d33'],
  ['#3f474d', '#1d2226'],
  ['#2f373d', '#171b1f'],
  ['#343b41', '#1a1e22'],
  ['#454e55', '#22282d'],
];
const ARROW = '51,20 78,50 62,50 62,70 40,70 40,50 24,50';
const CHIPS = ['#4b565e', '#343b41', '#5d6a73'];

const draw = (tag, attributes, parent) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attributes) el.setAttribute(k, attributes[k]);
  parent?.append(el);
  return el;
};
const points = (list) => list.map((p) => p.join()).join(' ');

/** The colours of the five faces, once for all stones on the page. */
function addFaces() {
  if (document.getElementById('stone-face-0')) return;
  const svg = draw('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }, document.body);
  FACES.forEach(([bright, dark], i) => {
    const g = draw('linearGradient', { id: `stone-face-${i}`, x1: 0, y1: 0, x2: 0.5, y2: 1 }, svg);
    draw('stop', { offset: 0, 'stop-color': bright }, g);
    draw('stop', { offset: 1, 'stop-color': dark }, g);
  });
}

const levelOf = (votes) => (votes >= STONE[1] ? 'gold' : votes >= STONE[0] ? 'green' : 'plain');

/**
 * votes, voted: how it starts. closed: a reason why nobody can press it (or this person can't).
 * press(on) runs before anything moves: false stops it, and a promise that fails puts the vote back.
 * Returns the button.
 */
export function voteStone({ votes, voted = false, closed = '', big = false, press }) {
  addFaces();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `vote${big ? ' is-big' : ''}`;
  button.disabled = !!closed;
  if (closed) button.title = closed;

  const svg = draw('svg', { viewBox: '-14 -14 128 118', 'aria-hidden': 'true' });
  const light = draw('polygon', { class: 'vote-light', points: points(RIM) }, svg);
  const shards = SHARDS.map((corners, i) => {
    const shape = [...corners.map((k) => RIM[k]), HEART];
    const [x, y] = [0, 1].map((a) => shape.reduce((sum, p) => sum + p[a], 0) / shape.length - HEART[a]);
    const el = draw('polygon', { class: 'vote-shard', points: points(shape), fill: `url(#stone-face-${i})` }, svg);
    el.style.setProperty('--x', x / Math.hypot(x, y));
    el.style.setProperty('--y', y / Math.hypot(x, y));
    return el;
  });
  draw('polyline', { class: 'vote-edge', points: points([RIM[7], RIM[0], RIM[1], RIM[2]]) }, svg);
  draw('polygon', { class: 'vote-arrow', points: ARROW }, svg);
  const count = document.createElement('span');
  count.className = 'vote-count';
  button.append(svg, count);

  function show(way = 0) {
    button.dataset.level = levelOf(votes);
    button.classList.toggle('on', voted);
    if (!closed) button.setAttribute('aria-pressed', voted);
    button.setAttribute('aria-label', closed ? `${votes} upvotes` : `Upvote, ${votes} so far`);
    const number = document.createElement('i');
    number.textContent = votes;
    count.replaceChildren(number);
    if (way && !calm)
      number.animate(
        [
          { transform: `translateY(${way * 100}%)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 260,
          easing: 'cubic-bezier(.2, 1.5, .4, 1)',
        },
      );
  }

  /** The pieces jump apart and come back, and small chips fly off. power: 1, or more when the stone changes. */
  function burst(power) {
    if (calm) return;
    const far = (big ? 15 : 12) * power;
    const at = (k) => `translate(calc(var(--x) * ${k}px), calc(var(--y) * ${k}px))`;
    shards.forEach((el, i) =>
      el.animate(
        [
          { transform: at(0) },
          { transform: `${at(-2)} scale(.94)`, offset: 0.12 },
          {
            transform: `${at(far)} rotate(${i % 2 ? 9 : -9}deg)`,
            offset: 0.38,
            easing: 'cubic-bezier(.5, 0, .3, 1)',
          },
          { transform: at(1.5), offset: 0.8 },
          { transform: at(3) },
        ],
        { duration: 620, easing: 'cubic-bezier(.2, .8, .3, 1)' },
      ),
    );
    light.animate(
      [{ filter: 'brightness(1)' }, { filter: 'brightness(2.6)', offset: 0.35 }, { filter: 'brightness(1)' }],
      { duration: 800 },
    );
    const box = svg.getBoundingClientRect();
    const glow = getComputedStyle(button).getPropertyValue('--glow');
    for (let i = 0; i < (big ? 18 : 11) * power; i++) {
      const chip = document.createElement('span');
      const lit = i % 3 === 0;
      const size = (big ? 5 : 3.5) + Math.random() * (big ? 6 : 3);
      chip.className = 'vote-chip';
      Object.assign(chip.style, {
        left: `${box.left + box.width / 2}px`,
        top: `${box.top + box.height / 2}px`,
        width: `${size}px`,
        height: `${size}px`,
        background: lit ? glow : CHIPS[i % 3],
      });
      document.body.append(chip);
      const way = Math.random() * Math.PI * 2;
      const reach = (big ? 46 : 26) * (0.6 + Math.random() * 0.8);
      const [x, y] = [Math.cos(way) * reach, Math.sin(way) * reach - 12];
      chip.animate(
        [
          { transform: 'translate(-50%, -50%)', opacity: 1 },
          {
            transform: `translate(${x}px, ${y}px) rotate(${way * 90}deg)`,
            opacity: 1,
            offset: 0.45,
            easing: 'ease-in',
          },
          { transform: `translate(${x * 1.25}px, ${y + 46}px) rotate(${way * 190}deg)`, opacity: 0 },
        ],
        { duration: 620 + Math.random() * 300, delay: 60, easing: 'cubic-bezier(.1, .7, .4, 1)', fill: 'both' },
      ).onfinish = () => chip.remove();
    }
  }

  function turn(on) {
    const before = levelOf(votes);
    voted = on;
    votes += on ? 1 : -1;
    show(on ? 1 : -1);
    if (on) burst(before === levelOf(votes) ? 1 : 1.7);
  }

  button.addEventListener('click', () => {
    const on = !voted;
    const saved = press?.(on);
    if (saved === false) return;
    turn(on);
    saved?.catch?.(() => voted === on && turn(!on));
  });
  show();
  return button;
}
