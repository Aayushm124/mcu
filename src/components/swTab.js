import { $, calm, mobile } from '../lib/utils.js';

/*
  The Secret Wars tab, drawn as one slab broken into shards that green energy holds together.
    - first sight in a visit: the shards fly in and lock together
    - idle: the energy in the cracks beats slowly
    - pointer or keyboard focus on it: the shards push apart and the energy flares
    - open: they slam shut and turn gold
  The button itself is a normal <button> with real text. This only paints on top of it, so it still
  works (as plain gold text) if the canvas can't be drawn.
*/

// 'metal': dark steel shards. 'worlds': every shard has the colour of a different land.
const LOOK = 'metal';
const LOOKS = {
  metal: {
    seed: 911,
    salt: 1,
    cols: 6,
    lift: 8,
    spots: 0,
    // prettier-ignore
    mats: [['#1b2024', '#3a444b'], ['#20201f', '#474440'], ['#171b20', '#333d49'], ['#241f1b', '#4b4036'], ['#1a2320', '#38504a']],
  },
  worlds: {
    seed: 4771,
    salt: 2,
    cols: 7,
    lift: 7.5,
    spots: 9,
    // prettier-ignore
    mats: [['#3a1a16', '#8a3a26'], ['#1b2f45', '#35638c'], ['#4a3516', '#a87a30'], ['#173a2a', '#2f7a55'], ['#33203f', '#6d4488'], ['#2a2b30', '#666b78'], ['#472030', '#8f4059'], ['#3b3a26', '#7d7a4a'], ['#12353c', '#2b7884']],
  },
};

// everything is drawn in these units and scaled to the size CSS gives the button
const W = 170;
const H = 44;
const PAD = 40; // room around the button for light and flying shards (matches .sw-tab canvas in the CSS)
const WORD = 'Secret Wars';
const BEAT = 3; // seconds, the same beat as the energy in the globe
const SEEN = 'sw-tab-built';

const TAU = Math.PI * 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ---------- breaking the slab ----------

/** The part of a polygon that is closer to point a than to point b. */
function closer(poly, a, b) {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const side = (p) => (p[0] - mx) * (b[0] - a[0]) + (p[1] - my) * (b[1] - a[1]);
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const d = side(p);
    const e = side(q);
    if (d <= 0) out.push(p);
    if (d < 0 !== e < 0) out.push([p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)]);
  });
  return out;
}

/** Pull every edge of a shard inwards by g, which opens the gap between neighbours. */
function inset(poly, c, g) {
  const inward = (u, v) => {
    const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
    const x = (u[1] - v[1]) / l;
    const y = (v[0] - u[0]) / l;
    return (c[0] - u[0]) * x + (c[1] - u[1]) * y < 0 ? [-x, -y] : [x, y];
  };
  return poly.map((q, i) => {
    const m = inward(poly[(i + poly.length - 1) % poly.length], q);
    const k = inward(q, poly[(i + 1) % poly.length]);
    const l = Math.hypot(m[0] + k[0], m[1] + k[1]) || 1;
    const x = (m[0] + k[0]) / l;
    const y = (m[1] + k[1]) / l;
    const d = g / Math.max(0.45, x * m[0] + y * m[1]);
    return [q[0] + x * d, q[1] + y * d];
  });
}

// prettier-ignore
const SLAB = [[7, 0], [62, 1.5], [118, -1], [163, 1], [171, 9], [169, 36], [161, 45], [104, 43], [54, 45.5], [6, 43], [-1, 34], [1, 9]];

