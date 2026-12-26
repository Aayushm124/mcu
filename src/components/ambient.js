import anime from 'animejs/lib/anime.es.js';
import { calm, mobile } from '../lib/utils.js';

/** Slowly sway the two background spotlight beams. */
export function initAmbient() {
  if (calm || mobile) return;
  document.querySelectorAll('.beam').forEach((beam, k) =>
    anime({
      targets: beam,
      rotate: k ? [18, -14] : [-16, 14],
      duration: k ? 9000 : 7000,
      direction: 'alternate',
      loop: true,
      easing: 'easeInOutSine',
    }),
  );
}
