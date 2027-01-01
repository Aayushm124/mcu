import { insideApp } from '../lib/arrival.js';
import { $, formatDate, today } from '../lib/utils.js';
import { DATA } from '../lib/data.js';
import {
  LONGEST,
  PAGE,
  POSTING_OPEN,
  RANKS,
  STONE,
  addReply,
  addTheory,
  deleteAccount,
  oneTheory,
  pickName,
  reasonFor,
  remove,
  report,
  signOut,
  someTheories,
  upvote,
  whoAmI,
} from '../lib/theories.js';
import { decide } from '../lib/control.js';
import { finishTrip, goToGoogle, googleButton } from '../lib/session.js';
import { openDetail } from './detail.js';
import { button, h, many, say, stamp, writerLine } from './theoryParts.js';
import { voteStone } from './voteStone.js';

/*
  The theories: a board with all of them, and one page for each theory with the talk under it.
  Everything people write goes in as plain text (textContent), never as HTML.
*/
const root = $('th');
const byId = new Map(DATA.map((x) => [x.id, x]));
let nav; // { go(view), link(view) } from theoriesTab.js
let order = 'top';
let boardAt = 0; // how far the board was scrolled when a theory was opened
let shown; // the view on screen
let draft = ''; // an unfinished theory survives a look around
let known; // who is signed in, as of the last time the page was drawn
let turn = 0; // counts the drawings: a slow one must not cover a newer one

/** A link inside the theories. Plain clicks stay on the page, the others (new tab…) work as usual. */
const link = (view, className, ...kids) =>
  h(
    'a',
    {
      className,
      href: nav.link(view),
      onclick: (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        nav.go(view);
      },
    },
    ...kids,
  );

// ---------- signing in ----------

/** Resolves to true once somebody is in and has a nickname, false when they close the window. */
async function askToSignIn() {
  const before = await whoAmI().catch(() => null);
  if (before?.name) return true;
  return new Promise((done) => {
    const box = h('dialog', { class: 'th-sign', 'aria-labelledby': 'th-sign-h' });
    const heading = (text) => h('h2', { id: 'th-sign-h' }, text);

    function google() {
      const problem = h('p', { class: 'th-problem', role: 'alert' });
      if (insideApp) return elsewhere(problem);
      const place = h('div', { class: 'th-google' }, h('span', {}, 'Loading Google…'));
      box.replaceChildren(
        heading('Sign in to join'),
        h('p', {}, 'Reading is open to everybody. To post, reply or upvote, you need a Google account.'),
        h(
          'p',
          {},
          'Google tells us your name and email. Other people never see them, only the nickname you pick. ',
          h('a', { href: '/privacy.html', target: '_blank' }, 'What we save'),
        ),
        place,
        h(
          'p',
          { class: 'th-other-way' },
          'Nothing opens? ',
          button('Use Google’s own page', () => goToGoogle().catch(() => (problem.textContent = reasonFor()))),
        ),
        problem,
        h(
          'div',
          { class: 'th-row' },
          button('Not now', () => box.close()),
        ),
      );
      googleButton(place, {
        done: () => next().catch((err) => (problem.textContent = reasonFor(err))),
        failed: (err) => {
          console.error('Signing in failed:', err);
          problem.textContent = 'Signing in did not work. Please try again.';
        },
      }).catch(() => {
        place.replaceChildren();
        problem.textContent = 'Google did not load. An ad blocker can cause this.';
      });
    }

    /** Google turns people away inside Instagram and other apps, so say so before they try. */
    function elsewhere(problem) {
      box.replaceChildren(
        heading('Open this in your browser'),
        h(
          'p',
          {},
          'You are inside an app right now, and Google does not let people sign in there. Open the menu of this window, choose to open it in your browser, and sign in there. Already wrote something? Copy it first.',
        ),
        h(
          'p',
          { class: 'th-other-way' },
          'In your browser already? ',
          button('Sign in with Google', () => goToGoogle().catch(() => (problem.textContent = reasonFor()))),
        ),
        problem,
        h(
          'div',
          { class: 'th-row' },
          button('Not now', () => box.close()),
        ),
      );
    }

    async function next() {
      const now = await whoAmI();
      known = now;
      if (now?.name) box.close('in');
      else if (POSTING_OPEN) nickname();
      else {
        box.replaceChildren(
          heading('You’re in'),
          h('p', {}, 'Posting and upvoting open soon. You pick your nickname then.'),
          h(
            'div',
            { class: 'th-row' },
            button('Okay', () => box.close(), 'th-go'),
          ),
        );
      }
    }

    function nickname() {
      const problem = h('p', { class: 'th-problem', role: 'alert' });
      const name = h('input', { id: 'th-name', maxLength: 20, autocomplete: 'off', placeholder: 'Any nickname' });
      const go = h('button', { class: 'th-go' }, 'Join');
      const wrong = (text) => {
        problem.textContent = text;
        name.focus();
      };
      const form = h(
        'form',
        {
          onsubmit: async (e) => {
            e.preventDefault();
            const wish = name.value.trim();
            if (!/^[\p{L}\p{M}\p{N}_.-]{3,20}$/u.test(wish))
              return wrong('Use 3 to 20 letters or numbers, without spaces.');
            go.disabled = true;
            problem.textContent = 'Checking…';
            try {
              const answer = await pickName(wish);
              if (answer.state === 'live') return box.close('in');
              wrong(answer.reason);
            } catch (err) {
              wrong(reasonFor(err));
            } finally {
              go.disabled = false;
            }
          },
        },
        heading('Pick your nickname'),
        h('label', { htmlFor: 'th-name' }, 'This is what people see next to your theories. You can’t change it later.'),
        name,
        problem,
        h('div', { class: 'th-row' }, go),
      );
      box.replaceChildren(form);
      name.focus();
    }

    box.addEventListener('close', () => {
      box.remove();
      showAccount();
      done(box.returnValue === 'in');
    });
    box.addEventListener('click', (e) => e.target === box && box.close());
    document.body.append(box);
    before ? next() : google();
    box.showModal();
  });
}

