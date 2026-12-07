import './styles/main.css';

import { state } from './lib/state.js';
import { initAmbient } from './components/ambient.js';
import { initPile, renderPile } from './components/pile.js';
import { initSearch, runSearch } from './components/search.js';
import { initDetail, openDetail } from './components/detail.js';
import { initArchive, renderArchive } from './components/archive.js';
import { renderNextUp } from './components/nextUp.js';
import { initIntro, playIntro } from './components/intro.js';
import { initPath } from './components/path.js';

// Any card (pile or archive) or the "Next up" box opens the detail panel.
document.addEventListener('click', (e) => {
  const target = e.target.closest('.card[data-i], #next');
  if (target && !target.closest('dialog, .path')) openDetail(+target.dataset.i);
});

// All / Movies / Series filter
const chips = document.querySelectorAll('.chips .chip');
chips.forEach((chip) =>
  chip.addEventListener('click', () => {
    state.type = chip.dataset.t;
    chips.forEach((c) => c.setAttribute('aria-pressed', c === chip));
    renderPile();
    renderArchive();
    runSearch();
  }),
);

initAmbient();
initPile();
initSearch({ onOpen: openDetail });
initDetail();
initArchive();
initIntro();
initPath();

// The 3D timeline tree (three.js) loads only when its section gets close to the screen.
const timelineSection = document.getElementById('timeline');
const lazyTimeline = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    lazyTimeline.disconnect();
    import('./components/timeline.js')
      .then((m) => m.initTimeline())
      .catch((err) => {
        console.error('Timeline failed to load:', err);
        const status = document.getElementById('tl-status');
        if (status) status.textContent = 'The timeline could not load. You can still search any title above.';
      });
  },
  { rootMargin: '800px 0px' },
);
lazyTimeline.observe(timelineSection);

renderPile();
renderArchive();
renderNextUp();
playIntro();
