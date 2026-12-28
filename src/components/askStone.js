import { DATA } from '../lib/data.js';
import { countPage } from '../lib/visits.js';
import { POSTING_OPEN, TAB_OPEN } from '../lib/theories.js';
import { openTheories } from './theoriesTab.js';
import { stoneKeys, CROSS } from './stoneKeys.js';

/*
  A stone with a question about the movie, which drops in above a land. It leads to the form on the Theories page.
  It comes once in a visit, on the third land somebody opens, and leaves by itself three lands later.
*/

const COMES = 3;
const STAYS = 3; // lands, with the one it came on
const ASKED = 'sw-asked';
const ABOUT = DATA.find((x) => x.id === 'Avengers: Secret Wars');

const BEAT_DOOM = 'Who can beat Doom?';
const SPIDERS = 'How many Spider-Men?';
const MUTANTS = 'Will the X-Men join in?';
const HULK = 'Will we get an evil Hulk?';
// by the number of the land: a question that fits who lives there. All other lands ask about Doom
const QUESTIONS = {
  1: HULK,
  2: HULK,
  3: MUTANTS,
  4: 'Will Moon Knight show up?',
  5: 'Will Tony Stark return?',
  7: SPIDERS,
  8: SPIDERS,
  16: SPIDERS,
  29: MUTANTS,
  30: MUTANTS,
  31: 'Will Wolverine be there?',
  32: MUTANTS,
  33: MUTANTS,
  38: 'Will zombies show up?',
};

const askedBefore = () => {
  try {
    return !!sessionStorage.getItem(ASKED);
  } catch {
    return false;
  }
};

/** Call the answer with every land that is opened. */
export function initAskStone(stage) {
  if (!TAB_OPEN || !POSTING_OPEN || !ABOUT || askedBefore()) return () => {};
  const seen = new Set();
  let box = null;
  let question = BEAT_DOOM;
  let over = false;
  let timer = 0;
  let last = Infinity; // how many lands they have seen when it leaves

  const leave = () => {
    over = true;
    if (!box) return;
    const old = box;
    box = null;
    old.classList.remove('here');
    old.inert = true;
    setTimeout(() => old.remove(), 500);
  };
  const come = () => {
    if (over || box || stage.hidden || !stage.classList.contains('picked')) return;
    last = seen.size + STAYS;
    box = document.createElement('section');
    box.className = 'ask';
    box.setAttribute('aria-label', 'What do you think?');
    const words = '<small>In the Secret Wars movie:</small><b></b>';
    const close = { label: 'Close the question', html: CROSS, data: { ask: 'no' } };
    const write = (html) => ({ label: 'Write my theory', html, data: { ask: 'yes' } });
    const slab = (H, size, parts) => stoneKeys(H, parts, `ask-slab ${size}`, { gold: true });
    box.append(
      slab(64, 'is-wide', [
        { w: 292, html: words },
        { w: 152, ...write('Write my theory') },
        { w: 56, ...close },
      ]),
      slab(60, 'is-small', [
        { w: 206, html: words },
        { w: 92, ...write('My theory') },
        { w: 46, ...close },
      ]),
    );
    for (const b of box.querySelectorAll('b')) b.textContent = question;
    box.addEventListener('click', (e) => {
      const key = e.target.closest('[data-ask]');
      if (!key) return;
      leave();
      if (key.dataset.ask === 'no') return;
      countPage('/secret-wars/question');
      openTheories({ about: ABOUT, write: true, question });
    });
    stage.append(box);
    try {
      sessionStorage.setItem(ASKED, '1');
    } catch {
      // then it may ask again after a reload
    }
    box.getBoundingClientRect(); // so that it starts from above
    box.classList.add('here');
  };

  return (n) => {
    if (over) return;
    seen.add(n);
    if (seen.size >= last) return leave();
    if (seen.size < COMES || box) return;
    question = QUESTIONS[n] ?? BEAT_DOOM;
    // once the globe has stopped turning and the name has been read, if they are still at a land
    clearTimeout(timer);
    timer = setTimeout(come, 2200);
  };
}