/** The line that says who is signed in, with the way out. */
async function showAccount() {
  const place = root.querySelector('.th-account');
  const now = await whoAmI().catch(() => undefined);
  if (!place?.isConnected) return;
  if (!now)
    return place.replaceChildren(
      button('Sign in with Google', async () => {
        await askToSignIn();
        again();
      }),
    );
  const out = () => {
    signOut();
    again();
  };
  const rest = () => {
    const line = [
      now.is_admin &&
        !shown?.room &&
        link({ room: true }, 'th-go th-room', 'Control room', now.todo > 0 && h('b', {}, now.todo)),
      now.banned && h('p', { class: 'th-problem' }, reasonFor({ message: 'banned' })),
      h('span', {}, now.name ? 'Signed in as ' : 'You are signed in. ', now.name && h('b', {}, now.name)),
      button('Sign out', out),
      button('Delete my account', () => {
        place.replaceChildren(
          h('span', {}, 'This deletes your account and everything you wrote, for good.'),
          button(
            'Delete it all',
            () => deleteAccount().then(again, (err) => (say(reasonFor(err)), rest())),
            'th-act is-red',
          ),
          button('Keep it', rest),
        );
        place.querySelector('button').focus();
      }),
    ];
    place.replaceChildren(...line.filter(Boolean));
  };
  rest();
}

function stoneFor(kind, p, big, closed) {
  const stone = voteStone({
    votes: p.votes,
    voted: p.voted,
    big,
    closed: closed || (p.mine && 'You can’t upvote yourself'),
    press: (on) => {
      if (known?.name)
        return upvote(kind, p.id, on).catch((err) => {
          say(reasonFor(err));
          throw err; // the stone takes the vote back
        });
      askToSignIn().then(async (yes) => {
        if (!yes) return;
        known = await whoAmI();
        // they may have voted here before, on another device
        await again();
        const now = root.querySelector(`[data-stone="${kind}-${p.id}"]`);
        if (now && !now.disabled && !now.classList.contains('on')) now.click();
      });
      return false;
    },
  });
  stone.dataset.stone = `${kind}-${p.id}`;
  return stone;
}

// ---------- pieces both pages use ----------

/** The text, or a cover over it when it gives something away. */
function words(t, className, wrap = (text) => text) {
  const text = h('p', { class: className }, wrap(t.text));
  if (!t.spoiler || t.mine) return text;
  const cover = button(
    'Spoiler. Show it',
    () => {
      cover.replaceWith(text);
      text.tabIndex = -1;
      text.focus({ preventScroll: true });
    },
    'th-cover',
  );
  return cover;
}

