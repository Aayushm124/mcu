import { heavy } from '../lib/heavy.js';
import { calm } from '../lib/utils.js';
import { createShards } from './shards.js';

/*
  The Secret Wars opening, played over the whole window the first time the place is opened:
    1. worlds float in the dark, their voices out of step, while green cracks spread between them
    2. silence: every world goes out
    3. "has collapsed": the cracks blaze, then everything, words included, falls into one point
    4. black, with one green spark left. It beats until the globe is ready
    5. the globe is put together around the spark (assembly.js), under this window's Skip and Mute buttons
  All worlds are painted by code, once, into textures. After that each frame is only two passes on the graphics card:
  one puts the picture together, one bends it. The sound is in public/audio.
*/

// moments in the recording, in seconds
const T = { voices: 0.3, silence: 2.53, has: 3.33, fall: 3.765, point: 4.877, ready: 5.45 };

// Everything is laid out in units: a wide window shows 1280 x 720 of them, an upright one 720 x 1280.
// The painted sheet is much larger, so no edge is seen when it shrinks.
const VIEW = [1280, 720];
const SHEET = [1800, 1500];

// x, y (from the middle), radius, palette, banded like a gas giant
// prettier-ignore
const WORLDS = [
  [-440, -120, 92, 0, 0], [-215, 196, 60, 1, 0], [318, -196, 74, 2, 1], [470, 86, 104, 3, 1], [186, 232, 44, 4, 0],
  [-330, -272, 34, 5, 0], [-558, 176, 50, 6, 1], [60, -262, 30, 7, 0], [575, -196, 30, 1, 0], [-90, -196, 22, 3, 0],
  [356, 292, 28, 6, 0], [-392, 300, 24, 4, 1], [-780, -40, 64, 2, 1], [790, 60, 58, 4, 0], [-700, -330, 40, 3, 0],
  [720, 330, 52, 6, 1], [-120, 430, 56, 7, 1], [210, -440, 60, 0, 0], [-420, -480, 44, 1, 1], [520, -420, 36, 5, 0],
  [-600, 440, 46, 3, 1], [480, 470, 48, 2, 0],
];
// deep, middle, bright, second middle
// prettier-ignore
const PALETTES = [
  [8, 24, 52, 36, 110, 170, 206, 224, 226, 60, 120, 70], [40, 10, 6, 170, 58, 24, 255, 170, 80, 90, 24, 14],
  [30, 12, 44, 120, 60, 170, 230, 180, 240, 60, 30, 110], [42, 30, 14, 176, 132, 66, 240, 214, 160, 120, 80, 40],
  [6, 34, 30, 30, 140, 110, 190, 240, 200, 14, 70, 70], [28, 30, 36, 110, 118, 132, 222, 228, 236, 60, 64, 76],
  [44, 8, 24, 176, 40, 84, 255, 180, 180, 90, 16, 50], [10, 16, 40, 56, 70, 170, 170, 190, 255, 30, 34, 96],
].map((p) => p.map((v) => v / 255));

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ---------- shaders ----------

const NOISE = `precision highp float;
  float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + vec3(3.0, 7.0, 1.0); a *= 0.5; }
    return s;
  }`;

// a rectangle of the target, in 0..1 with y pointing down
const QUAD = `attribute vec2 a; uniform vec4 box; varying vec2 q;
  void main() { q = a; gl_Position = vec4((box.xy + a * box.zw) * 2.0 - 1.0, 0.0, 1.0); }`;

const NEBULA = `${NOISE} varying vec2 q;
  void main() {
    vec2 p = q * vec2(5.3, 3.0);
    float k = pow(clamp((fbm(vec3(p.x, p.y + fbm(vec3(p * 1.5, 3.0)) * 1.6, 1.0)) - 0.38) * 2.4, 0.0, 1.0), 1.6);
    float b = fbm(vec3(p.x * 0.75 + 9.0, p.y * 0.75, 5.0));
    gl_FragColor = vec4(k * vec3(26.0 + 60.0 * b, 20.0 + 34.0 * (1.0 - b), 58.0 + 44.0 * b) / 255.0, 1.0);
  }`;