function breakSlab({ seed, salt, cols, lift, mats }) {
  const r = random(seed);
  const seeds = [];
  // two rows of shards whose shared crack weaves above and below the lettering, so the word stays readable
  for (let i = 0; i < cols; i++)
    for (let k = 0; k < 2; k++)
      seeds.push([
        ((i + 0.5 + (k ? 0.28 : -0.12) + (r() - 0.5) * 0.55) * W) / cols,
        (k ? 0.8 : 0.2) * H + (i % 2 ? 1 : -1) * lift + (r() - 0.5) * 3,
      ]);
  let last = -1;
  const shards = [];
  for (const s of seeds) {
    const poly = seeds.reduce((p, o) => (o === s || !p.length ? p : closer(p, s, o)), SLAB);
    if (poly.length < 3) continue;
    let m = Math.floor(r() * mats.length);
    if (m === last) m = (m + 3) % mats.length;
    last = m;
    shards.push({ poly, mat: mats[m] });
  }
  return shards.map((s, i) => {
    const q = random(1000 + i * 37 + salt * 999);
    const c = [0, 1].map((k) => s.poly.reduce((a, p) => a + p[k], 0) / s.poly.length);
    const dx = (q() - 0.5) * 0.8;
    const dy = q() - 0.5;
    const tilt = (q() - 0.5) * 0.03;
    const phase = q() * TAU;
    const ox = c[0] - W / 2;
    const oy = c[1] - H / 2;
    const l = Math.hypot(ox / 3, oy) || 1;
    const spin = q() - 0.5;
    const from = [(q() - 0.5) * 150 + ox * 0.5, (q() < 0.5 ? -1 : 1) * (46 + q() * 40), (q() - 0.5) * 4];
    return { ...s, i, c, dx, dy, tilt, phase, out: [ox / 3 / l, oy / l], spin, from, tone: q() * 100 };
  });
}

// ---------- painting (once per size) ----------

const trace = (g, poly) => {
  g.beginPath();
  poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
};

function lettering(g) {
  g.font = '22px Anton, Impact, sans-serif';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  // letter by letter: not every browser can space out canvas text
  const gap = 0.6;
  let x = W / 2 - (g.measureText(WORD).width + gap * (WORD.length - 1)) / 2;
  for (const ch of WORD) {
    g.fillText(ch, x, H / 2 + 0.8);
    x += g.measureText(ch).width + gap;
  }
}

/** A canvas that covers one shard plus a margin, already moved so slab coordinates can be used on it. */
function sheet(s, scale, margin) {
  const xs = s.poly.map((p) => p[0]);
  const ys = s.poly.map((p) => p[1]);
  const x = Math.min(...xs) - margin;
  const y = Math.min(...ys) - margin;
  const w = Math.max(...xs) + margin - x;
  const h = Math.max(...ys) + margin - y;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  g.translate(-x, -y);
  return { g, put: (to) => to.drawImage(canvas, x, y, canvas.width / scale, canvas.height / scale) };
}

