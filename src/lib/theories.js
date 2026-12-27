import { DATABASE, PUBLIC_KEY, call } from './database.js';
import { forget, signedIn, token } from './session.js';

/*
  The theories in the database. The page only talks to the functions in this file.
  The rules (who may vote, how fast somebody may post…) are in the database itself: see supabase/migrations.
*/

/** Show the tab and the buttons to everybody? Until then the page only opens at its address, #theories. */
export const TAB_OPEN = false;
/** Writing goes past the checker: supabase/functions/post. false closes it for everybody. */
export const POSTING_OPEN = true;

export const LONGEST = 280;
export const PAGE = 40; // theories at a time

/** A stone turns green at the first number and gold at the second. */
export const STONE = [5, 20];
/** Upvotes in total for each rank. "Called it" is only for a theory that came true. */
export const RANKS = [
  { name: 'Rookie', from: 0 },
  { name: 'Theorist', from: 20 },
  { name: 'Mastermind', from: 100 },
];

export function rankOf({ points = 0, called_it: called = 0 }) {
  if (called) return { name: called > 1 ? `Called it ×${called}` : 'Called it', tone: 'gold' };
  const at = RANKS.findLastIndex((r) => points >= r.from);
  return { name: RANKS[at].name, tone: at === RANKS.length - 1 ? 'green' : '' };
}

const REASONS = {
  signed_out: 'Please sign in again.',
  banned: 'This account can’t post or vote any more.',
  own_post: 'You can’t upvote yourself.',
  closed: 'It is decided, so voting is over.',
  too_fast: 'That was a lot at once. Please wait a bit.',
  not_there: 'This is not there any more.',
  name_taken: 'Somebody already has this name, or one that looks just like it.',
  twice: 'You already posted exactly this.',
  come_back: 'You deleted your account today. You can join again tomorrow.',
};
/** What to tell people about an error. */
export const reasonFor = (err) => REASONS[err?.message] ?? 'That did not go through. Please try again.';

export const ask = async (name, values) => call(name, values, await token());

// ---------- people ----------

let me; // { name, points… }, null without a nickname, undefined when we have not asked yet

/** { name } of the person at this device. name is null until they have picked one. Nothing when signed out. */
export async function whoAmI() {
  if (!signedIn()) return (me = undefined);
  if (!me) me = await ask('who_am_i');
  if (!signedIn()) return (me = undefined); // the session had run out
  return me ?? { name: null };
}

/** Ask who this is again next time: something about them has changed. */
export const forgetMe = () => (me = undefined);

export function signOut() {
  forgetMe();
  forget();
}

/** Deletes the account and everything this person wrote. */
export async function deleteAccount() {
  await ask('leave');
  signOut();
}

// ---------- reading ----------

export const dated = (p) => ({ ...p, at: Date.parse(p.at) });

/** Up to 40 theories. order: 'top', 'new', 'talk' or 'stamped'. */
export const someTheories = async ({ about = null, order = 'top', skip = 0 } = {}) =>
  (await ask('read_theories', { title: about, sort: order, skip })).map(dated);

/** One theory with its replies, or nothing. */
export async function oneTheory(id) {
  if (!/^\d{1,15}$/.test(id)) return null;
  const t = await ask('read_theory', { theory: +id });
  return t && { ...dated(t), replies: t.replies.map(dated) };
}

// ---------- doing something ----------

// presses on the same stone go out one after the other, so the last one counts
const waiting = new Map();
export function upvote(kind, id, up) {
  const key = kind + id;
  const next = (waiting.get(key) ?? Promise.resolve())
    .catch(() => {})
    .then(() => ask('upvote', { kind, post: id, up }));
  waiting.set(key, next);
  return next;
}
export const report = (kind, id, reason) => ask('report', { kind, post: id, reason });
export const remove = (kind, id) => ask('remove_post', { kind, post: id });

/** Everything people write goes past the checker. Answers { state: 'live' | 'waiting' | 'rejected', reason, id }. */
async function post(values) {
  const answer = await fetch(`${DATABASE}/functions/v1/post`, {
    method: 'POST',
    headers: {
      apikey: PUBLIC_KEY,
      Authorization: `Bearer ${await token()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(values),
  });
  const body = await answer.json().catch(() => null);
  if (!answer.ok) throw new Error(body?.message);
  return body;
}
export async function pickName(name) {
  const answer = await post({ kind: 'name', name });
  forgetMe();
  return answer;
}
export const addTheory = ({ about, text, spoiler }) => post({ kind: 'theory', about, text, spoiler });
export const addReply = (theory, to, text) => post({ kind: 'reply', theory, to, text });
