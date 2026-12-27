import { DATA } from '../lib/data.js';
import { formatDate, today } from '../lib/utils.js';
import { PAGE, rankOf, reasonFor } from '../lib/theories.js';
import { ban, decide, numbers, putStamp, somePeople, somePosts } from '../lib/control.js';
import { button, h, many, say, stamp, writerLine } from './theoryParts.js';

/*
  The control room: the private page of the person who runs the site. What the checker was not sure about, what
  people reported, the stamps, and bans. Only loaded for an admin.
*/
const byId = new Map(DATA.map((x) => [x.id, x]));
const out = DATA.filter((x) => x.date <= today).sort((a, b) => b.date - a.date);
// older ones have hardly any theories from before they came out: those are only a choice in the menu
const lately = out.filter((x) => today - x.date < 183 * 864e5).map((x) => x.id);

const TABS = {
  todo: ['Needs you', 'What the agent was not sure about, and what people reported. The oldest come first.'],
  stamps: ['Stamps', 'Theories about titles that are out, the most upvoted first. Did it happen?'],
  all: ['Everything', 'All posts, the newest first.'],
  people: ['People', 'Everybody with a nickname. Banned people come first.'],
};
const NOTHING = {
  todo: 'Nothing waits for you. Go watch something.',
  stamps: 'No theory here waits for a stamp.',
  all: 'No posts found.',
  people: 'Nobody found.',
};

/** Why the agent let it wait (the words come from judge.js). */
const DOUBTS = {
  rude: 'it might be rude to somebody.',
  hate: 'it might attack a group of people.',
  sexual: 'it might be too sexual.',
  threat: 'it might be a real threat.',
  private: 'it might give away something private about a person.',
  accusation: 'it says a real person did something bad. If there is no proof, delete it.',
  care: 'the writer may be having a hard time. They got a kind message already. Best not to put it up.',
  spam: 'it might be spam.',
};

/** Here the safe answer is to delete it, so that is the big button. */
const RISKY = ['accusation', 'threat', 'private', 'care', 'hate'];

let tab = 'todo';
let find = '';
let title = '';

/** The reason a post is on the list, or nothing. */
function why(p) {
  const told = Object.entries(p.reports ?? {}).map(([reason, n]) => `${reason} (${n})`);
  if (told.length)
    return `${p.state === 'hidden' ? 'Hidden after reports' : 'Reported, but still up'}: ${told.join(', ')}.`;
  if (p.state !== 'waiting') return null;
  if (p.doubt === 'nobody') return 'Both AIs were busy, so nobody has checked this yet.';
  return `The agent was not sure: ${DOUBTS[p.doubt] ?? 'it did not say why.'}`;
}

/** Was it really written before it came out? A "theory" from somebody who has seen it is no theory. */
function timing(p) {
  const about = byId.get(p.about);
  if (!about || about.date > today) return null;
  const days = Math.floor((about.date - p.at) / 864e5);
  return days >= 0
    ? h(
        'p',
        { class: 'cr-time' },
        `Written ${days ? many(days, 'day', 'days') : 'less than a day'} before it came out.`,
      )
    : h(
        'p',
        { class: 'cr-time is-late' },
        `Written after it came out (${formatDate(about.date)}). They may have seen it.`,
      );
}

/** The buttons in their place, until one of them asks "are you sure?". */
function sure(box, question, yes, run, back) {
  box.replaceChildren(h('span', { class: 'cr-sure' }, question), button(yes, run, 'th-act is-red'), button('No', back));
  box.querySelector('button').focus();
}

