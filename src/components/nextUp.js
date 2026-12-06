import { $, esc, formatDate, daysUntil } from '../lib/utils.js';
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
  btn.dataset.i = up.i;
  btn.innerHTML = `
    <small>Next up · ${formatDate(up.date)}</small>
    <strong>${esc(up.title)}</strong>
    <small>${d === 0 ? 'Out today' : `In ${d} day${d > 1 ? 's' : ''}`}</small>`;
}
