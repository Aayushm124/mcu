/*
  The first look at a text: swear words, links and flooding. Fast and free, so the AI only sees what gets past this.
  WARNING: this file has to contain the ugly words it looks for, in English, Hinglish and Hindi.
  Words that can also be innocent (names, dog, "mc") are not in here: the AI judges those.
*/

// anywhere inside a word
// prettier-ignore
const ROOTS = [
  'fuck', 'fvck', 'nigger', 'nigga', 'faggot', 'motherf',
  'madarchod', 'maderchod', 'madarchot', 'behenchod', 'bhenchod', 'benchod', 'bhanchod', 'bahenchod', 'bhainchod',
  'chutiy', 'chutia', 'bhosdi', 'bhosad', 'gaandu', 'haramzad',
  'मादरचोद', 'भेनचोद', 'बहनचोद', 'भैंचोद', 'चूतिय', 'चुतिय', 'भोसड', 'भोसडी', 'हरामज़ाद', 'हरामजाद',
];
// only as a whole word
// prettier-ignore
const WORDS = [
  'fuk', 'fck', 'fucc', 'phuck', 'stfu',
  'shit', 'shits', 'shitty', 'bullshit', 'shithead', 'shithole', 'shitshow',
  'bitch', 'bitches', 'bitchy', 'bastard', 'bastards', 'asshole', 'assholes', 'arsehole', 'dumbass', 'dickhead',
  'cunt', 'cunts', 'twat', 'wanker', 'slut', 'sluts', 'whore', 'whores', 'retard', 'retards', 'retarded', 'kys',
  'gandu', 'gaand', 'lavda', 'lawda', 'lodu', 'jhatu', 'jhaatu', 'chodu', 'chutmarike', 'bsdk', 'bkl',
  'रंडी', 'रण्डी', 'लौड़ा', 'लौडा', 'लंड', 'लण्ड', 'गांडू', 'गाण्डू', 'गांड', 'झाटू', 'चोदू',
];
const PHRASES = ['kill yourself', 'kill your self'];

const LEET = { 4: 'a', '@': 'a', 3: 'e', 1: 'i', '!': 'i', 0: 'o', 5: 's', $: 's', 7: 't' };

/** Letters from other alphabets that look like ours: a Cyrillic "с" in the middle of a word, small capitals, boxes. */
const TWINS = new Map([
  ...[...'абвеікмнорстухѕјԁɡмпԛԝ'].map((c, i) => [c, 'abbeikmhopctyxsjdgmnqw'[i]]),
  ...[...'αβεικμνορτυχηωγ'].map((c, i) => [c, 'abeikmvoptuxnwy'[i]]),
  ...[...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡʏᴢı'].map((c, i) => [c, 'abcdefghijklmnoprstuvwyzi'[i]]),
  ...Array.from({ length: 26 }, (_, i) => [0x1f150, 0x1f170].map((from) => [from + i, 97 + i])).flatMap((two) =>
    two.map((pair) => pair.map((code) => String.fromCodePoint(code))),
  ),
]);
const untwin = (text) => [...text].map((c) => TWINS.get(c) ?? c).join('');

/** One spelling for the same text: invisible characters out, single spaces. This is also what gets saved. */
export const tidy = (text) =>
  String(text ?? '')
    .normalize('NFC')
    // zero-width characters (but not the joiners that Hindi and emoji need), writing direction tricks, control characters
    .replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff\u00ad]/g, '')
    // letters and spaces that are there but show nothing
    .replace(/[\u034f\u115f\u1160\u180e\u2800\u3164\uffa0]|[\u{e0000}-\u{e007f}]/gu, '')
    .replace(/[\p{Cc}\s]+/gu, ' ')
    // a letter with a tower of marks on it
    .replace(/(\p{M}{4})\p{M}+/gu, '$1')
    .trim();

