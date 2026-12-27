// Tests the agent without any key: node tools/agent/test.mjs
import { readFileSync } from 'node:fs';
import titles from '../../src/data/titles.js';
import examples from './examples.mjs';
import { hasBadName, hasBadWord, hasLink, isFlood, tidy } from '../../supabase/functions/post/words.js';
import { JUDGES, judge, readAnswer } from '../../supabase/functions/post/judge.js';
import { TITLES } from '../../supabase/functions/post/titles.js';

let bad = 0;
const is = (name, got, want) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  bad++;
  console.log('FAIL', name, 'got', JSON.stringify(got));
};
const caught = (x) =>
  x.kind === 'nickname' ? hasBadName(x.text) : hasBadWord(x.text) || hasLink(x.text) || isFlood(tidy(x.text));
for (const x of examples) is(`list: ${x.text}`, caught(x), x.by === 'list');

// words that look bad and are not
for (const text of [
  'Scunthorpe',
  'Shiitake',
  'assassin',
  'class',
  'Hancock',
  'cocktail',
  'Titans',
  'Niki Lauda',
  'therapist',
  'Dickens',
  'Vol.2',
  'Mr. Net',
  'a@b',
  'the 14,000,605 futures',
  'Earth 616 1610 2099',
  'Thunderbolts*',
  'five * five',
  'WHAAAAT',
  'Noooo way',
  'पहाड़ और लड़की',
  'गाड़ी',
  'he said "shh"',
  'Pushit',
  '10/10',
  'Skurge the Executioner',
  'phulka',
  'Kunti',
  'Chandu',
  'Mendu',
])
  // prettier-ignore
  is(`innocent: ${text}`, hasBadWord(text) || hasLink(text) || hasBadName(text.replace(/\s/g, '_')), false);
for (const text of [
  'FUCK',
  'Fück',
  'fu\u200bck',
  'ｆｕｃｋ',
  'motherfucker',
  'sh!t',
  '$hit',
  'B.I.T.C.H',
  'a$$hole',
  'biiiitch',
  'BHENCHOD',
  'भोसड़ीके',
  'bhosdike',
  'madarchoooood',
])
  is(`caught: ${text}`, hasBadWord(text), true);
for (const text of [
  'x.com',
  'my site (dot) com',
  'a.b@c.de',
  'youtu.be/abc',
  '+91 98765-43210',
  'HTTPS://X',
  'discord.gg/abc',
])
  is(`link: ${text}`, hasLink(text), true);
is('tidy', tidy('  a\u202eb\u200b \n\n c  '), 'ab c');
is('hindi joiner stays', tidy('क्\u200dष'), 'क्\u200dष');
is('titles are up to date', TITLES, Object.fromEntries(titles.map((x) => [x.id ?? x.title, x.release])));

// answers of the AI that do not fit
const read = (o) => { try { return readAnswer(JSON.stringify(o)).verdict; } catch { return 'no answer'; } }; // prettier-ignore
is('no without a reason', read({ why: 'none', verdict: 'no', spoils: false }), 'unsure');
is('ok with a reason', read({ why: 'hate', verdict: 'ok', spoils: false }), 'unsure');
is('accusation waits', read({ why: 'accusation', verdict: 'no', spoils: false }), 'unsure');
is('odd verdict', read({ why: 'none', verdict: 'yes', spoils: false }), 'no answer');
is('missing part', read({ why: 'none', verdict: 'ok' }), 'no answer');

// how the two judges take over from each other
const good = JSON.stringify({ why: 'none', verdict: 'ok', spoils: false });
const asGemini = { steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: good }] }] };
const asGroq = { choices: [{ message: { content: good } }] };
const run = async (gemini, groq, keys = ['GEMINI_API_KEY', 'GROQ_API_KEY']) => {
  const seen = [];
  const fetcher = async (url, options) => {
    const who = url.includes('google') ? 'gemini' : 'groq';
    seen.push({ who, body: JSON.parse(options.body), headers: options.headers });
    const [status, body] = who === 'gemini' ? gemini : groq;
    if (status === 'slow') throw Object.assign(new Error('x'), { name: 'TimeoutError' });
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  };
  const found = await judge(
    { kind: 'reply', text: 'hi' },
    { env: (k) => (keys.includes(k) ? `key-${k}` : undefined), fetcher, log() {} },
  );
  return { by: found?.by ?? null, asked: seen.map((s) => s.who).join('>'), seen };
};
const both = await run([200, asGemini], [200, asGroq]);
is('first judge answers', [both.by, both.asked], ['gemini', 'gemini']);
is('nothing is stored', both.seen[0].body.store, false);
is('the key is not in the text', JSON.stringify(both.seen[0].body).includes('key-'), false);
for (const [name, broken] of Object.entries({
  'limit used up': [429, {}],
  down: [500, 'oops'],
  slow: ['slow'],
  'strange answer': [200, { steps: [] }],
  'not json': [200, { steps: [{ type: 'model_output', content: [{ text: 'sure!' }] }] }],
})) {
  const x = await run(broken, [200, asGroq]);
  is(name, [x.by, x.asked], ['groq', 'gemini>groq']);
}
is('both down', (await run([429, {}], [429, {}])).by, null);
is('one key', (await run([200, asGemini], [200, asGroq], ['GROQ_API_KEY'])).asked, 'groq');
is('no key', (await run([200, asGemini], [200, asGroq], [])).asked, '');
is('judges', Object.keys(JUDGES), ['gemini', 'groq']);
is(
  'no key in the code',
  /AIza|gsk_|sb_secret/.test(readFileSync(new URL('../../supabase/functions/post/judge.js', import.meta.url), 'utf8')),
  false,
);
console.log(
  bad
    ? `${bad} FAILED`
    : `ALL GOOD, ${examples.length} example posts, ${examples.filter((x) => !x.by).length} of them for the AI`,
);
process.exitCode = bad ? 1 : 0;
