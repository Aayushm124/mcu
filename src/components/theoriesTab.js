import { $, plain } from '../lib/utils.js';
import { DATA } from '../lib/data.js';
import { TAB_OPEN } from '../lib/theories.js';
import { cameBack } from '../lib/session.js';

/*
  The Theories tab and its addresses. The page itself (theories.js) is only loaded when somebody opens it.
  #theories            the board
  #theories/thor       the board with one title
  #theory/12           one theory with its replies
  #control-room        the private page of the person who runs the site (controlRoom.js)
*/
const slug = (x) => plain(x.id).replace(/ /g, '-');
const bySlug = new Map(DATA.map((x) => [slug(x), x]));

let onChange = () => {};
let here = null; // what is on screen: { about }, { id } or { room }, null while the page is closed
let page; // theories.js, once it is loaded

export const theoriesOpen = () => !!here;

function read() {
  const [place, rest] = location.hash.slice(1).split('/');
  if (place === 'theory' && rest) return { id: rest };
  if (place === 'control-room') return { room: true };
  return place === 'theories' ? { about: bySlug.get(rest) } : null;
}
const write = (view) => {
  if (view.room) return '#control-room';
  return view.id ? `#theory/${view.id}` : `#theories${view.about ? `/${slug(view.about)}` : ''}`;
};

function show(view) {
  const was = here;
  here = view;
  $('th').hidden = !view;
  $('th-tab').setAttribute('aria-pressed', !!view);
  document.body.classList.toggle('theorising', !!view);
  if (!view) {
    if (was) {
      page?.leaveTheories();
      if (!location.hash) document.title = 'The MCU Reel';
      scrollTo({ top: 0, behavior: 'instant' });
      onChange(false);
    }
    return;
  }
  if (!was) {
    scrollTo({ top: 0, behavior: 'instant' });
    onChange(true);
  }
  import('./theories.js')
    .then((loaded) => {
      page = loaded;
      if (here === view) return page.showTheories(view, { go: openTheories, link: write });
    })
    .catch((err) => {
      console.error('Theories failed to load:', err);
      $('th').textContent = 'The theories could not load. Please try again in a moment.';
    });
}

/** view: {} for everything, { about } for one title, { id } for one theory. write: true starts with the form, question: what it asks. */
export function openTheories(view = {}) {
  if (location.hash !== write(view)) history.pushState(null, '', write(view));
  show(view);
}

/** keepAddress: another page has already put its own address there. */
export function closeTheories({ keepAddress = false } = {}) {
  if (!here) return;
  if (keepAddress !== true) history.pushState(null, '', location.pathname + location.search);
  show(null);
}

export function initTheories({ change }) {
  onChange = change;
  $('th-tab').hidden = !TAB_OPEN;
  $('th-tab').addEventListener('click', () => openTheories());
  const follow = () => {
    const view = read();
    if (view || here) show(view);
  };
  addEventListener('popstate', follow);
  cameBack(); // from Google's page: the address is back to where they left
  if (read()) follow();
}
