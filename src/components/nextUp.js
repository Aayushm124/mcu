import { $, esc, daysUntil } from '../lib/utils.js';
import { nextRelease } from '../lib/data.js';

/** The "Next up" countdown card in the hero. */
export function renderNextUp() {
  const btn = $('next');
  const up = nextRelease();
  if (!up) {
    btn.hidden = true;
    return;
  }
  const d = daysUntil(up.date);
  const when = !up.exact ? 'Exact date to come' : d === 0 ? 'Out today' : `In ${d} day${d > 1 ? 's' : ''}`;
  btn.dataset.i = up.x.i;
  btn.innerHTML = `
    <small>Next up · ${up.text}</small>
    <strong>${esc(up.x.title)}</strong>
    <small>${up.label ? `${up.label} · ` : ''}${when}</small>`;
}
