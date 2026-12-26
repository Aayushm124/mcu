import { $, esc } from '../lib/utils.js';
import { LANDS, NAMES } from '../data/lands.js';
import { initLandDetails } from './landDetails.js';
import { initLandMap } from './landMap.js';

/* Choosing a land on the globe: a name while pointing at it, a panel once it is picked. */
export function initLands(globe) {
  const stage = $('sw');
  const tip = $('sw-tip');
  const panel = $('sw-land');
  let picked = 0;
  const details = initLandDetails(globe, { go: pick });
  const map = initLandMap(globe, { go: pick });
  const step = (d) => ((picked - 1 + d + 41) % 41) + 1;

  const top = (n) => `
      <div class="land-top"><span>Land ${n} of 41</span>
        <span class="land-keys"><button data-go="-1" aria-label="Previous land">←</button><button data-go="1" aria-label="Next land">→</button><button data-go="0" aria-label="Back to the globe"><svg viewBox="0 0 24 24" width="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button></span></div>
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
    setTimeout(() => (fill(n), panel.classList.add('shown')), from ? 260 : 420);
  }
  panel.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) {
      const d = +go.dataset.go;
      return pick(d ? step(d) : 0);
    }
    if (e.target.closest('[data-more]')) details.open(picked);
    e.target.closest('[data-secret]')?.classList.add('open');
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
  return { pick, closeMap: map.close };
}
