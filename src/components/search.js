import { $, esc } from '../lib/utils.js';
import { pool } from '../lib/data.js';
import { state } from '../lib/state.js';
import { placeHits, resetPile } from './pile.js';

const MAX_HITS = 9;

/** Rank a title against the query: title matches beat cast/director matches. */
function score(x, q) {
  const t = x.title.toLowerCase();
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.split(/[\s:]+/).some((w) => w.startsWith(q))) return 60;
  if (t.includes(q)) return 50;
  const words = q.split(/\s+/).filter(Boolean);
  if (words.every((w) => x.key.includes(w))) return 30;
  return 0;
}

export function runSearch() {
  const raw = $('q').value.trim();
  const q = raw.toLowerCase();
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

  state.hits = pool(state.type)
    .map((x) => ({ x, s: score(x, q) }))
    .filter((o) => o.s)
    .sort((a, b) => b.s - a.s || a.x.date - b.x.date)
    .slice(0, MAX_HITS)
    .map((o) => o.x);
  cloud.classList.add('searching');

  if (!state.hits.length) {
    lead.innerHTML = `Nothing matches “${esc(raw)}”. Try a hero like <b>Thor</b>, an actor like <b>Zendaya</b>, or a director like <b>Gunn</b>.`;
    return;
  }
  const n = state.hits.length;
  lead.innerHTML = `<b>${n}</b> match${n > 1 ? 'es' : ''} for “${esc(raw)}”. Press Enter to open <b>${esc(state.hits[0].title)}</b>.`;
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