// One world, with the light around it. The light has no alpha, so it only adds to what is behind.
const WORLD = `${NOISE} varying vec2 q; uniform vec3 deep, mid, bright, other; uniform float seed, bands, turn, px;
  void main() {
    vec2 p = (q - 0.5) * 4.0; // the world itself has radius 1
    float d = length(p), z = sqrt(max(0.0, 1.0 - d * d)), solid = clamp((1.0 - d) * px + 0.5, 0.0, 1.0);
    vec3 c = vec3(0.0);
    if (solid > 0.0) {
      vec2 r = vec2(p.x * cos(turn) - p.y * sin(turn), p.y * cos(turn) + p.x * sin(turn));
      float n = bands > 0.5
        ? fbm(vec3(r.x * 1.2 + seed, r.y * 6.0 + fbm(vec3(r.x * 2.0 + seed, r.y * 3.0, z * 2.0)) * 2.2, z * 1.2))
        : fbm(vec3(r.x * 2.1 + seed, r.y * 2.1 + fbm(vec3(r.x * 3.0, r.y * 3.0 + seed, z * 3.0)) * 1.2, z * 2.1));
      float grain = fbm(vec3(r.x * 7.0 + seed, r.y * 7.0, z * 7.0));
      n = clamp((n - 0.26) * 2.1, 0.0, 1.0);
      c = n < 0.45 ? mix(deep, mid, n / 0.45) : n < 0.75 ? mix(mid, other, (n - 0.45) / 0.3) : mix(other, bright, (n - 0.75) / 0.25);
      float lit = max(0.0, dot(vec3(p, z), vec3(-0.55, -0.6, 0.58)));
      c = c * (0.045 + lit * 1.25) * (0.72 + grain * 0.56) + bright * pow(1.0 - z, 3.0) * 0.55 * (0.25 + lit);
    }
    float air = 0.24 * clamp((1.75 - d) / 0.95, 0.0, 1.0);
    gl_FragColor = vec4(c * solid + bright * air * (1.0 - solid), solid);
  }`;