function post(p, { changed, link, wrote, again }) {
  const li = h('li', { class: 'th-card cr-post' });
  const acts = h('div', { class: 'cr-acts' });

  /** Runs one press. The card then says what happened, because it no longer belongs in this list. */
  const press = (work, told) => async () => {
    for (const b of acts.children) b.disabled = true;
    try {
      await work();
      const line = h('p', { class: 'cr-done', role: 'status', tabIndex: -1 }, told);
      li.replaceChildren(line);
      li.classList.add('is-done');
      line.focus({ preventScroll: true });
      changed();
    } catch (err) {
      say(reasonFor(err));
      draw();
    }
  };
  // a ban can take more than one card off the list
  const throwOut = async () => {
    for (const b of acts.children) b.disabled = true;
    try {
      await ban(p.who, true);
      say(`${p.who} is banned.`);
      again();
    } catch (err) {
      say(reasonFor(err));
      draw();
    }
  };
  const does = (what) => () => decide(p.kind, p.id, what);
  const mark = (verdict) => async () => {
    for (const b of acts.children) b.disabled = true;
    try {
      await putStamp(p.id, verdict);
      p.verdict = verdict;
      changed();
    } catch (err) {
      say(reasonFor(err));
    }
    draw();
    acts.querySelector('button')?.focus({ preventScroll: true });
  };

  const risky = p.state === 'waiting' && RISKY.includes(p.doubt);

  function draw() {
    const buttons = [];
    if (p.todo && tab !== 'stamps') {
      const up = { waiting: 'Put it up', hidden: 'Put it back up', live: 'Leave it up' }[p.state];
      buttons.push(button(up, press(does('show'), 'It is up.'), risky ? 'th-act' : 'th-go'));
    }
    if (p.kind === 'theory' && p.state === 'live' && (!p.todo || tab === 'stamps'))
      buttons.push(
        ...(p.verdict
          ? [button('Take the stamp off', mark(null))]
          : byId.get(p.about)?.date <= today
            ? [button('Came true', mark('true'), 'th-go cr-true'), button('Busted', mark('busted'), 'th-go cr-busted')]
            : []),
      );
    if (tab !== 'stamps') {
      buttons.push(
        p.spoiler
          ? button('Take the spoiler cover off', press(does('uncover'), 'It is up, without a cover.'))
          : button(
              p.todo ? 'Put it up with a spoiler cover' : 'Cover it as a spoiler',
              press(does('cover'), 'It is up, with a cover on it.'),
            ),
        button(
          'Delete',
          () =>
            sure(
              acts,
              p.kind === 'theory' && p.reply_count
                ? `This also deletes ${many(p.reply_count, 'reply', 'replies')} under it.`
                : 'It can’t come back.',
              'Delete it for good',
              press(does('delete'), 'Deleted.'),
              draw,
            ),
          risky ? 'th-go cr-busted' : 'th-act is-red',
        ),
      );
      if (!p.mine && !p.banned)
        buttons.push(button(`Ban ${p.who}`, () => askBan(acts, p.who, throwOut, draw), 'th-act is-red'));
    }
    if (p.state === 'live' && !p.banned) buttons.push(link({ id: p.theory }, 'th-act', 'Open'));
    if (risky) buttons.sort((a, b) => b.matches('.th-go') - a.matches('.th-go'));
    acts.replaceChildren(...buttons);
    li.querySelector('.th-stamp')?.remove();
    const made = stamp(p);
    if (made) li.querySelector('.cr-head').append(made);
  }

  const reason = why(p);
  li.append(
    h(
      'div',
      {},
      h(
        'p',
        { class: 'cr-head' },
        h('b', {}, p.kind === 'theory' ? 'Theory' : 'Reply'),
        byId.get(p.about)?.title ?? p.about,
      ),
      reason && h('p', { class: 'cr-why' }, reason),
      p.kind === 'reply' && h('p', { class: 'cr-answers' }, `Answers: ${p.answers || 'a deleted reply'}`),
      h('p', { class: 'th-words' }, p.text),
      writerLine(
        p,
        p.banned && h('span', { class: 'cr-banned' }, 'Banned'),
        p.spoiler && h('span', {}, 'has a spoiler cover'),
        p.state === 'live' && h('span', {}, many(p.votes, 'upvote', 'upvotes')),
      ),
      p.kind === 'theory' && tab !== 'todo' && timing(p),
      acts,
      tab !== 'all' && tab !== 'stamps' && button(`Everything by ${p.who}`, () => wrote(p.who), 'th-act cr-by'),
    ),
  );
  draw();
  return li;
}

const askBan = (box, who, run, back) =>
  sure(
    box,
    `${who} can’t post or vote any more, and everything they wrote goes out of sight. You can undo it under People.`,
    `Ban ${who}`,
    run,
    back,
  );

