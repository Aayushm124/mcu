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

renderPile();
renderArchive();
renderNextUp();
playIntro();