// Pass 1: the whole sheet as it looks at this moment
const PICTURE = `precision highp float; varying vec2 q; uniform vec2 sheet, jolt;
  uniform sampler2D nebula, stars, worlds, cracks, splits, words; uniform vec4 text; uniform vec2 say;
  uniform float shown, life, glow, wake, reach, power, near, drift;
  void main() {
    vec2 p = (q - 0.5) * sheet, s = p / near, w = (p - jolt) / (near * drift);
    vec3 c = texture2D(nebula, q).rgb * (0.35 + 0.65 * life) + texture2D(stars, s / sheet + 0.5).rgb * (0.3 + 0.7 * life);
    c += texture2D(cracks, s / sheet + 0.5).rgb * power * (1.0 - smoothstep(reach * 0.86, reach + 0.01, length(s)));
    vec4 o = texture2D(worlds, w / sheet + 0.5);
    c = c * (1.0 - o.a) + o.rgb * (0.2 + 0.8 * (glow + wake * 0.35));
    c += texture2D(splits, w / sheet + 0.5).rgb * power * 1.1 * clamp((reach - length(w)) / 220.0, 0.0, 1.0);
    c *= shown;
    vec2 t = (p - text.xy) / text.zw + 0.5;
    if (say.x + say.y > 0.0 && t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) {
      vec2 dark = texture2D(words, vec2(t.x, 0.5 + t.y * 0.5)).rg * say, ink = texture2D(words, vec2(t.x, t.y * 0.5)).rg * say;
      c = mix(c * (1.0 - 0.9 * max(dark.x, dark.y)), vec3(0.965, 0.945, 0.91), max(ink.x, ink.y));
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

// Pass 2: the window looks at the sheet through a lens that pulls everything into the middle
const LENS = (taps) => `precision highp float;
  uniform sampler2D picture, words; uniform vec2 size, middle, sheet, ember; uniform vec4 text; uniform vec2 say;
  uniform float unit, p, before, core, spark, time;
  float h(vec2 q) { return fract(sin(dot(q, vec2(12.98, 78.2))) * 43758.5); }
  // how far from the middle something started if it is d away now
  float started(float d, float p) { return d * exp(-log(1.0 - min(p, 0.98)) * (1.0 + 0.3 / (d + 0.3))); }
  void main() {
    vec2 f = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), v = (f - middle) / unit, n = normalize(v + 1e-5);
    float d = length(v) / 720.0;
    vec3 c = vec3(0.0);
    if (p < 0.0005) {
      c = texture2D(picture, v / sheet + 0.5).rgb;
      vec2 t = (v - text.xy) / text.zw + 0.5;
      if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) {
        vec2 dark = texture2D(words, vec2(t.x, 0.5 + t.y * 0.5)).rg * say, ink = texture2D(words, vec2(t.x, t.y * 0.5)).rg * say;
        c = mix(c * (1.0 - 0.9 * max(dark.x, dark.y)), vec3(0.965, 0.945, 0.91), max(ink.x, ink.y));
      }
    } else if (p < 0.9995) {
      // several moments between the last frame and this one: real motion blur along the fall
      float j = h(f);
      for (int i = 0; i < ${taps}; i++) {
        float m = mix(before, p, (float(i) + j) / ${taps}.0), r = started(d, m);
        if (r > 1.35) continue;
        float w = m * m * 1.5 / (r + 0.35), a = sin(w), b = cos(w);
        vec2 z = mat2(b, a, -a, b) * n * r * 720.0 / sheet;
        float g = atan(z.y, z.x);
        float edge = mix(1.0, smoothstep(1.0, 0.72, length(z) * 2.0 + 0.07 * sin(g * 5.0) + 0.05 * sin(g * 11.0 + 2.0)), smoothstep(0.0, 0.06, m));
        float split = 0.018 * m;
        c += vec3(texture2D(picture, z * (1.0 - split) + 0.5).r, texture2D(picture, z + 0.5).g, texture2D(picture, z * (1.0 + split) + 0.5).b) * edge * (1.0 + m * 2.6);
      }
      c /= ${taps}.0;
      float a = atan(v.y, v.x);
      float ray = pow(0.5 + 0.5 * sin(a * 23.0 + h(vec2(floor(a * 9.0), 1.0)) * 9.0), 6.0) * 0.6 + pow(0.5 + 0.5 * sin(a * 61.0 + 4.0), 10.0) * 0.5;
      float run = fract(log(d + 0.02) * 1.1 + time * 5.0 + h(vec2(floor(a * 30.0), 3.0)));
      c += vec3(0.1, 0.75, 0.36) * ray * smoothstep(0.0, 0.35, run) * smoothstep(1.0, 0.6, run) * p * (1.0 - p) * 1.7 * smoothstep(0.0, 0.12, d) * smoothstep(1.05, 0.2, d);
    }
    c += (vec3(0.75, 1.0, 0.85) * 0.0009 / (d * d + 0.0006) + vec3(0.05, 0.6, 0.26) * 0.012 / (d + 0.02)) * core;
    float e = length(f - ember) / unit / 720.0;
    c += (vec3(0.8, 1.0, 0.88) * 0.00003 / (e * e + 0.00003) + vec3(0.04, 0.5, 0.2) * 0.0035 / (e + 0.012)) * spark;
    c = mix(c, 1.0 - exp(-c * 1.7), max(smoothstep(0.0, 0.12, p), step(0.0001, spark)));
    gl_FragColor = vec4(c + (h(f + fract(time)) - 0.5) / 200.0, 1.0); // a little grain hides banding in the dark
  }`;

// ---------- cracks (drawn once with the 2D canvas) ----------

/** Lines of light on black: a wide soft glow, a green body and a thin bright core. */
function glowing(g, trace) {
  g.lineJoin = 'miter';
  for (const [width, line, blur, shadow] of [
    [1.1, 'rgba(16,150,70,.5)', 34, 'rgb(10,170,74)'],
    [1, 'rgba(40,220,110,.7)', 12, 'rgb(24,220,100)'],
    [0.62, 'rgb(200,255,220)', 3, 'rgb(90,255,160)'],
  ]) {
    g.strokeStyle = line;
    g.shadowColor = shadow;
    trace(width, blur);
  }
}

function drawCracks(g, k, upright) {
  let seed = 5;
  const r = () => hash(seed++);
  const lines = [];
  const grow = (x, y, dir, length, width, depth) => {
    const points = [[x, y]];
    for (let run = 0; run < length;) {
      const a = dir + (r() - 0.5) * 1.9;
      const step = 14 + r() * 30;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step * 0.85;
      run += step;
      points.push([x, y]);
      if (depth < 2 && r() > 0.78)
        grow(
          x,
          y,
          dir + (r() > 0.5 ? 1 : -1) * (0.55 + r() * 0.5),
          length * (0.2 + r() * 0.3),
          width * 0.55,
          depth + 1,
        );
    }
    lines.push({ points, width });
  };
  for (let i = 0; i < 11; i++) grow(0, 0, (i / 11) * Math.PI * 2 + 0.25, 560 + r() * 330, 2.6, 0);
  glowing(g, (w, blur) => {
    g.shadowBlur = blur * k;
    for (const l of lines) {
      g.lineWidth = l.width * w;
      g.beginPath();
      l.points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...(upright ? [y, x] : [x, y])));
      g.stroke();
    }
  });
}

/** The cracks on the worlds themselves. */
function drawSplits(g, k, worlds) {
  worlds.forEach(([X, Y, R], n) => {
    const s = n * 13 + 5;
    const path = new Path2D();
    for (let i = 0; i < 5; i++) {
      let seed = s * 31 + i * 97;
      const r = () => hash(seed++);
      const dir = (i / 5) * Math.PI * 2 + hash(s + i);
      let x = X + (hash(s) - 0.5) * R * 0.5;
      let y = Y + (hash(s + 1) - 0.5) * R * 0.5;
      path.moveTo(x, y);
      for (let run = 0; run < R * 1.3;) {
        const step = R * 0.24 * (0.5 + r());
        const a = dir + (r() - 0.5) * 1.9;
        x += Math.cos(a) * step;
        y += Math.sin(a) * step;
        run += step;
        path.lineTo(x, y);
      }
    }
    g.save();
    g.beginPath();
    g.arc(X, Y, R, 0, Math.PI * 2);
    g.clip();
    glowing(g, (w, blur) => {
      g.shadowBlur = blur * k * (R / 90);
      g.lineWidth = Math.max(0.9, R * 0.035) * w;
      g.stroke(path);
    });
    g.restore();
  });
}

function drawStars(g, [w, h]) {
  for (let i = 0; i < 1300; i++) {
    const size = 0.4 + hash(i + 0.71) ** 5 * 1.7;
    g.fillStyle = `rgba(223,232,245,${0.25 + hash(i + 0.13) * 0.75})`;
    g.fillRect((hash(i) - 0.5) * w, (hash(i + 0.37) - 0.5) * h, size, size);
  }
}

/** The two lines of text. Red holds the first, green the second; the lower half holds their soft shadows. */
const TEXT = [640, 230];
function drawWords(k) {
  const c = canvasOf(Math.round(TEXT[0] * k), Math.round(TEXT[1] * 2 * k));
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.scale(k, k);
  g.globalCompositeOperation = 'lighter';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [line, y, size, colour] of [
    ['The multiverse', TEXT[1] / 2 - 44, 66, '#f00'],
    ['has collapsed', TEXT[1] / 2 + 44, 88, '#0f0'],
  ]) {
    g.font = `${size}px Anton, Impact, sans-serif`;
    g.fillStyle = g.shadowColor = colour;
    g.shadowBlur = 0;
    g.fillText(line, TEXT[0] / 2, y);
    // only the shadow lands on the canvas: the letters themselves are drawn far outside it
    g.shadowBlur = 26 * k;
    g.shadowOffsetX = 4000 * k;
    g.fillText(line, TEXT[0] / 2 - 4000, y + TEXT[1]);
    g.fillText(line, TEXT[0] / 2 - 4000, y + TEXT[1]);
    g.shadowOffsetX = 0;
  }
  return c;
}

// ---------- the stage ----------

function createStage(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL is not available');
  const phone = Math.min(innerWidth, innerHeight) < 600;
  const upright = innerHeight > innerWidth;
  const flip = (a) => (upright ? [a[1], a[0]] : a);
  const view = flip(VIEW);
  const sheet = flip(SHEET);
  const worlds = WORLDS.map(([x, y, ...rest]) => [...flip([x, y]), ...rest]);
  const cover = () => Math.max(innerWidth / view[0], innerHeight / view[1]);
  let ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt((phone ? 1.1e6 : 2.6e6) / (innerWidth * innerHeight)));
  const k = Math.min(phone ? 0.85 : 1.25, Math.max(0.7, cover() * ratio)); // sheet pixels per unit

  function link(vertex, fragment, names) {
    const p = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    names.forEach((name, i) => gl.bindAttribLocation(p, i, name));
    gl.linkProgram(p);
    return p;
  }
  function program(vertex, fragment) {
    const p = link(vertex, fragment, ['a']);
    const where = {};
    const at = (name) => (where[name] ??= gl.getUniformLocation(p, name));
    return (box, values) => {
      gl.useProgram(p);
      gl.uniform4f(at('box'), ...box);
      let unit = 0;
      for (const [name, v] of Object.entries(values)) {
        if (v instanceof WebGLTexture) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, v);
          gl.uniform1i(at(name), unit++);
        } else if (Array.isArray(v)) gl[`uniform${v.length}f`](at(name), ...v);
        else gl.uniform1f(at(name), v);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }

  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function texture(source, w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h) {
    const t = texture(null, w, h);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, use: () => (gl.bindFramebuffer(gl.FRAMEBUFFER, f), gl.viewport(0, 0, w, h)) };
  }
  const FULL = [0, 0, 1, 1];
  const [SW, SH] = sheet.map((v) => Math.round(v * k));
  const painted = (draw) => {
    const c = canvasOf(SW, SH);
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, SW, SH);
    g.translate(SW / 2, SH / 2);
    g.scale(k, k);
    draw(g);
    return texture(c);
  };

  const stars = painted((g) => drawStars(g, sheet));
  const cracks = painted((g) => drawCracks(g, k, upright));
  const splits = painted((g) => drawSplits(g, k, worlds));
  const words = texture(drawWords(Math.min(3, Math.max(k, cover() * ratio))));
  const nebula = target(480, 400);
  nebula.use();
  program(QUAD, NEBULA)(FULL, {});
  const atlas = target(SW, SH);
  atlas.use();
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const paintWorld = program(QUAD, WORLD);
  worlds.forEach(([x, y, R, palette, bands], i) => {
    const c = PALETTES[palette];
    paintWorld([(x - R * 2) / sheet[0] + 0.5, (y - R * 2) / sheet[1] + 0.5, (R * 4) / sheet[0], (R * 4) / sheet[1]], {
      deep: c.slice(0, 3),
      mid: c.slice(3, 6),
      bright: c.slice(6, 9),
      other: c.slice(9, 12),
      seed: i * 3.7 + 2,
      bands,
      turn: 0.35 + hash(i * 3.7 + 2) * 0.5,
      px: R * k,
    });
  });
  gl.disable(gl.BLEND);
  const picture = target(SW, SH);
  const compose = program(QUAD, PICTURE);
  const lens = program(QUAD, LENS(phone ? 9 : 14));

  function resize() {
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
  }
  resize();
  addEventListener('resize', resize);

  /**
   * t: seconds into the film. loud: 0..1. ember: where the spark is, in CSS pixels, or null for the middle.
   * rocks: draws the lands that are waiting for the rest (shards.js), if there are any
   */
  function draw(t, loud, ember, rocks) {
    const silent = smooth(T.silence - 0.06, T.silence + 0.12, t);
    const wake = smooth(T.has - 0.02, T.has + 0.18, t);
    const life = 1 - silent * 0.86;
    const fall = (at) => {
      const u = clamp((at - T.fall) / (T.point - T.fall));
      return calm ? 0 : 0.1 * smooth(0, 0.5, u) * u + 0.9 * u ** 3.4; // holds on for a moment, then goes all at once
    };
    const p = fall(t);
    const zoom = calm ? 0 : Math.min(1.3, t / T.fall);
    const dark = calm ? 1 - smooth(T.fall + 0.5, T.point + 0.3, t) : 1; // reduced motion: it fades instead of falling
    const say = [
      smooth(T.voices + 0.55, T.voices + 1.1, t) * (1 - silent * 0.35 + wake * 0.35) * dark,
      smooth(T.has - 0.02, T.has + 0.14, t) * dark,
    ];
    const text = [0, 6, ...TEXT];
    if (p < 1 && dark > 0) {
      picture.use();
      const shake = (n) => (calm ? 0 : wake * (hash(Math.floor(t * 30) + n) - 0.5) * 3);
      compose(FULL, {
        nebula: nebula.t,
        stars,
        worlds: atlas.t,
        cracks,
        splits,
        words,
        sheet,
        text,
        jolt: [shake(0), shake(40)],
        say: p > 0 ? say : [0, 0],
        shown: smooth(0, 0.9, t) * dark,
        life,
        wake,
        glow: (0.55 + 0.45 * Math.min(1, loud * 1.6)) * life,
        reach: (smooth(T.voices, T.silence, t) * 0.62 + wake * 0.5) * 980,
        power: Math.min(1, wake > 0 ? 0.8 + loud * 0.4 : (0.08 + loud * 0.62) * (1 - silent) + 0.05),
        near: 1 + 0.09 * zoom,
        drift: 1 + 0.05 * zoom,
      });
    }
    const after = t - T.point;
    const pulse = (((after - 0.9) % 1.5) + 1.5) % 1.5;
    const middle = [canvas.width / 2, canvas.height * 0.489];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (rocks) {
      gl.clearColor(0.004, 0.008, 0.012, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      rocks.frame(t, after > 0.9 ? Math.exp(-pulse * 3.2) * smooth(0, 0.12, pulse) : 0, canvas.width, canvas.height);
      gl.bindBuffer(gl.ARRAY_BUFFER, square);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); // the light of the spark is added on top
      gl.blendFunc(gl.ONE, gl.ONE);
    }
    lens(FULL, {
      picture: picture.t,
      words,
      size: [canvas.width, canvas.height],
      middle,
      sheet,
      text,
      say,
      unit: cover() * ratio,
      p,
      before: fall(t - 1 / 36),
      time: t % 60,
      core: calm ? 0 : after < 0 ? p ** 2 * 1.3 : Math.exp(-after * 16) * 2.2,
      ember: ember ? ember.map((v) => v * ratio) : middle,
      spark:
        after < 0
          ? 0
          : smooth(0, 0.15, after) *
            (0.35 +
              (after > 0.9 && !calm ? 0.9 * Math.exp(-pulse * 3.2) * smooth(0, 0.12, pulse) : 0) +
              (rocks?.flare(t) ?? 0)),
    });
    gl.disable(gl.BLEND);
  }

  return {
    draw,
    rocks: (bytes) => createShards(gl, link, bytes),
    /** Slower machines get fewer pixels. The film is dark and soft, so it hardly shows. */
    lighten() {
      ratio *= 0.65;
      resize();
    },
    dispose() {
      removeEventListener('resize', resize);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

// ---------- the voice ----------

const MUTED = 'sw-muted';
const remember = (key, value) => {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    // storage can be refused in private windows
  }
  return null;
};

function createVoice(context, buffer) {
  let second = null; // arrives while the film is playing
  const volume = context?.createGain();
  volume?.connect(context.destination);
  let source = null;
  let playing = buffer;
  let began = 0;
  let muted = remember(MUTED) === '1';
  if (volume) volume.gain.value = muted ? 0 : 1;

  function play() {
    source?.stop();
    source = null;
    const at = performance.now() / 1000 - began;
    if (!playing || context.state !== 'running' || at >= playing.duration) return;
    source = context.createBufferSource();
    source.buffer = playing;
    source.connect(volume);
    source.start(0, Math.max(0, at));
  }
  // loudness 30 times a second, so the light can follow the voices
  const levels = [];
  if (buffer) {
    const data = buffer.getChannelData(0);
    const other = buffer.getChannelData(buffer.numberOfChannels - 1);
    const step = Math.floor(buffer.sampleRate / 30);
    for (let i = 0; i + step <= data.length; i += step) {
      let sum = 0;
      for (let j = i; j < i + step; j += 4) sum += ((data[j] + other[j]) / 2) ** 2;
      levels.push(Math.sqrt((sum * 4) / step));
    }
  }
  return {
    /** The browser may hold sound back until the visitor clicks something. */
    audible: () => !!buffer && !muted && context.state === 'running',
    exists: !!buffer,
    start() {
      began = performance.now() / 1000;
      play();
    },
    second: (sound) => (second = sound),
    /** The sound of the globe being put together. The end of the first recording rings on under it. */
    startSecond() {
      source = null;
      playing = second;
      began = performance.now() / 1000;
      play();
    },
    async toggle() {
      if (context.state !== 'running') {
        await context.resume().catch(() => {});
        muted = false;
        play();
      } else muted = !muted;
      remember(MUTED, muted ? '1' : '0');
      volume.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.03);
    },
    loud(t) {
      if (!levels.length) return t < T.silence || (t > T.has && t < T.fall + 0.8) ? 0.5 : 0; // no sound: a steady light
      const i = Math.floor(t * 30);
      const l = (n) => levels[i - n] ?? 0;
      return Math.min(1, (l(0) * 0.5 + l(1) * 0.3 + l(2) * 0.2) * 4.2);
    },
    fadeOut(seconds) {
      if (!volume) return;
      volume.gain.setTargetAtTime(0, context.currentTime, seconds / 4);
      setTimeout(() => context.close().catch(() => {}), seconds * 1000 + 300);
    },
    letRing() {
      if (!context) return;
      if (source) source.onended = () => context.close().catch(() => {});
      else context.close().catch(() => {});
    },
  };
}

// ---------- what it needs from the network ----------

const files = {};
/** Fetch a file once and keep it, so it can be here before the film is asked for. Resolves to its bytes. */
const file = (url) =>
  (files[url] ??= heavy(url, (r) => r.arrayBuffer(), { priority: 'high' }).catch((err) => {
    delete files[url]; // the next try starts again
    throw err;
  }));
const VOICES = 'audio/multiverse-collapsed.mp3';
const ROCKS = 'audio/battleworld-assembles.mp3';
const SHARDS = 'models/shards.bin';
/** The parts the film begins with. Resolves when they are here, or failed. */
export const prefetch = () => Promise.allSettled([file(VOICES), file(SHARDS)]);

// ---------- the film ----------

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Play the opening over the window.
 *   context    an AudioContext made during the visitor's click, so the browser allows sound
 *   prepare(cancelled)  called once the screen is black: build whatever comes next. The spark waits for its promise.
 *              It can resolve to a second act, { play({ flash }), skip() }, which is shown under this window.
 *   progress() how much of it has been downloaded, 0 to 1. Shown under the spark if that takes a while
 *   landing()  without a second act: where the spark should go, [x, y] in the window
 * Returns { ended, stop }: ended resolves when the film is over or skipped, stop() removes it at once.
 */
export function playOpening({ context, prepare, progress, landing }) {
  const box = document.createElement('dialog');
  box.className = 'opening';
  box.setAttribute('aria-label', 'Secret Wars opening');
  box.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <div class="opening-flash"></div>
    <div class="sw-spark" aria-hidden="true"></div>
    <p class="opening-words">The multiverse has collapsed. All hail. All hail God Emperor Doom.</p>
    <p class="opening-wait" role="status"></p>
    <p class="sw-mark" aria-hidden="true">mcu-nu.vercel.app</p>
    <div class="opening-keys">
      <button type="button" data-do="sound" hidden></button>
      <button type="button" data-do="skip">Skip</button>
    </div>`;
  document.body.append(box);
  box.showModal();
  const soundKey = box.querySelector('[data-do="sound"]');
  const skipKey = box.querySelector('[data-do="skip"]');
  const waiting = box.querySelector('.opening-wait');
  skipKey.focus({ preventScroll: true });

  let over = false;
  let stage = null;
  let voice = null;
  let frame = 0;
  let next = null; // the promise from prepare()
  let act = null; // what it resolved to
  let acting = false;
  let finish;
  const ended = new Promise((r) => (finish = r));
  const getReady = () =>
    (next ??= Promise.resolve()
      .then(() => prepare(() => over))
      .then((a) => (act = a)));

  function close() {
    cancelAnimationFrame(frame);
    stage?.dispose();
    box.close(); // gives the keyboard focus back to the tab
    box.remove();
  }
  async function leave(quick) {
    if (over) return;
    over = true;
    if (quick) voice?.fadeOut(0.25);
    else voice?.letRing();
    if (quick && act) {
      if (!act.settled()) {
        box.classList.add('cover'); // black for a moment, while the globe is put back together underneath
        await wait(acting ? 230 : 0);
      }
      act.skip();
      await new Promise(requestAnimationFrame);
    } else getReady().catch(() => {});
    finish();
    box.classList.add('leaving');
    await wait(quick ? 350 : 1000);
    close();
  }
  /** waited: the lands already float around the spark, and the film goes on from there. */
  async function secondAct(waited) {
    acting = true;
    cancelAnimationFrame(frame);
    voice.startSecond();
    const flash = box.querySelector('.opening-flash');
    const done = act.play({ waited, flash: (k) => (flash.style.opacity = k) });
    box.classList.add('through'); // this window's own picture fades, and the globe's stage shows underneath
    setTimeout(() => {
      stage?.dispose();
      stage = null;
    }, 400);
    await done;
    if (over) return;
    over = true;
    voice.letRing();
    finish();
    close();
  }
  const labelSound = () => {
    soundKey.hidden = !voice?.exists;
    soundKey.textContent = voice?.audible() ? 'Mute' : 'Turn sound on';
  };
  soundKey.addEventListener('click', () => voice.toggle().then(labelSound));
  skipKey.addEventListener('click', () => leave(true));
  box.addEventListener('cancel', (e) => {
    e.preventDefault(); // Esc
    leave(true);
  });

  (async () => {
    // black first, then paint: the tab gets its moment to slam shut
    await wait(420);
    const load = (url) =>
      file(url)
        .then((data) => context.decodeAudioData(data.slice(0)))
        .catch((err) => void console.warn('Part of the opening plays without sound:', err));
    const sound = load(VOICES);
    const tumble = load(ROCKS);
    const shapes = file(SHARDS);
    shapes.catch(() => {});
    await Promise.race([document.fonts?.load('66px Anton') ?? null, wait(2000)]).catch(() => {});
    if (over) return;
    stage = createStage(box.querySelector('canvas'));
    voice = createVoice(context, context && (await Promise.race([sound, wait(6000)])));
    tumble.then(voice.second);
    if (over) return voice.fadeOut(0);
    stage.draw(0, 0); // compiles everything before the clock starts
    await new Promise(requestAnimationFrame);
    labelSound();
    box.classList.add('playing');
    voice.start();

    const zero = performance.now();
    let slow = 0;
    let last = zero;
    let measured = false;
    let glide = 0; // when the spark sets off for the globe
    let ready = false;
    let rocks = null; // the lands that are already here, on slow connections
    let asked = calm;
    let found = 0; // when the first of them can show
    const play = (now) => {
      if (over && !box.classList.contains('leaving')) return;
      frame = requestAnimationFrame(play);
      const t = Math.max(0, now - zero) / 1000;
      if (t < 1.6 && t > 0.3 && now - last > 26) slow++;
      if (t >= 1.6 && !measured) {
        measured = true;
        if (slow > 12) stage.lighten();
      }
      last = now;
      if (t > T.point + 0.25)
        getReady().then(
          () => (ready = true),
          () => (ready = true),
        );
      // a real wait, and not one that is nearly over: the lands come out of the dark as they are downloaded
      if (!asked && t > T.ready - 0.4 && !ready) {
        asked = true;
        shapes
          .then((r) => stage && progress() < 0.8 && stage.rocks(r))
          .then((r) => (rocks = r || null))
          .catch((err) => console.warn('The wait has no rocks:', err));
      }
      if (ready && t > T.ready && !glide && (!rocks || !act || rocks.settle(t))) glide = t;
      if (!ready) rocks?.show(progress());
      let ember = null;
      if (rocks) found ||= t;
      if (glide || rocks) {
        const from = [innerWidth / 2, innerHeight * 0.489];
        const to = act || rocks ? [innerWidth / 2, innerHeight / 2] : landing();
        const e = calm ? 1 : smooth(0, act || rocks ? 0.25 : 0.8, t - (found || glide));
        ember = from.map((v, i) => v + (to[i] - v) * e);
      }
      stage.draw(t, voice.loud(t), ember, rocks);
      // slow connections: say what the spark is waiting for
      waiting.classList.toggle('shown', !glide && t > T.ready + 0.8);
      const text = rocks
        ? `Finding the lands… ${rocks.count()}`
        : `Finding the lands… ${Math.round(progress() * 100)}%`;
      if (!glide && t > T.ready && waiting.textContent !== text) waiting.textContent = text;
      if (!glide || over) return;
      if (act && (rocks || t - glide > 0.25)) secondAct(!!rocks);
      else if (!act && t - glide > (calm ? 0.1 : 0.7)) leave(false);
    };
    frame = requestAnimationFrame(play);
  })().catch((err) => {
    console.warn('Opening failed, going straight to the globe:', err);
    leave(true);
  });

  return {
    ended,
    stop() {
      if (!over) voice?.fadeOut(0.1);
      over = true;
      act?.skip();
      finish();
      close();
    },
  };
}
