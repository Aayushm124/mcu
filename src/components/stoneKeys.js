/*
  Buttons cut from one slab of dark stone, with green energy in the cuts, like the Secret Wars tab.
  The energy lies in a layer below. Each piece is painted once on its own canvas, so it can move by itself.
*/
const STONES = [
  ['#1b2024', '#3a444b'],
  ['#20201f', '#474440'],
  ['#171b20', '#333d49'],
  ['#241f1b', '#4b4036'],
]; // dark side, lit side
const PAD = 18; // room around a piece for its shadow and glow
const GAP = 1.7; // half the width of a cut

const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const line = (g, points, start = true) =>
  points.forEach(([x, y], i) => (i || !start ? g.lineTo(x, y) : g.moveTo(x, y)));

function canvasFor(w, h) {
  const c = document.createElement('canvas');
  const k = Math.max(2, Math.min(3, devicePixelRatio || 1));
  c.width = w * k;
  c.height = h * k;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const g = c.getContext('2d');
  g.scale(k, k);
  return [c, g, k];
}

/** Where the slab is cut, from top to bottom: its two ends, and a crooked line between every two pieces. */
function cutsOf(edges, H) {
  const W = edges.at(-1);
  // prettier-ignore
  return edges.map((x, i) => {
    if (i === 0) return [[7, 0], [0, H * 0.3], [2, H * 0.72], [9, H]];
    if (i === edges.length - 1) return [[W - 10, 0], [W - 1, H * 0.34], [W, H * 0.7], [W - 7, H]];
    const way = i % 2 ? 1 : -1;
    return [[x + 5 * way, 0], [x - 3 * way, H * 0.36], [x + 3 * way, H * 0.6], [x - 5 * way, H]];
  });
}

const GREEN = { glow: 'rgb(14, 180, 78)', base: '#06331a', lines: ['#0c8f44', '#3dff97', '#d6ffe6'] };
const GOLD = { glow: 'rgb(226, 150, 40)', base: '#5a3a08', lines: ['#b8791b', '#ffcf6b', '#fff3d6'] };

function paintEnergy(cuts, W, H, tone) {
  const [canvas, g, k] = canvasFor(W + PAD * 2, H + PAD * 2);
  canvas.className = 'stone-light';
  g.translate(PAD, PAD);
  g.shadowColor = tone.glow;
  g.shadowBlur = 13 * k;
  g.fillStyle = tone.base;
  g.beginPath();
  line(g, cuts[0]);
  line(g, cuts.at(-1).toReversed(), false);
  g.fill();
  g.shadowBlur = 5 * k;
  g.lineJoin = 'round';
  for (const cut of cuts.slice(1, -1))
    for (const [width, colour] of [
      [5, tone.lines[0]],
      [2.2, tone.lines[1]],
      [0.9, tone.lines[2]],
    ]) {
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.beginPath();
      line(g, cut);
      g.stroke();
    }
  return canvas;
}

function paintStone(left, right, x0, w, H, i) {
  const [canvas, g, k] = canvasFor(w + PAD * 2, H + PAD * 2);
  g.translate(PAD - x0, PAD);
  const outline = () => {
    g.beginPath();
    line(g, [...left.toReversed(), ...right]);
    g.closePath();
  };
  const [dark, bright] = STONES[i % STONES.length];
  const face = g.createLinearGradient(x0, 0, x0 + Math.min(60, w), H);
  face.addColorStop(0, bright);
  face.addColorStop(0.7, dark);
  g.save();
  g.shadowColor = 'rgba(0, 0, 0, 0.8)';
  g.shadowBlur = 5 * k;
  g.shadowOffsetY = 2 * k;
  g.fillStyle = face;
  outline();
  g.fill();
  g.restore();

  outline();
  g.clip();
  // scratches, all running the same way
  const r = random(411 + i * 97);
  const way = r() * 3;
  g.lineWidth = 0.6;
  for (let n = 0; n < w * 0.9; n++) {
    const [x, y, l] = [x0 + r() * w, r() * H, 3 + r() * 16];
    g.strokeStyle = r() > 0.5 ? `rgba(255, 255, 255, ${0.03 + r() * 0.08})` : `rgba(0, 0, 0, ${0.1 + r() * 0.25})`;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(way) * l, y + Math.sin(way) * l);
    g.stroke();
  }
  // light on the upper edge, shade on the lower one
  g.lineWidth = 2.4;
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  g.beginPath();
  line(g, [right[1], right[2], right[3], left[3], left[2], left[1]]);
  g.stroke();
  g.strokeStyle = 'rgba(255, 226, 170, 0.5)';
  g.beginPath();
  line(g, [left[1], left[0], right[0], right[1]]);
  g.stroke();
  return canvas;
}

/**
 * A slab H pixels high. parts: [{ w, html, label, data }]
 * gold: gold light instead of green. stone: which kind of stone to start with.
 * A part with data becomes a button that carries it (data-…), any other part is a plain piece of stone.
 */
export function stoneKeys(H, parts, className = '', { gold = false, stone = 0 } = {}) {
  const box = document.createElement('div');
  const edges = [0];
  for (const p of parts) edges.push(edges.at(-1) + p.w);
  const W = edges.at(-1);
  const cuts = cutsOf(edges, H);
  box.className = `stone-keys ${className}`;
  box.style.width = `${W}px`;
  box.style.height = `${H}px`;
  box.append(paintEnergy(cuts, W, H, gold ? GOLD : GREEN));

  const last = parts.length - 1;
  parts.forEach((p, i) => {
    const el = document.createElement(p.data ? 'button' : 'span');
    if (p.data) {
      el.type = 'button';
      Object.assign(el.dataset, p.data);
      el.setAttribute('aria-label', p.label);
    }
    el.className = 'stone';
    el.style.left = `${edges[i]}px`;
    el.style.width = `${p.w}px`;
    // the ends pull away from the slab when they are pointed at
    el.style.setProperty('--away', `${last === 0 ? 0 : i === 0 ? -4 : i === last ? 4 : i <= last / 2 ? -1 : 1}px`);
    const left = cuts[i].map(([x, y]) => [x + (i ? GAP : 0), y]);
    const right = cuts[i + 1].map(([x, y]) => [x - (i < last ? GAP : 0), y]);
    const face = document.createElement('span');
    face.className = 'stone-face';
    face.innerHTML = p.html;
    el.append(paintStone(left, right, edges[i], p.w, H, i + stone), face);
    box.append(el);
  });
  return box;
}

const icon = (d, name) =>
  `<svg class="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="${d}"/></svg>`;
export const LEFT = icon('M20 12H5M11 5l-7 7 7 7', 'to-left');
export const RIGHT = icon('M4 12h15M13 5l7 7-7 7', 'to-right');
export const CROSS = icon('M6 6l12 12M18 6L6 18', '');