/** A box to write in. send(text) answers like addTheory: the text stays when it is rejected. */
function replyBox(to, send) {
  const problem = h('p', { class: 'th-problem', role: 'status' });
  const text = h('textarea', {
    rows: 1,
    maxLength: LONGEST,
    placeholder: `Reply to ${to}`,
    'aria-label': `Reply to ${to}`,
  });
  const go = h('button', { class: 'th-go' }, 'Reply');
  const form = h('form', { class: 'th-say' }, text, go, problem);
  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const value = text.value.trim();
    if (!value) return text.focus();
    if (go.disabled) return;
    go.disabled = true; // right away: five fast presses are one post
    if (!(await askToSignIn())) return (go.disabled = false);
    problem.textContent = 'Checking…';
    const answer = await send(value).catch((err) => ({ reason: reasonFor(err) }));
    go.disabled = false;
    problem.textContent = said(answer);
    if (answer.state !== 'rejected' && answer.state) text.value = '';
  });
  return form;
}
const said = ({ state, reason }) =>
  state === 'live'
    ? ''
    : state === 'waiting'
      ? (reason ?? 'Thank you. Somebody has a quick look at it first.')
      : reason;

/** Only the writer gets to see a post that is not live. */
const unseen = (p) =>
  p.state !== 'live' &&
  h(
    'p',
    { class: 'th-unseen' },
    p.state === 'waiting'
      ? 'Only you see this, until somebody has checked it.'
      : 'Hidden after reports, until somebody has checked it.',
  );

/** Report, or Delete for something of your own (and for an admin). Both ask one more thing before they do it. */
function lastAct(kind, p, removed) {
  const box = h('span', { class: 'th-last' });
  const drop = () => (p.mine ? remove(kind, p.id) : decide(kind, p.id, 'delete'));
  const rest = () =>
    box.replaceChildren(
      p.mine || known?.is_admin
        ? button('Delete', () => {
            box.replaceChildren(
              button(
                'Delete it for good',
                () => drop().then(removed, (err) => (say(reasonFor(err)), rest())),
                'th-act is-red',
              ),
              button('Keep it', rest),
            );
            box.firstChild.focus();
          })
        : button('Report', async () => {
            if (!(await askToSignIn())) return;
            box.replaceChildren(
              ...['Rude', 'Spoiler', 'Spam'].map((why) =>
                button(why, async () => {
                  const told = await report(kind, p.id, why).then(() => 'Reported, thank you', reasonFor);
                  box.replaceChildren(h('span', { role: 'status' }, told));
                }),
              ),
              button('Cancel', rest),
            );
            box.firstChild.focus();
          }),
    );
  rest();
  return box;
}

// ---------- the board ----------

const ORDERS = { top: 'Top', new: 'New', talk: 'Most replies', stamped: 'Stamped' };

/** All titles in a menu: what is still to come first, then everything else from new to old. */
function titleMenu(id, first, chosen) {
  const coming = DATA.filter((x) => x.date > today).sort((a, b) => a.date - b.date);
  const out = DATA.filter((x) => x.date <= today).sort((a, b) => b.date - a.date);
  const option = (x) =>
    h('option', { value: x.id, selected: x === chosen }, x.title + (x.id === x.title ? '' : ` (${x.year})`));
  return h(
    'select',
    { id },
    h('option', { value: '' }, first),
    h('optgroup', { label: 'Still to come' }, coming.map(option)),
    h('optgroup', { label: 'Already out' }, out.map(option)),
  );
}

function theoryForm(about, question) {
  const title = titleMenu('th-about', 'Pick a movie or series', about);
  const text = h('textarea', {
    id: 'th-text',
    rows: 4,
    maxLength: LONGEST,
    placeholder: question ?? 'What do you think happens?',
    value: draft,
  });
  const left = h('span', { class: 'th-left' });
  const count = () => {
    draft = text.value;
    left.textContent = `${text.value.length} / ${LONGEST}`;
  };
  text.addEventListener('input', count);
  count();
  const spoiler = h('input', { type: 'checkbox' });
  const problem = h('p', { class: 'th-problem', role: 'status' });
  const go = h('button', { class: 'th-go' }, 'Post my theory');
  return h(
    'form',
    {
      class: 'th-form',
      onsubmit: async (e) => {
        e.preventDefault();
        const missing = !title.value ? title : !text.value.trim() ? text : null;
        if (missing) {
          problem.textContent = missing === title ? 'Which movie or series is it about?' : 'Write your theory first.';
          return missing.focus();
        }
        if (go.disabled) return;
        go.disabled = true; // right away: five fast presses are one post
        if (!(await askToSignIn())) return (go.disabled = false);
        problem.textContent = 'Checking…';
        const covered = spoiler.checked;
        const answer = await addTheory({ about: title.value, text: text.value.trim(), spoiler: covered }).catch(
          (err) => ({ reason: reasonFor(err) }),
        );
        go.disabled = false;
        problem.textContent = said(answer);
        if (answer.state === 'live' || answer.state === 'waiting') {
          text.value = '';
          spoiler.checked = false;
          count();
        }
        if (answer.spoiler && !covered) say('We put a cover on it, because it gives something away.');
        if (answer.state === 'live') nav.go({ id: answer.id });
      },
    },
    h('label', { htmlFor: 'th-about' }, 'About'),
    title,
    h('label', { htmlFor: 'th-text' }, 'Your theory', left),
    text,
    h('label', { class: 'th-tick' }, spoiler, 'It gives away something that is already out'),
    go,
    problem,
  );
}

