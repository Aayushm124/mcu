import './styles/main.css';

import { state } from './lib/state.js';
import { countPage } from './lib/visits.js';
import { initPosters } from './lib/posters.js';
import { initAmbient } from './components/ambient.js';
import { initPile, renderPile } from './components/pile.js';
import { initSearch, runSearch } from './components/search.js';
import { initDetail, openDetail } from './components/detail.js';
import { initArchive, renderArchive } from './components/archive.js';
import { renderNextUp } from './components/nextUp.js';
import { initIntro, playIntro } from './components/intro.js';
import { initPath } from './components/path.js';
import { closeSecretWars, initSecretWars } from './components/secretWars.js';

// Any card (pile or archive) or the "Next up" box opens the detail panel.
document.addEventListener('click', (e) => {
  const target = e.target.closest('.card[data-i], #next');
  if (target && !target.closest('dialog, .path')) openDetail(+target.dataset.i);
});

// All / Movies / Series filter
const chips = document.querySelectorAll('.chips .chip');
const markFilter = (on = true) =>
  chips.forEach((c) => c.setAttribute('aria-pressed', on && c.dataset.t === state.type));
chips.forEach((chip) =>
  chip.addEventListener('click', () => {
    state.type = chip.dataset.t;
    closeSecretWars();
    markFilter();
    renderPile();
    renderArchive();
    runSearch();
  }),
);

initPosters();
initAmbient();
initPile();
initSearch({ onOpen: openDetail });
initDetail();
initArchive();
initIntro();
initPath();
// the pile lays itself out again when it comes back on screen, so only the filter needs marking
initSecretWars({
  change: (open) => {
    markFilter(!open);
    if (open) countPage('/secret-wars');
  },
});
if (document.getElementById('sw').hidden) countPage('/');
// searching always happens in the reel
document.getElementById('q').addEventListener('input', closeSecretWars, { capture: true });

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
