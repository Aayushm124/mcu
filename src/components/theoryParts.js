import { formatDate } from '../lib/utils.js';
import { rankOf } from '../lib/theories.js';

/* Small pieces for the theories and the control room. */

/** h('p', { class: 'x', onclick }, 'text', child…): false and null children are left out. */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === false || v == null) continue;
    if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k === 'class' ? 'class' : k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((k) => k || k === 0));
  return el;
}
export const button = (text, onclick, className = 'th-act') =>
  h('button', { type: 'button', className, onclick }, text);

export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
export function ago(at) {
  const minutes = Math.round((Date.now() - at) / 6e4);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${many(hours, 'hour', 'hours')} ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${many(days, 'day', 'days')} ago` : formatDate(new Date(at));
}

export function writerLine(p, ...more) {
  const rank = rankOf(p);
  return h(
    'div',
    { class: 'th-by' },
    h('b', {}, p.who),
    h('span', { class: `th-rank ${rank.tone}` }, rank.name),
    ...more,
    h('span', {}, ago(p.at)),
  );
}

/** A short message at the bottom of the window. */
export function say(text) {
  document.querySelector('.th-toast')?.remove();
  const box = h('p', { class: 'th-toast', role: 'status' }, text);
  document.body.append(box);
  setTimeout(() => box.remove(), 5000);
}

export const stamp = (t) =>
  t.verdict &&
  h(
    'span',
    { class: `th-stamp ${t.verdict === 'true' ? 'is-true' : ''}` },
    t.verdict === 'true' ? 'Came true' : 'Busted',
  );