// lower case and without Latin accents; Hindi vowel signs stay
const plain = (text) =>
  tidy(text)
    .replace(/[\u200c\u200d]/g, '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
const norm = (word) => plain(word);
const once = (word) => word.replace(/(.)\1+/gu, '$1');

const roots = ROOTS.map(norm);
const words = new Set(WORDS.map(norm));
const phrases = PHRASES.map(norm);
const rootsOnce = roots.map(once).filter((w) => w.length > 3);
const wordsOnce = new Set([...words].map(once).filter((w) => w.length > 3));

const badRoot = (w) => roots.some((r) => w.includes(r));
const badWord = (w) => words.has(w) || badRoot(w);
const badStretched = (w) =>
  /(.)\1\1/u.test(w) && (wordsOnce.has(once(w)) || rootsOnce.some((r) => once(w).includes(r)));

/** f**k and sh*t: the stars stand for letters. */
function badStarred(token) {
  const w = token.replace(/^[*#]+|[*#]+$/g, '');
  if (!/^\p{L}+[*#]+\p{L}+$/u.test(w)) return false;
  const shape = new RegExp(`^${w.replace(/[*#]+/g, (s) => `.{${s.length}}`)}$`, 'u');
  if ([...words, 'fuck', 'fucker', 'fucking', 'fucked'].some((bad) => shape.test(bad))) return true;
  // a longer word around it: at most two letters may be missing, or it could be anything
  const letters = [...w];
  const fits = (r, at) =>
    r.every((c, i) => c === letters[at + i] || /[*#]/.test(letters[at + i])) &&
    r.filter((c, i) => c === letters[at + i]).length >= r.length - 2;
  return roots.some((root) => {
    const r = [...root];
    return r.length > 4 && letters.some((_, at) => at + r.length <= letters.length && fits(r, at));
  });
}

export function hasBadWord(text) {
  const t = plain(text);
  return find(t) || (untwin(t) !== t && find(untwin(t)));
}

function find(t) {
  const flat = t.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ');
  if (phrases.some((p) => ` ${flat} `.includes(` ${p}`))) return true;
  // f u c k, f.u.c.k
  const spelled = [...t.matchAll(/(?<![\p{L}\p{M}])(?:\p{L}[\s.,*_\-|/]+){2,}\p{L}(?![\p{L}\p{M}])/gu)].map((m) =>
    m[0].replace(/[^\p{L}]/gu, ''),
  );
  if (spelled.some((w) => badWord(w))) return true;
  // chu.ti.ya
  if (t.split(/\s+/).some((w) => /\p{L}[._\-|]\p{L}/u.test(w) && badRoot(w.replace(/[._\-|]/g, '')))) return true;
  for (const token of t.split(/[\s,.;:?"'’“”()[\]{}<>/\\|_~+=-]+/u)) {
    if (!token) continue;
    if (badStarred(token)) return true;
    const letters = token.replace(/[^\p{L}\p{M}\p{N}@$!]/gu, '');
    const read = letters.replace(/!+$/, '').replace(/[4@31!05$7]/g, (c) => LEET[c]);
    if (
      [letters.replace(/[^\p{L}\p{M}]/gu, ''), /\p{L}/u.test(letters) ? read : ''].some(
        (w) => w && (badWord(w) || badStretched(w)),
      )
    )
      return true;
  }
  return false;
}

/** In a nickname the words hide between dots, numbers and other letters. And nobody may look like our team. */
const IN_NAMES = ['mcureel', 'fuck', 'nigg', 'faggot', 'hitler', 'porn', 'bitch', 'whore', 'asshole'].concat(roots);
export function hasBadName(name) {
  if (hasBadWord(name)) return true;
  const t = untwin(plain(name));
  const forms = [t, t.replace(/[4@31!05$7]/g, (c) => LEET[c])].map((x) => x.replace(/[^\p{L}\p{M}]/gu, ''));
  return forms.some(
    (f) => IN_NAMES.some((r) => f.includes(r)) || IN_NAMES.some((r) => r.length > 4 && once(f).includes(once(r))),
  );
}

/** Nobody may look like somebody who works here. "badminton" is fine. */
const TEAM =
  /^(?:the|site|real|super)?admin|admin$|^(?:the)?mod(?:erator|s|team)?$|moderator|^official|^(?:staff|owner|support|system|team)$/;
export const looksLikeTeam = (name) => {
  const t = untwin(plain(name));
  return [t, t.replace(/[4@31!05$7]/g, (c) => LEET[c])].some((x) => TEAM.test(x.replace(/[^\p{L}]/gu, '')));
};

/** 3 to 20 letters, numbers and . _ - with at least two letters, all from one alphabet: no Cyrillic "а" in "admin". */
export function goodName(name) {
  if (!/^[\p{L}\p{M}\p{N}_.-]{3,20}$/u.test(name) || !/\p{L}.*\p{L}/u.test(name)) return false;
  if (/^\p{M}|\p{M}{3}/u.test(name)) return false;
  if (/[\u0262\u026a\u0274\u0280\u028f\u0299\u029c\u029f\u1d00-\u1d7f\ua730-\ua731]/.test(name)) return false; // small capitals
  const letters = name.match(/\p{L}/gu);
  const some = (script) => letters.some((c) => script.test(c));
  const kinds = [/\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u];
  const other = letters.some((c) => !kinds.some((k) => k.test(c)));
  return kinds.filter(some).length + other === 1;
}

/** Web addresses, invitations, mail addresses and phone numbers. "He dies.In the end" and "Earth-616" are fine. */
const LINKS = [
  /https?:|www\.|\bhxxp/,
  /[\w-]+(?:\.|\s?\(dot\)\s?|\s?\[dot\]\s?)(?:com|net|org|xyz|biz)\b/,
  /\b[\w-]+\.(?:in|io|me|gg|ly|co|to|tv|ru|app|dev|info|shop|site|online|club|live|link)\/\S/,
  /\bdiscord\.gg|\bt\.me\b|\bwa\.me\b|\bbit\.ly\b|\byoutu\.be\b/,
  /[\w.+-]+@[\w-]+\.\w{2,}/,
  /\+\d[\d\s().-]{8,}\d|\b\d{10,}\b|\b\d{5}[\s-]\d{5}\b|\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b/,
  /(?:\d[\s.,-]{1,2}){9}\d/, // 9 8 7 6…
];
// Hindi numbers count as numbers, and 。 as a dot
const western = (text) =>
  text
    .replace(/[०-९]/g, (c) => c.charCodeAt(0) - 0x966)
    .replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660)
    .replace(/[。・]/g, '.');
export const hasLink = (text) => {
  const t = western(plain(text));
  return LINKS.some((l) => l.test(t));
};

/** Ten times the same letter, the same word over and over, or hardly any letters at all. */
export function isFlood(text) {
  const letters = (text.match(/[\p{L}\p{M}]/gu) ?? []).length;
  if (/(.)\1{9,}/u.test(text.replace(/\s/g, ''))) return true;
  if (text.length >= 10 && letters < text.replace(/\s/g, '').length / 3) return true;
  const list = plain(text).split(' ');
  return list.length >= 8 && new Set(list).size <= list.length / 4;
}