const explain = () =>
  h(
    'details',
    { class: 'th-how' },
    h('summary', {}, 'What are the stones and ranks?'),
    h('p', {}, `An upvote cracks the stone. At ${STONE[0]} upvotes it stays green, at ${STONE[1]} it turns gold.`),
    h('p', {}, 'Upvotes also raise the rank of the writer:'),
    h(
      'ul',
      {},
      ...RANKS.slice(1).map((r, i) =>
        h('li', {}, h('span', { class: `th-rank ${i ? 'green' : ''}` }, r.name), `${r.from} upvotes in total`),
      ),
      h('li', {}, h('span', { class: 'th-rank gold' }, 'Called it'), 'a theory came true'),
    ),
  );

function card(t, about) {
  const open = (text) => link({ id: t.id }, 'th-open', text);
  const n = t.reply_count;
  return h(
    'li',
    { class: 'th-card' },
    stoneFor('theory', t, false, t.verdict && 'It is decided, so voting is over'),
    h(
      'div',
      {},
      !about && link({ about: byId.get(t.about) }, 'th-title', byId.get(t.about)?.title ?? t.about),
      words(t, 'th-words', open),
      writerLine(t),
      unseen(t),
      h(
        'div',
        { class: 'th-foot' },
        link({ id: t.id }, 'th-talk', n ? many(n, 'reply', 'replies') : 'Be the first to reply'),
        stamp(t),
      ),
    ),
  );
}

async function board({ about, write, question }) {
  const cards = h('ul', { class: 'th-cards' });
  const orders = h('div', { class: 'th-orders', role: 'group', 'aria-label': 'Order' });
  const more = button(
    'Show more',
    () => fill(cards.children.length).catch((err) => (say(reasonFor(err)), (more.disabled = false))),
    'th-go th-next',
  );
  let asked = 0;
  async function fill(skip = 0) {
    const mine = ++asked;
    for (const b of orders.children) b.setAttribute('aria-pressed', b.dataset.order === order);
    more.disabled = true;
    const list = await someTheories({ about: about?.id, order, skip });
    if (mine !== asked) return; // another order was picked in the meantime
    if (!skip) cards.replaceChildren();
    cards.append(...list.map((t) => card(t, about)));
    more.hidden = list.length < PAGE;
    more.disabled = false;
    if (!cards.children.length)
      cards.append(
        h(
          'li',
          { class: 'th-none' },
          order === 'stamped'
            ? 'Nothing is stamped here yet.'
            : `Nobody has a theory about ${about?.title ?? 'anything'} yet. Yours would be the first.`,
        ),
      );
  }
  for (const [key, name] of Object.entries(ORDERS)) {
    const b = button(
      name,
      () => {
        order = key;
        fill().catch((err) => say(reasonFor(err)));
      },
      'chip',
    );
    b.dataset.order = key;
    orders.append(b);
  }
  await fill();
  const filter = titleMenu('th-filter', 'All movies and series', about);
  filter.setAttribute('aria-label', 'Show theories about');
  filter.addEventListener('change', () => nav.go({ about: byId.get(filter.value) }));

  const writing = h(
    'div',
    { class: 'th-write' },
    POSTING_OPEN ? theoryForm(about, question) : h('p', { class: 'th-soon' }, 'Writing opens soon.'),
    explain(),
    h('div', { class: 'th-account' }),
  );
  const opener = button(
    'Write a theory',
    () => {
      writing.classList.add('is-open');
      writing.querySelector('#th-text').focus();
    },
    'th-go th-opener',
  );
  return {
    title: about ? `Theories about ${about.title}` : 'Theories',
    parts: [
      h(
        'div',
        { class: 'th-side' },
        h('h2', { tabIndex: -1 }, about ? about.title : 'Call it before it happens'),
        h(
          'p',
          { class: 'th-lead' },
          about
            ? about.date > today
              ? `Out on ${formatDate(about.date)}. What do you think happens?`
              : 'It is already out, but there is always something they left open.'
            : 'Write what you think happens in any movie or series. When it comes out, we stamp it.',
        ),
        POSTING_OPEN && opener,
        writing,
      ),
      h('div', { class: 'th-main' }, h('div', { class: 'th-bar' }, filter, orders), cards, more),
    ],
    ready: () => {
      if (write && POSTING_OPEN) opener.offsetParent ? opener.click() : writing.querySelector('#th-text').focus();
    },
  };
}

