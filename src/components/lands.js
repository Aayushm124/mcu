import { $, esc } from '../lib/utils.js';
import { LANDS, NAMES } from '../data/lands.js';
import { initLandDetails } from './landDetails.js';
import { initAskStone } from './askStone.js';
import { initLandMap } from './landMap.js';
import { initRoad } from './road.js';
import { stoneKeys, LEFT, RIGHT, CROSS } from './stoneKeys.js';

/* Choosing a land on the globe: a name while pointing at it, a panel once it is picked. */
export function initLands(globe) {
  const stage = $('sw');
  const tip = $('sw-tip');
  const panel = $('sw-land');
  let picked = 0;
  const details = initLandDetails(globe, { go: pick });
  const map = initLandMap(globe, { go: pick });
  const path = initRoad(stage, globe);
  const opened = initAskStone(stage);
  const step = (d, n = picked) => ((n - 1 + d + 41) % 41) + 1;

  // the slab of stone under the globe: one with names in it, and a small one where there is no room for them
  const go = (d) => ({ go: d });
  const back = { label: 'Back to the globe', html: CROSS, data: go(0) };
  const bars = [
    stoneKeys(
      54,
      [
        { w: 196, label: 'Previous land', html: `${LEFT}<b></b>`, data: go(-1) },
        { w: 92, html: '<i></i>' },
        { w: 196, label: 'Next land', html: `<b></b>${RIGHT}`, data: go(1) },
        { w: 60, ...back },
      ],
      'land-keys is-wide',
    ),
    stoneKeys(
      48,
      [
        { w: 60, label: 'Previous land', html: LEFT, data: go(-1) },
        { w: 60, label: 'Next land', html: RIGHT, data: go(1) },
        { w: 54, ...back },
      ],
      'land-keys is-small',
    ),
  ];
  stage.append(...bars);
  function sign(n) {
    for (const bar of bars) {
      for (const [d, way] of [
        [-1, 'Previous'],
        [1, 'Next'],
      ]) {
        const key = bar.querySelector(`[data-go="${d}"]`);
        const name = NAMES[step(d, n)];
        key.setAttribute('aria-label', `${way} land: ${name}`);
        if (key.querySelector('b')) key.querySelector('b').textContent = name;
      }
      const count = bar.querySelector('i');
      if (count) count.textContent = `${n} of 41`;
    }
  }

  const top = (n) => `
      <p class="land-top">Land ${n} of 41</p>
      <h2>${esc(NAMES[n])}</h2>`;
  const story = (l) => `
      <p class="land-line">${esc(l.line)}</p>
      <dl><dt>Ruled by</dt><dd>${esc(l.ruler)}</dd><dt>Who lives here</dt><dd>${l.lives.map(esc).join(', ')}</dd></dl>
      <p class="land-story">${esc(l.story)}</p>
      ${l.secret ? `<button class="land-secret" data-secret><span>Show the spoiler</span><em>${esc(l.secret)}</em></button>` : ''}
      <button class="land-more" data-more>More details</button>`;
  const fill = (n) => {
    panel.innerHTML =
      top(n) + (LANDS[n] ? story(LANDS[n]) : '<p class="land-line">The story of this land is still being written.</p>');
    panel.scrollTop = 0;
  };
  function pick(n) {
    if (!n) details.close();
    if (n === picked) return;
    const from = picked;
    picked = n;
    tip.hidden = true;
    globe.point(0);
    globe.focus(n);
    panel.classList.remove('shown');
    stage.classList.toggle('picked', !!n);
    if (!n) return;
    sign(n);
    opened(n);
    setTimeout(() => (fill(n), panel.classList.add('shown')), from ? 260 : 420);
  }
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-more]')) details.open(picked);
    e.target.closest('[data-secret]')?.classList.add('open');
  });
  for (const bar of bars)
    bar.addEventListener('click', (e) => {
      const key = e.target.closest('[data-go]');
      if (key) pick(+key.dataset.go ? step(+key.dataset.go) : 0);
    });
  const canvas = $('sw-canvas');
  let down = null;
  canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
  let mouse = null;
  // looked up again a few times a second, because the globe turns under a still pointer
  function look() {
    if (!mouse) return;
    const r = canvas.getBoundingClientRect();
    const [x, y] = [mouse[0] - r.left, mouse[1] - r.top];
    const n = globe.at(x, y);
    globe.point(n === picked ? 0 : n);
    canvas.style.cursor = n ? 'pointer' : '';
    tip.hidden = !n || n === picked;
    if (n) {
      tip.innerHTML = `<b>${esc(NAMES[n])}</b>${LANDS[n] ? `<span>${esc(LANDS[n].ruler)}</span>` : ''}`;
      tip.style.transform = `translate(${x + 18}px, ${y + 14}px)`;
    }
  }
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons || e.pointerType === 'touch') return ((mouse = null), (tip.hidden = true));
    mouse = [e.clientX, e.clientY];
    look();
  });
  canvas.addEventListener('pointerleave', () => ((mouse = null), (tip.hidden = true), globe.point(0)));
  setInterval(() => mouse && !stage.hidden && look(), 160);
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = canvas.getBoundingClientRect();
    const n = globe.at(e.clientX - r.left, e.clientY - r.top);
    if (n) pick(n);
  });
  addEventListener('keydown', (e) => {
    if (stage.hidden || !picked || details.isOpen()) return;
    if (e.key === 'Escape') pick(0);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') pick(step(e.key === 'ArrowLeft' ? -1 : 1));
  });
  return { pick, closePages: () => (map.close(), path.close()) };
}