function person(p, { changed, wrote }) {
  const acts = h('div', { class: 'cr-acts' });
  const li = h('li', { class: 'cr-person' });
  const press = (work, told) => async () => {
    for (const b of acts.children) b.disabled = true;
    try {
      await work();
      p.banned = !p.banned;
      say(told);
      changed();
    } catch (err) {
      say(reasonFor(err));
    }
    draw();
    acts.querySelector('button')?.focus({ preventScroll: true });
  };
  function draw() {
    const rank = rankOf(p);
    acts.replaceChildren(
      ...[
        button('What they wrote', () => wrote(p.who)),
        p.mine
          ? null
          : p.banned
            ? button(
                'Take the ban back',
                press(() => ban(p.who, false), `${p.who} is back.`),
              )
            : button(
                'Ban',
                () =>
                  askBan(
                    acts,
                    p.who,
                    press(() => ban(p.who, true), `${p.who} is banned.`),
                    draw,
                  ),
                'th-act is-red',
              ),
      ].filter(Boolean),
    );
    li.replaceChildren(
      h(
        'div',
        { class: 'th-by' },
        h('b', {}, p.who),
        p.mine && h('span', {}, 'that’s you'),
        p.banned
          ? h('span', { class: 'cr-banned' }, 'Banned')
          : h('span', { class: `th-rank ${rank.tone}` }, rank.name),
        h('span', {}, `${many(p.theories, 'theory', 'theories')}, ${many(p.replies, 'reply', 'replies')}`),
        h('span', {}, `since ${formatDate(new Date(p.at))}`),
      ),
      acts,
    );
  }
  draw();
  return li;
}

export async function controlRoom({ link }) {
  const counts = h('p', { class: 'th-lead cr-counts', role: 'status' });
  const tabs = h('div', { class: 'th-orders', role: 'group', 'aria-label': 'What to show' });
  const lead = h('p', { class: 'cr-lead' });
  const list = h('ul', { class: 'cr-list' });
  const more = button('Show more', () => fill(list.children.length).catch(lost), 'th-go th-next');
  const lost = (err) => {
    say(reasonFor(err));
    more.disabled = false;
  };
  const search = h('input', {
    type: 'search',
    id: 'cr-find',
    placeholder: 'Nickname or words',
    value: find,
    'aria-label': 'Search nicknames and posts',
  });
  const titles = h(
    'select',
    { 'aria-label': 'Which title' },
    h('option', { value: '' }, 'Came out in the last 6 months'),
    out.map((x) => h('option', { value: x.id, selected: x.id === title }, `${x.title} (${x.year})`)),
  );

  let asked = 0;
  async function fill(skip = 0) {
    const mine = ++asked;
    const now = tab;
    for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    lead.textContent = TABS[tab][1];
    search.hidden = tab === 'todo' || tab === 'stamps';
    titles.hidden = tab !== 'stamps';
    more.disabled = true;
    const some = await (now === 'people'
      ? somePeople({ find, skip })
      : somePosts({
          want: now,
          find: now === 'all' ? find : '',
          titles: now === 'stamps' ? (title ? [title] : lately) : null,
          skip,
        }));
    if (mine !== asked) return; // something else was picked in the meantime
    if (!skip) list.replaceChildren();
    const make = now === 'people' ? person : post;
    list.append(...some.map((p) => make(p, { changed: count, link, wrote, again })));
    more.hidden = some.length < PAGE;
    more.disabled = false;
    if (!list.children.length) list.append(h('li', { class: 'th-none' }, NOTHING[now]));
  }

  async function count() {
    const n = await numbers().catch(() => null);
    if (!n) return;
    counts.textContent = `${many(n.people, 'person', 'people')}, ${many(n.theories, 'theory', 'theories')}, ${many(n.replies, 'reply', 'replies')}, ${many(n.upvotes, 'upvote', 'upvotes')}.`;
    tabs.firstChild.textContent = TABS.todo[0] + (n.todo ? ` (${n.todo})` : '');
  }
  const pick = (next) => {
    tab = next;
    fill().catch(lost);
  };
  const again = () => {
    count();
    fill().catch(lost);
  };
  function wrote(who) {
    find = search.value = who;
    pick('all');
    tabs.scrollIntoView({ block: 'center' });
  }

  for (const [key, [name]] of Object.entries(TABS)) {
    const b = button(name, () => pick(key), 'chip');
    b.dataset.tab = key;
    tabs.append(b);
  }
  let pause;
  search.addEventListener('input', () => {
    clearTimeout(pause);
    pause = setTimeout(() => {
      find = search.value.trim();
      fill().catch(lost);
    }, 300);
  });
  titles.addEventListener('change', () => {
    title = titles.value;
    fill().catch(lost);
  });

  await Promise.all([fill(), count()]);
  return {
    title: 'Control room',
    parts: [
      h(
        'div',
        { class: 'cr' },
        link({}, 'th-back', '← All theories'),
        h('h2', { tabIndex: -1 }, 'Control room'),
        counts,
        h('div', { class: 'th-bar' }, tabs, search, titles),
        lead,
        list,
        more,
        h('div', { class: 'th-account' }),
      ),
    ],
  };
}