function paintShard(s, scale, gold, { salt, spots }) {
  const { g, put } = sheet(s, scale, 5);
  const [cx, cy] = s.c;
  const poly = inset(s.poly, s.c, gold ? 0.12 : 0.55);

  const fill = g.createLinearGradient(cx - 14, 0, cx + 14, H);
  if (gold) {
    const bright = hash(s.tone) > 0.5;
    fill.addColorStop(0, bright ? '#ffe596' : '#f6cf70');
    fill.addColorStop(1, bright ? '#d99a2b' : '#c98a22');
  } else {
    fill.addColorStop(0, s.mat[1]);
    fill.addColorStop(0.55, s.mat[0]);
  }
  g.save();
  g.shadowColor = 'rgba(0,0,0,.7)';
  g.shadowBlur = 1.5 * scale;
  g.shadowOffsetY = 0.6 * scale;
  g.fillStyle = fill;
  trace(g, poly);
  g.fill();
  g.restore();

  g.save();
  trace(g, poly);
  g.clip();
  // scratches, running a different way on every shard
  const r = random(500 + s.i * 91 + salt * 7);
  const dir = r() * 3.14;
  g.lineWidth = 0.35;
  for (let k = 0; k < 26; k++) {
    const x = cx + (r() - 0.5) * 44;
    const y = cy + (r() - 0.5) * 36;
    const l = 3 + r() * 13;
    g.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${0.03 + r() * 0.09})` : `rgba(0,0,0,${0.1 + r() * 0.22})`;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(dir) * l, y + Math.sin(dir) * l);
    g.stroke();
  }
  for (let k = 0; k < spots; k++) {
    g.fillStyle = `rgba(${r() > 0.5 ? '255,240,210' : '0,0,0'},${0.04 + r() * 0.1})`;
    g.beginPath();
    g.ellipse(cx + (r() - 0.5) * 36, cy + (r() - 0.5) * 34, 1 + r() * 4, 0.6 + r() * 2, r() * 3, 0, TAU);
    g.fill();
  }
  // the word is painted across the whole slab, so it breaks where the slab breaks
  g.fillStyle = gold ? '#1c1206' : '#ffe2a3';
  if (!gold) {
    g.shadowColor = 'rgba(0,0,0,.95)';
    g.shadowBlur = 1.3 * scale;
    g.shadowOffsetY = 0.5 * scale;
  }
  lettering(g);
  g.restore();

  // bevel: light on the edges that face up, dark on the ones that face down
  g.lineWidth = 0.75;
  poly.forEach((a, k) => {
    const b = poly[(k + 1) % poly.length];
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) [nx, ny] = [-nx, -ny];
    const up = (-nx * 0.45 - ny * 0.9) / (Math.hypot(nx, ny) || 1);
    if (up <= 0) g.strokeStyle = `rgba(0,0,0,${0.25 - up * 0.45})`;
    else g.strokeStyle = gold ? `rgba(255,250,220,${0.3 + up * 0.6})` : `rgba(255,226,170,${0.12 + up * 0.5})`;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  });
  return put;
}

/** Soft green light around a shard. Only the shadow of a line is painted: the line itself is off the canvas. */
function paintGlow(s, scale, blur, width) {
  const { g, put } = sheet(s, scale, blur + 2);
  const away = 1000;
  g.shadowColor = 'rgb(14,180,78)';
  g.shadowBlur = blur * scale;
  g.shadowOffsetX = away * scale;
  g.lineWidth = width;
  g.lineJoin = 'round';
  g.translate(-away, 0);
  trace(g, s.poly);
  g.stroke();
  return put;
}

// ---------- the tab ----------

/** Returns { set(open) }: call it whenever the place opens or closes. */
export function initSecretWarsTab() {
  const tab = $('sw-tab');
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  const look = LOOKS[LOOK];
  const shards = breakSlab(look);
  let scale = 0; // canvas pixels per unit; 0 until the first painting
  let built = calm ? 1e9 : -1; // seconds since the shards began to fly in; -1 = still waiting
  let open = false;
  let openedAt = 0;
  let hover = false;
  let spread = 0; // 0 closed .. 1 pushed apart
  let gold = 0;
  let slam = { at: -9, power: 0 };
  let onScreen = true;
  let frame = 0;
  let last = 0;

  const flying = () => built < 0.75 + shards.length * 0.05;

  function paint() {
    const next = (tab.clientWidth / W) * Math.min(mobile ? 1.75 : 3, Math.max(1, devicePixelRatio || 1));
    if (!next || Math.abs(next - scale) < 0.01) return;
    scale = next;
    canvas.width = Math.round((W + PAD * 2) * scale);
    canvas.height = Math.round((H + PAD * 2) * scale);
    for (const s of shards) {
      s.dark = paintShard(s, scale, false, look);
      s.gold = paintShard(s, scale, true, look);
      s.wide = paintGlow(s, scale, 16, 2.4);
      s.near = paintGlow(s, scale, 5, 1.6);
    }
  }

  function draw(now) {
    const isGold = gold > 0.5;
    const hit = Math.exp(-(now - slam.at) * 5) * slam.power;
    const beatAt = now / BEAT;
    const p = beatAt % 1;
    const beat = calm ? 0 : Math.exp(-p * 6) * (1 - Math.exp(-p * 50));
    const lit = clamp((built - 0.75) / 0.6);
    const energy = (isGold ? hit * 1.2 : 0.5 + beat * 0.6 + spread * 0.7 + hit) * lit;
    const loose = 1 - gold;

    const at = shards.map((s) => {
      const k = clamp((built - s.i * 0.05) / 0.6);
      const far = Math.pow(1 - k, 3) - (k < 1 ? Math.sin(k * Math.PI) * 0.12 : 0); // overshoots a little, then locks
      const wave = calm ? 0 : Math.sin(now * 1.9 + s.phase);
      const jolt = (Math.floor(beatAt) * 5 + 3) % shards.length === s.i ? beat * 2.2 * loose : 0; // one shard slips on each beat
      const push = spread * 3.4 + jolt;
      const drift = wave * loose * (1 + spread * 2);
      const shake = calm ? 0 : spread * Math.sin(now * 31 + s.phase) * 0.18;
      return {
        x: s.dx * loose + s.out[0] * push + drift * 0.22 + shake + s.from[0] * far,
        y: s.dy * loose + s.out[1] * push * 0.95 + drift * 0.3 + s.from[1] * far,
        turn: s.tilt * loose + s.spin * spread * 0.16 + s.from[2] * far,
        seen: clamp(k * 2.5),
      };
    });

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, PAD * scale, PAD * scale);

    const each = (follow, fn) =>
      shards.forEach((s, i) => {
        g.save();
        g.translate(at[i].x * follow, at[i].y * follow);
        fn(s, i);
        g.restore();
      });

    // the energy, under the shards: soft light, a dark green bed, then a crackling bright line
    if (energy > 0.01) {
      g.globalCompositeOperation = 'lighter';
      each(0.45, (s) => {
        g.globalAlpha = clamp(energy * 0.42 + hit * 0.3);
        s.wide(g);
        g.globalAlpha = clamp(energy * 0.6);
        s.near(g);
      });
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    if (!isGold && lit > 0) {
      g.globalAlpha = lit;
      g.fillStyle = '#06351a';
      each(0.4, (s) => {
        trace(g, s.poly);
        g.fill();
      });
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter';
      g.lineWidth = 0.7 + spread * 0.6;
      const tick = calm ? 0 : Math.floor(now * 12) % 997;
      const wild = 1 + spread * 2.4;
      each(0.4, (s, i) => {
        g.beginPath();
        s.poly.forEach((a, k) => {
          const b = s.poly[(k + 1) % s.poly.length];
          g.moveTo(a[0], a[1]);
          for (let m = 1; m < 4; m++)
            g.lineTo(
              a[0] + ((b[0] - a[0]) * m) / 4 + (hash(i * 9 + k * 5 + m + tick) - 0.5) * wild,
              a[1] + ((b[1] - a[1]) * m) / 4 + (hash(i * 7 + k * 3 + m + tick + 50) - 0.5) * wild,
            );
          g.lineTo(b[0], b[1]);
        });
        g.strokeStyle = `rgba(70,255,150,${clamp(energy * (0.45 + hash(i + tick) * 0.55))})`;
        g.stroke();
      });
      g.globalCompositeOperation = 'source-over';
    }

    each(1, (s, i) => {
      g.translate(s.c[0], s.c[1]);
      g.rotate(at[i].turn);
      g.translate(-s.c[0], -s.c[1]);
      g.globalAlpha = at[i].seen;
      (isGold ? s.gold : s.dark)(g);
    });

    // sparks
    const sparks = Math.floor((spread * 26 + hit * 46) * lit);
    if (sparks && !calm) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sparks; i++) {
        const life = (now * (0.6 + hash(i) * 0.9) + hash(i * 3.3)) % 1;
        const s = shards[Math.floor(hash(i * 7.7) * shards.length)];
        const x = s.c[0] + s.out[0] * life * (16 + hit * 40) + (hash(i * 2.1) - 0.5) * 16;
        const y = s.c[1] + s.out[1] * (18 + life * (14 + hit * 24));
        g.fillStyle = `rgba(130,255,180,${(1 - life) * 0.9})`;
        g.beginPath();
        g.arc(x, y, 0.3 + hash(i * 4.4) * 0.55, 0, TAU);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
  }

  function step(ms) {
    frame = 0;
    const now = ms / 1000;
    const dt = Math.min(0.05, now - last);
    const busy = flying() || spread > 0.01 || hover || now - slam.at < 1.5 || gold % 1;
    // the idle beat is slow, so fewer frames are enough for it (especially on phones)
    if (!busy && now - last < (mobile ? 0.08 : 0.03)) return play();
    last = now;
    if (built >= 0) built += dt;

    // a tap has no hover before it, so the shards burst apart for a moment first
    const shut = open && !flying() && now - openedAt > 0.17;
    const ease = (from, to, speed) => {
      const v = from + (to - from) * (1 - Math.exp(-dt * speed));
      return Math.abs(to - v) < 0.004 ? to : v;
    };
    spread = ease(spread, (open ? !shut : hover) && !flying() ? 1 : 0, shut ? 30 : 12);
    const was = gold > 0.5;
    gold = ease(gold, shut ? 1 : 0, 26);
    if (was !== gold > 0.5) slam = { at: now, power: gold > 0.5 ? 1 : 0.5 };

    draw(now);
    // open and settled: solid gold, nothing left to move, so the globe gets the whole machine
    if (!(gold === 1 && spread === 0 && now - slam.at > 2)) play();
  }

  function play() {
    if (!scale) return;
    if (calm) {
      spread = hover && !open ? 0.45 : 0;
      gold = open ? 1 : 0;
      return draw(0);
    }
    if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(step);
  }

  const setHover = (on) => {
    hover = on;
    play();
  };
  tab.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && setHover(true));
  tab.addEventListener('pointerleave', () => setHover(false));
  tab.addEventListener('focus', () => tab.matches(':focus-visible') && setHover(true));
  tab.addEventListener('blur', () => setHover(false));
  document.addEventListener('visibilitychange', play);

  function begin() {
    canvas.setAttribute('aria-hidden', 'true');
    tab.append(canvas);
    tab.classList.add('pieced');
    paint();
    new ResizeObserver(() => {
      paint();
      play();
    }).observe(tab);
    new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      play();
    }).observe(tab);

    // the shards fly in once per visit, after the opening sequence has cleared
    let seen = calm;
    try {
      seen ||= !!sessionStorage.getItem(SEEN);
    } catch {
      // private windows can refuse storage: then it simply plays again
    }
    if (seen) {
      built = 1e9;
      return play();
    }
    const body = document.body;
    const start = () =>
      setTimeout(() => {
        built = 0;
        try {
          sessionStorage.setItem(SEEN, '1');
        } catch {
          // see above
        }
        play();
      }, 1300); // the row of tabs has faded in by then
    if (!body.classList.contains('introing')) return start();
    const waiting = new MutationObserver(() => {
      if (body.classList.contains('introing')) return;
      waiting.disconnect();
      start();
    });
    waiting.observe(body, { attributes: true, attributeFilter: ['class'] });
  }

  // the word is part of the painting, so its font has to be there first
  const font = document.fonts?.load('22px Anton') ?? Promise.resolve();
  Promise.race([font, new Promise((r) => setTimeout(r, 2500))])
    .catch(() => {})
    .then(begin);

  return {
    set(on) {
      open = on;
      openedAt = performance.now() / 1000 - (spread > 0.6 ? 1 : 0);
      play();
    },
  };
}
