import { goodName, hasBadName, hasBadWord, hasLink, isFlood, looksLikeTeam, tidy } from './words.js';
import { judge } from './judge.js';
import { TITLES } from './titles.js';

/*
  The desk where everything people write comes in: nicknames, theories and replies.
  Answers { state: 'live' | 'waiting' | 'rejected', reason, id, spoiler }.
  Nothing goes up unchecked: when no judge answers, it waits for a person.
*/
const SITES = ['https://mcu-nu.vercel.app', 'http://localhost:4300'];

const REASONS = {
  words: 'There is a swear word in it. Say it without, and it can go up.',
  link: 'No links, addresses or phone numbers, please. Say it in your own words.',
  flood: 'That looks like spam. Write it as a normal sentence.',
  rude: 'That is rude to somebody. Keep it about the story.',
  hate: 'That attacks a group of people. We don’t put that up.',
  sexual: 'That is too sexual for this site.',
  threat: 'That reads like a threat. We don’t put that up.',
  private: 'That gives away something private about a person.',
  spam: 'That looks like advertising or spam.',
};
const CARE =
  'We have not put this up. If you are having a hard time, please talk to somebody you trust, or to a helpline near you. You don’t have to carry it alone.';
const no = (reason) => ({ state: 'rejected', reason });

const LONGEST = 280;

