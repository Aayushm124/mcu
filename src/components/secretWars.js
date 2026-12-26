import { $, calm } from '../lib/utils.js';
import { initLands } from './lands.js';
import { initSecretWarsTab } from './swTab.js';

/*
  The Secret Wars place: a full screen of its own that takes over from the reel while it is open.
  It has its own address (#secret-wars), so it can be linked to and the browser's Back button leaves it.
  The first time a visitor opens it, the opening plays first (opening.js); after that it goes straight to the globe.
*/

const HASH = '#secret-wars';
const SEEN = 'sw-opening-seen';
// phones get coarser ground and fewer trees
const MODEL = `./models/battleworld${Math.min(innerWidth, innerHeight) <= 600 ? '-phone' : ''}.bin`;
let globe = null;
let lands = null;
let loading = null;
let opening = null;
let tab = null;
let onChange = () => {};

export const secretWarsOpen = () => document.body.classList.contains('warring');

/** Build the globe, once. Resolves when it can be shown, also if it failed (the message on the stage says so). */
function load(model = MODEL, startNow = true) {
  const status = $('sw-status');
  if (globe) return Promise.resolve();
  status.hidden = false;
  status.textContent = 'Loading the globe…';
  loading ??= import('./globe.js')
    .then((m) =>
      m.createGlobe({
        model,
        stage: $('sw'),
        canvas: $('sw-canvas'),
        onProgress: (p) => (status.textContent = `Loading the globe… ${Math.round(p * 100)}%`),
      }),
    )
    .then((g) => {
      globe = g;
      status.hidden = true;
      $('sw').classList.add('ready');
      lands = initLands(g);
      if (startNow && secretWarsOpen()) globe.start();
    })
    .catch((err) => {
      console.error('Globe failed to load:', err);
      loading = null; // opening the tab again tries once more
      status.textContent = 'The globe could not load. Check your connection and open the tab again.';
    });
  return loading;
}

const openingSeen = () => {
  try {
    return !!localStorage.getItem(SEEN);
  } catch {
    return false;
  }
};

/** The site's own intro may still be running when someone arrives through a direct link. */
const introOver = () =>
  new Promise((done) => {
    const { classList } = document.body;
    const check = () => !classList.contains('introing') && (watch.disconnect(), done());
    const watch = new MutationObserver(check);
    watch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    setTimeout(check);
  });

/** context: an AudioContext made inside a click. Browsers only allow sound that starts there. */
async function showOpening(context) {
  const stage = $('sw');
  const run = {};
  opening = run;
  stage.classList.add('waiting');
  lands?.pick(0);
  globe?.stop();
  try {
    if (!context) await introOver();
    if (opening !== run) return;
    context ??= window.AudioContext && new AudioContext();
    const { playOpening } = await import('./opening.js');
    if (opening !== run) return void context?.close();

    // download the globe while the film plays, but only build it once the screen is black: building stutters
    let file = null;
    if (!globe && !loading) {
      import('./globe.js').catch(() => {});
      file = fetch(MODEL)
        .then((r) => (r.ok ? r.blob() : null))
        .catch(() => null);
    }
    const prepare = async (cancelled) => {
      const blob = await file;
      const url = blob ? URL.createObjectURL(blob) : undefined;
      await load(url, false);
      if (url) URL.revokeObjectURL(url);
      if (!secretWarsOpen()) return null;
      // second act: the stage fills the window until the light is white, then goes back to its place in the page
      if (globe && !calm && !cancelled()) {
        stage.classList.add('filming');
        const act = await globe
          .assemble({
            cancelled,
            onWhite: () => stage.classList.remove('filming'),
            onWords: (n) => (stage.dataset.line = n),
          })
          .catch((err) => {
            console.error('The globe could not be taken apart:', err);
            return null;
          });
        if (act)
          return {
            play: (options) => {
              const done = act.play(options);
              globe.start();
              return done;
            },
            settled: act.settled,
            skip: () => {
              act.skip();
              if (secretWarsOpen()) globe.start();
            },
          };
        stage.classList.remove('filming');
      }
      if (secretWarsOpen()) globe?.start();
      // the first frames are the slow ones: let them pass behind the black
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      return null;
    };
    run.film = playOpening({
      context,
      prepare,
      landing: () => {
        const r = stage.getBoundingClientRect();
        return r.width <= 760
          ? [r.left + r.width / 2, r.top + r.height * 0.63]
          : [r.left + r.width * 0.65, r.top + r.height / 2];
      },
    });
    await run.film.ended;
    if (opening !== run) return;
    try {
      localStorage.setItem(SEEN, '1');
    } catch {
      // private windows can refuse storage: then it plays again next time
    }
  } catch (err) {
    console.error('Opening failed:', err);
    load().then(() => secretWarsOpen() && globe?.start());
  }
  if (opening !== run) return;
  opening = null;
  stage.classList.remove('waiting');
}

function stopOpening() {
  const run = opening;
  opening = null;
  run?.film?.stop();
  $('sw').classList.remove('waiting', 'filming');
}

function show(open, context) {
  if (open === secretWarsOpen()) return;
  document.body.classList.toggle('warring', open);
  $('sw').hidden = !open;
  $('sw-tab').setAttribute('aria-pressed', open);
  tab.set(open);
  document.title = open ? 'Secret Wars · The MCU Reel' : 'The MCU Reel';
  scrollTo({ top: 0, behavior: 'instant' });
  if (!open) {
    stopOpening();
    globe?.stop();
  } else if (!openingSeen()) showOpening(context);
  else {
    context?.close();
    globe ? globe.start() : load();
  }
  onChange(open);
}

export function openSecretWars() {
  if (secretWarsOpen()) return;
  const context = !openingSeen() && window.AudioContext ? new AudioContext() : undefined;
  if (location.hash !== HASH) history.pushState({ warring: true }, '', HASH);
  show(true, context);
}

export function closeSecretWars() {
  if (!secretWarsOpen()) return;
  history.pushState(null, '', location.pathname + location.search);
  show(false);
}

/** change(open) is called whenever the place opens or closes. */
export function initSecretWars({ change }) {
  onChange = change;
  tab = initSecretWarsTab();
  $('sw-tab').addEventListener('click', openSecretWars);
  $('sw-again').addEventListener('click', () => !opening && showOpening(window.AudioContext && new AudioContext()));
  addEventListener('popstate', () => show(location.hash === HASH));
  addEventListener('hashchange', () => show(location.hash === HASH));
  // the stage fills the window below the header, whatever height the header has
  const header = document.querySelector('.top');
  new ResizeObserver(() => document.documentElement.style.setProperty('--top-h', `${header.offsetHeight}px`)).observe(
    header,
  );
  if (location.hash === HASH) show(true);
}
