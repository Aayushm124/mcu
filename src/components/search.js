import { $, esc, plain } from '../lib/utils.js';
import { CHARACTERS, pool } from '../lib/data.js';
import { state } from '../lib/state.js';
import { placeHits, resetPile } from './pile.js';

const MAX_HITS = 9;

/**
 * Characters whose name (or another name they go by) fits the query.
 * An exact name wins outright, so "Thor" does not also bring in "Mighty Thor".
 */
function findCharacters(q) {
  const exact = CHARACTERS.filter((c) => c.names.includes(q));
  if (exact.length || q.length < 3) return exact;
  const words = q.split(' ');
  return CHARACTERS.filter((c) =>
    c.names.some((n) => {
      const parts = n.split(' ');
      return words.every((w) => parts.some((p) => p.startsWith(w)));
    }),
  );
}

/** Rank a title against the query: title matches beat characters, which beat cast/director matches. */
function score(x, q, characters) {
  const t = x.plain;
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.split(' ').some((w) => w.startsWith(q))) return 60;
  if (t.includes(q)) return 50;
  if (characters.some((c) => c.titles.has(x))) return 40;
  const words = q.split(' ');
  if (words.every((w) => x.key.includes(w))) return 30;
  return 0;
}

export function runSearch() {
  const raw = $('q').value.trim();
  const q = plain(raw);
  const cloud = $('cloud');
  const lead = $('lead');
  $('sbox').classList.toggle('has', !!raw);
  resetPile();

  if (!q) {
    cloud.classList.remove('searching');
    state.hits = [];
    lead.innerHTML = '';
    return;
  }

  const characters = findCharacters(q);
  const found = pool(state.type)
    .map((x) => ({ x, s: score(x, q, characters) }))
    .filter((o) => o.s)
    .sort((a, b) => b.s - a.s || a.x.date - b.x.date);
  state.hits = found.slice(0, MAX_HITS).map((o) => o.x);
  cloud.classList.add('searching');

  if (!state.hits.length) {
    lead.innerHTML = `Nothing matches “${esc(raw)}”. Try a hero like <b>Thor</b>, an actor like <b>Zendaya</b>, or a director like <b>Gunn</b>.`;
    return;
  }
  const n = found.length;
  const more = n > MAX_HITS ? `, showing ${MAX_HITS}` : '';
  lead.innerHTML = `<b>${n}</b> match${n > 1 ? 'es' : ''} for “${esc(raw)}”${more}. Press Enter to open <b>${esc(state.hits[0].title)}</b>.`;
  placeHits();
}

export function clearSearch() {
  $('q').value = '';
  runSearch();
}

export function initSearch({ onOpen }) {
  const input = $('q');
  input.addEventListener('input', runSearch);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && state.hits[0]) {
      e.preventDefault();
      onOpen(state.hits[0].i);
    }
    if (e.key === 'Escape') clearSearch();
  });
  $('clr').addEventListener('click', (e) => {
    e.preventDefault();
    clearSearch();
    input.focus();
  });
  document.addEventListener('keydown', (e) => {
    const dialogOpen = $('dlg').open || document.body.classList.contains('pathing');
    if (e.key === '/' && document.activeElement !== input && !dialogOpen) {
      e.preventDefault();
      input.focus();
    }
    if (e.key === 'Escape' && !dialogOpen && input.value) clearSearch();
  });
}