// ---------- one theory ----------

function talk(t) {
  const list = h('ul', { class: 'th-replies' });
  const total = h('span', { class: 'th-total', role: 'status' });
  // a reply of our own, the way the database would hand it over
  const mineNow = ({ id, state }, text) => ({
    ...known,
    id,
    state,
    text,
    who: known.name,
    at: Date.now(),
    votes: 0,
    mine: true,
    writer: t.mine,
  });
  const count = () => {
    const n = list.querySelectorAll('.th-reply').length;
    total.textContent = n ? many(n, 'reply', 'replies') : 'No replies yet';
  };

  function node(r, answers) {
    const li = h('li', { class: 'th-node' });
    const kids = h('ul', { class: 'th-kids' });
    const fold = h('button', { type: 'button', class: 'th-fold', 'aria-label': `Hide the replies to ${r.who}` });
    const unfold = button('', () => set(false), 'th-act th-unfold');
    const set = (shut) => {
      li.classList.toggle('is-shut', shut);
      unfold.textContent = `Show ${many(kids.querySelectorAll('.th-reply, .th-gone').length, 'reply', 'replies')}`;
      (shut ? unfold : fold).focus({ preventScroll: true });
    };
    fold.onclick = () => set(true);
    const check = () => (fold.hidden = !kids.children.length);

    const answer =
      POSTING_OPEN &&
      button('Reply', () => {
        const old = li.querySelector(':scope > .th-say');
        root.querySelectorAll('.th-node > .th-say').forEach((f) => f.remove());
        if (old) return;
        const form = replyBox(r.who, async (text) => {
          const result = await addReply(t.id, r.id, text);
          if (result.id) {
            form.remove();
            li.classList.remove('is-shut');
            const el = node(mineNow(result, text), []);
            kids.prepend(el);
            check();
            count();
            arrive(el);
          }
          return result;
        });
        body.after(form);
        form.querySelector('textarea').focus();
      });
    const gone = () =>
      nav.go({ id: t.id }); /* draws the page again: a deleted reply with answers leaves an empty spot */
    const body = r.gone
      ? h('p', { class: 'th-gone' }, 'This reply was deleted.')
      : h(
          'div',
          { class: `th-reply${r.writer ? ' is-writer' : ''}` },
          writerLine(r, r.writer && h('span', {}, 'wrote the theory')),
          words(r),
          unseen(r),
          h('div', { class: 'th-acts' }, stoneFor('reply', r), answer, lastAct('reply', r, gone)),
        );
    kids.append(...answers.map(([a, more]) => node(a, more)));
    check();
    li.append(body, fold, kids, unfold);
    return li;
  }

  // answers under what they answer, the ones with the most upvotes first
  const under = (to) =>
    t.replies
      .filter((r) => (r.to ?? null) === to)
      .sort((a, b) => b.votes - a.votes || a.at - b.at)
      .map((r) => [r, under(r.id)]);
  list.append(...under(null).map(([r, more]) => node(r, more)));
  count();

  const form = replyBox(t.who, async (text) => {
    const result = await addReply(t.id, null, text);
    if (result.id) {
      const el = node(mineNow(result, text), []);
      list.append(el);
      count();
      arrive(el);
    }
    return result;
  });
  return { list, total, form };
}

