import anime from 'animejs/lib/anime.es.js';
import { $, calm } from '../lib/utils.js';
import { pool } from '../lib/data.js';
import { state } from '../lib/state.js';
import { cardHTML } from './card.js';

const sorters = {
  phase: (a, b) => a.phase - b.phase || a.date - b.date,
  new: (a, b) => b.date - a.date,
  az: (a, b) => a.title.localeCompare(b.title),
};

export function renderArchive() {
  const mode = $('sort').value;
  const list = [...pool(state.type)].sort(sorters[mode]);
  let html = '';
  let lastPhase = 0;
  for (const x of list) {
    if (mode === 'phase' && x.phase !== lastPhase) {
      lastPhase = x.phase;
      html += `<div class="phase-h">Phase ${x.phase}</div>`;
    }
    html += cardHTML(x);
  }
  $('grid').innerHTML = html;
}

export function initArchive() {
  $('sort').addEventListener('change', renderArchive);

  // cards slide in the first time the archive scrolls into view
  if (calm) return;
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      anime({
        targets: '#grid .card',
        opacity: [0, 1],
        translateY: [40, 0],
        delay: anime.stagger(18),
        duration: 700,
        easing: 'easeOutCubic',
      });
      io.disconnect();
    },
    { threshold: 0.05 },
  );
  io.observe($('grid'));
}