/** env(name) reads a setting, fetcher and today can be replaced in tests. */
export function makeDesk({
  env,
  fetcher = fetch,
  today = () => new Date(),
  random = Math.random,
  log = console.error,
}) {
  const home = env('SUPABASE_URL');
  const secret = () => {
    try {
      const key = JSON.parse(env('SUPABASE_SECRET_KEYS') ?? '{}').default;
      if (key) return key;
    } catch {
      // not there: the older key does the same
    }
    return env('SUPABASE_SERVICE_ROLE_KEY');
  };

  /** Calls a function in the database with the rights of the server. */
  async function database(name, values) {
    const key = secret();
    const answer = await fetcher(`${home}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        apikey: key,
        'Content-Type': 'application/json',
        ...(key?.startsWith('eyJ') && { Authorization: `Bearer ${key}` }),
      },
      body: JSON.stringify(values),
    });
    const body = await answer.json().catch(() => null);
    if (!answer.ok) throw Object.assign(new Error(body?.message ?? `database ${answer.status}`), { known: true });
    return body;
  }

  /** The id of the person behind the request, checked by the sign-in service itself. */
  async function personOf(request) {
    const pass = request.headers.get('authorization');
    if (!/^Bearer \S+$/i.test(pass ?? '')) return null;
    const answer = await fetcher(`${home}/auth/v1/user`, { headers: { apikey: secret(), Authorization: pass } });
    return answer.ok ? ((await answer.json())?.id ?? null) : null;
  }

  const ask = (facts) => judge({ ...facts, today: today().toISOString().slice(0, 10) }, { env, fetcher, log });

  async function name(person, { name: wish }) {
    const text = tidy(String(wish ?? '').normalize('NFKC')); // fancy letters become normal ones
    if (!goodName(text)) return no('Use 3 to 20 letters or numbers, without spaces, from one alphabet.');
    await database('start_post', { person, kind: 'name' });
    if (hasBadName(text)) return no('That name is not okay here. Try another one.');
    if (looksLikeTeam(text)) return no('That looks like our team. Try another one.');
    // a name can't wait: without one nobody can do anything. So there is always one that needs no check
    const plain = /^Variant_\d{3,6}$/.test(text);
    const found = plain ? { verdict: 'ok' } : await ask({ kind: 'nickname', text });
    if (!found)
      return no(
        `The checker is very busy. Try again later, or take a name like Variant_${1000 + Math.floor(random() * 99000)}.`,
      );
    if (found.verdict !== 'ok')
      return no(
        found.why === 'impersonation'
          ? 'That looks like somebody famous, or like our team. Try another one.'
          : 'That name is not okay here. Try another one.',
      );
    await database('save_name', { person, name: text });
    return { state: 'live' };
  }

  /** What to do with a theory or a reply. doubt: why it waits, only for the control room. */
  async function look(text, facts) {
    if (hasBadWord(text)) return no(REASONS.words);
    if (hasLink(text)) return no(REASONS.link);
    if (isFlood(text)) return no(REASONS.flood);
    const found = await ask({ ...facts, text });
    if (found?.verdict === 'no') return no(REASONS[found.why] ?? REASONS.rude);
    const live = found?.verdict === 'ok';
    return {
      state: live ? 'live' : 'waiting',
      spoiler: !!found?.spoils,
      doubt: live ? null : (found?.why ?? 'nobody'),
      ...(found?.why === 'care' && { reason: CARE }),
    };
  }

  async function theory(person, { about, text: raw, spoiler }) {
    const text = tidy(raw);
    const released = Object.hasOwn(TITLES, about) ? TITLES[about] : null;
    if (!released) return no('Which movie or series is it about?');
    if (text.length < 10) return no('That is very short. Tell us a bit more.');
    if (text.length > LONGEST) return no(`That is too long. ${LONGEST} characters at most.`);
    await database('start_post', { person, kind: 'theory' });
    const { doubt, ...found } = await look(text, { kind: 'theory', title: about, released });
    if (found.state === 'rejected') return found;
    const covered = spoiler === true || found.spoiler;
    const id = await database('save_theory', {
      person,
      about,
      text,
      spoiler: covered,
      state: found.state,
      doubt,
    });
    return { ...found, spoiler: covered, id };
  }

  async function reply(person, { theory: under, to = null, text: raw }) {
    const text = tidy(raw);
    if (!Number.isSafeInteger(under) || !(to === null || Number.isSafeInteger(to))) throw new Error('strange request');
    if (!text) return no('Write something first.');
    if (text.length > LONGEST) return no(`That is too long. ${LONGEST} characters at most.`);
    await database('start_post', { person, kind: 'reply' });
    const thread = await database('read_theory', { theory: under });
    const above = to === null ? thread : thread?.replies.find((r) => r.id === to && !r.gone);
    if (!above) throw Object.assign(new Error('not_there'), { known: true });
    const { doubt, ...found } = await look(text, {
      kind: 'reply',
      title: thread.about,
      released: TITLES[thread.about] ?? null,
      answers: above.text,
    });
    if (found.state === 'rejected') return found;
    const id = await database('save_reply', {
      person,
      theory: under,
      parent: to,
      text,
      state: found.state,
      spoiler: found.spoiler,
      doubt,
    });
    return { ...found, id };
  }

  const kinds = { name, theory, reply };

  return async function desk(request) {
    const from = request.headers.get('origin');
    const headers = {
      'Content-Type': 'application/json',
      Vary: 'Origin',
      ...(SITES.includes(from) && {
        'Access-Control-Allow-Origin': from,
        'Access-Control-Allow-Headers': 'apikey, authorization, content-type',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Max-Age': '86400',
      }),
    };
    const say = (status, body) => new Response(body && JSON.stringify(body), { status, headers });
    if (request.method === 'OPTIONS') return say(204);
    if (request.method !== 'POST') return say(405, { message: 'post_only' });
    try {
      const raw = await request.text();
      if (raw.length > 5000) return say(413, { message: 'too_long' });
      const body = JSON.parse(raw);
      if (!Object.hasOwn(kinds, body?.kind)) return say(400, { message: 'strange request' });
      const person = await personOf(request);
      if (!person) return say(401, { message: 'signed_out' });
      return say(200, await kinds[body.kind](person, body));
    } catch (err) {
      // the known ones (too_fast, banned, come_back, twice, not_there, name_taken) are explained on the site
      if (!err.known) log('Desk:', err.message);
      return say(err.known ? 400 : 500, { message: err.known ? err.message : 'went_wrong' });
    }
  };
}