function arrive(el) {
  el.classList.add('is-new');
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

async function thread({ id }) {
  const t = await oneTheory(id);
  if (!t)
    return {
      title: 'Theories',
      parts: [
        h(
          'div',
          { class: 'th-lost' },
          h('h2', { tabIndex: -1 }, 'This theory is gone'),
          h('p', { class: 'th-lead' }, 'The person who wrote it may have deleted it.'),
          link({}, 'th-go', 'See all theories'),
        ),
      ],
    };
  const about = byId.get(t.about);
  const { list, total, form } = talk(t);
  const others = (await someTheories({ about: t.about }).catch(() => [])).filter((o) => o.id !== t.id).slice(0, 4);
  return {
    title: `A theory about ${about?.title ?? t.about}`,
    parts: [
      h(
        'div',
        { class: 'th-thread' },
        link({}, 'th-back', '← All theories'),
        h(
          'article',
          { class: 'th-card is-big' },
          stoneFor('theory', t, true, t.verdict && 'It is decided, so voting is over'),
          h(
            'div',
            {},
            about && button(about.title, () => openDetail(about.i), 'th-title'),
            h('h2', { tabIndex: -1, class: 'th-hide' }, `A theory by ${t.who}`),
            words(t, 'th-words'),
            writerLine(t),
            unseen(t),
            h(
              'div',
              { class: 'th-acts' },
              total,
              lastAct('theory', t, () => nav.go({})),
              stamp(t),
            ),
          ),
        ),
        POSTING_OPEN && form,
        list,
      ),
      h(
        'aside',
        { class: 'th-more' },
        h('h3', {}, others.length ? 'More about this title' : 'Have another idea?'),
        ...others.map((o) =>
          link(
            { id: o.id },
            'th-other',
            o.spoiler && !o.mine ? 'Contains a spoiler' : o.text,
            h('small', {}, `${many(o.votes, 'upvote', 'upvotes')}, ${many(o.reply_count, 'reply', 'replies')}`),
          ),
        ),
        POSTING_OPEN && button('Write your own theory', () => nav.go({ about, write: true }), 'th-go'),
      ),
    ],
  };
}

// ---------- the control room, only for an admin ----------

async function room() {
  if (known?.is_admin) {
    const { controlRoom } = await import('./controlRoom.js');
    return controlRoom({ link });
  }
  return {
    title: 'Theories',
    parts: [
      h(
        'div',
        { class: 'th-lost' },
        h('h2', { tabIndex: -1 }, 'This page is private'),
        h('p', { class: 'th-lead' }, 'Only the person who runs the site can open it.'),
        link({}, 'th-go', 'See all theories'),
        h('div', { class: 'th-account' }),
      ),
    ],
  };
}

// ---------- showing them ----------

export async function showTheories(view, navigation) {
  nav = navigation;
  const mine = ++turn;
  if (shown && !shown.id && !shown.room) boardAt = scrollY;
  const back = (shown?.id || shown?.room) && !view.id && !view.room && !view.write;
  const same = shown && shown.id === view.id && shown.about === view.about && shown.room === view.room ? scrollY : 0;
  if (!root.children.length) root.replaceChildren(h('p', { class: 'th-lead' }, 'Loading the theories…'));
  root.setAttribute('aria-busy', 'true');
  let drawn;
  let arrived = false;
  try {
    arrived = await finishTrip().catch(() => say('Signing in did not work. Please try again.'));
    known = await whoAmI().catch(() => undefined);
    drawn = await (view.room ? room() : view.id ? thread(view) : board(view));
  } catch (err) {
    console.error('The theories did not load:', err);
    drawn = {
      title: 'Theories',
      parts: [
        h(
          'div',
          { class: 'th-lost' },
          h('h2', { tabIndex: -1 }, 'The theories did not load'),
          h('p', { class: 'th-lead' }, 'Please check your connection and try again.'),
          button('Try again', () => nav.go(view), 'th-go'),
        ),
      ],
    };
  }
  if (mine !== turn) return;
  const { title, parts, ready } = drawn;
  const moved = !!shown && !same;
  shown = view;
  document.title = `${title} · The MCU Reel`;
  root.className = `th ${view.room ? 'th-control' : view.id ? 'th-one' : 'th-board'}`;
  root.removeAttribute('aria-busy');
  root.replaceChildren(...parts);
  showAccount();
  scrollTo({ top: back ? boardAt : same, behavior: 'instant' });
  if (moved) root.querySelector('h2')?.focus({ preventScroll: true });
  ready?.();
  if (arrived && !known?.name) askToSignIn().then((yes) => yes && again());
}

/** Draws the same place again, for somebody who just signed in or out. */
const again = () => shown && showTheories(shown, nav);

/** Forget the place when the whole section is closed. */
export function leaveTheories() {
  shown = undefined;
  turn++;
  root.replaceChildren();
}
