import { $, calm, handheld } from '../lib/utils.js';
import { heavy } from '../lib/heavy.js';
import { initLands } from './lands.js';
import { initSecretWarsTab } from './swTab.js';

/*
  The Secret Wars place: a full screen of its own that takes over from the reel while it is open.
  It has its own address (#secret-wars), so it can be linked to and the browser's Back button leaves it.
  The first time a visitor opens it, the opening plays first (opening.js); after that it goes straight to the globe.
*/

const HASH = '#secret-wars';
const SEEN = 'sw-opening-seen';
const phone = handheld;
// everyone starts with the light globe: coarser ground, half the trees. The full one follows on computers, see sharpen()
/* global __GLOBE_BYTES__ */ // from vite.config.js
const LIGHT = { url: 'models/battleworld-light.bin', bytes: __GLOBE_BYTES__[0] };
const FULL = { url: 'models/battleworld-full.bin', bytes: __GLOBE_BYTES__[1] };
let download = null;
let got = 0; // how much of the globe is here, 0 to 1
let globe = null;
let lands = null;
let loading = null;
let sharp = false; // the full globe is here or on its way
let opening = null;
let tab = null;
let onChange = () => {};

export const secretWarsOpen = () => document.body.classList.contains('warring');

/* priority: the sound of the opening goes first */
const bytesOf = ({ url, bytes }, onProgress) =>
  heavy(url, (res) => readAll(res, bytes, onProgress), { priority: 'low' });
async function readAll(res, bytes, onProgress) {
  const reader = res.body.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
    onProgress?.(Math.min(1, size / bytes));
  }
  if (size !== bytes) throw new Error(`${res.url}: ${size} bytes instead of ${bytes}`);
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

/** Download the light globe, once: early if we can. Resolves to its bytes. */
function fetchGlobe() {
  download ??= (async () => {
    // the film first, because it is small and it is what people see while the globe is on its way
    const film = import('./opening.js').then((m) => !openingSeen() && m.prefetch());
    await Promise.race([film.catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
    for (const code of [import('./globe.js'), import('./assembly.js')]) code.catch(() => {});
    return bytesOf(LIGHT, (share) => {
      got = share;
      if (secretWarsOpen()) $('sw-status').textContent = progress();
    });
  })().catch((err) => {
    download = null; // the next try starts again
    got = 0;
    throw err;
  });
  return download;
}

/** Once the light globe is on screen: fetch the full one quietly, and change over when nothing is moving. */
function sharpen() {
  if (sharp || opening || phone || navigator.connection?.saveData || !globe?.fit()) return;
  sharp = true;
  bytesOf(FULL)
    .then(async (file) => {
      while (opening) await new Promise((r) => setTimeout(r, 1000)); // never during the film
      await new Promise((r) => setTimeout(r, 1500));
      await globe.sharpen(file);
    })
    .catch((err) => {
      console.warn('The globe stays as it is:', err);
      sharp = false;
    });
}
const progress = () => `Loading the globe… ${Math.round(got * 100)}%`;

/** Build the globe, once. Resolves when it can be shown, also if it failed (the message on the stage says so). */
function load(startNow = true) {
  const status = $('sw-status');
  if (globe) return Promise.resolve();
  status.hidden = false;
  status.textContent = progress();
  loading ??= Promise.all([import('./globe.js'), fetchGlobe()])
    .then(([m, file]) => m.createGlobe({ file, stage: $('sw'), canvas: $('sw-canvas') }))
    .then((g) => {
      globe = g;
      download = null; // the globe has what it needs, so the bytes can go
      status.hidden = true;
      $('sw').classList.add('ready');
      lands = initLands(g);
      if (startNow && secretWarsOpen()) globe.start();
      if (startNow) setTimeout(sharpen, 2500); // long enough to know how quick this machine is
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
  // something to look at from the first moment, however slow the connection is
  const spark = Object.assign(document.createElement('div'), { className: 'sw-spark' });
  stage.append(spark);
  lands?.pick(0);
  globe?.stop();
  try {
    if (!context) await introOver();
    if (opening !== run) return;
    context ??= window.AudioContext && new AudioContext();
    const { playOpening } = await import('./opening.js').finally(() => spark.remove());
    if (opening !== run) return void context?.close();

    // download the globe while the film plays, but only build it once the screen is black: building stutters
    if (!globe) fetchGlobe().catch(() => {});
    import('./assembly.js').catch(() => {});
    const prepare = async (cancelled) => {
      await load(false);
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
      progress: () => (globe ? 1 : got),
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
    spark.remove();
    console.error('Opening failed:', err);
    load().then(() => secretWarsOpen() && globe?.start());
  }
  if (opening !== run) return;
  opening = null;
  stage.classList.remove('waiting');
  setTimeout(sharpen, 1200);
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
    lands?.closePages();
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

/** keepAddress: another page has already put its own address there. */
export function closeSecretWars({ keepAddress = false } = {}) {
  if (!secretWarsOpen()) return;
  if (keepAddress !== true) history.pushState(null, '', location.pathname + location.search);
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

  // a head start: when someone reaches for the tab, or once the page has gone quiet (not on phones or with data saving)
  const early = () => !globe && fetchGlobe().catch(() => {});
  for (const type of ['pointerenter', 'focus']) $('sw-tab').addEventListener(type, early, { once: true });
  if (!phone && !navigator.connection?.saveData)
    introOver().then(() => setTimeout(() => (window.requestIdleCallback ?? setTimeout)(early), 4000));
}
