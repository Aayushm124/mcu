import { FAR, LAST, flightOf, lookFrom, poseOf, standBack } from './flight.js';
import { unzip } from './globeFile.js';

/*
  The wait in the Secret Wars opening: while the globe downloads, its lands come out of the dark one by one, each for one
  part of the download. They only float there. They hang exactly where the film finds them (flight.js), so when everything
  is here the film can go on from this picture: the real lands take their places, and the spark begins to catch them.
  These are the real lands made very simple by tools/world/pack.py: public/models/shards.bin.
*/

const COME = 1.8; // seconds to come out of the dark
const RUSH = 1 / 26; // no two begin closer together than this
const SETTLE = 0.9; // seconds to drift to where the film begins
const SOON = 7; // how far before the film they are at first, in seconds of drifting

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => v.map((x) => x / (Math.hypot(...v) || 1));

const VERTEX = `attribute vec3 a, side, tint; uniform vec4 turn; uniform vec3 place, right, up, back; uniform vec3 lens; // lens.z: how far away the camera is
  varying vec3 at, face, stone, own;
  vec3 turned(vec3 v) { return v + 2.0 * cross(turn.xyz, cross(turn.xyz, v) + turn.w * v); }
  vec3 seen(vec3 v) { return vec3(dot(v, right), dot(v, up), dot(v, back)); }
  void main() {
    at = seen(turned(a) + place); face = seen(turned(side)); stone = tint; own = a;
    float d = lens.z - at.z;
    gl_Position = vec4(at.xy * lens.xy, d - 1.0, d);
  }`;
// the lamps of the film (globe.js): a warm one from the upper left, a green one from behind, and the spark in the middle
const FRAGMENT = `precision highp float; varying vec3 at, face, stone, own; uniform vec3 light, lens; // beat, how much is seen, just touched
  float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    vec3 l = normalize(-at);
    float a = n(own * 34.0), b = n(own * 90.0 + 7.0), c = n(own * 9.0 + 3.0);
    vec3 N = normalize(normalize(face) + (vec3(a, b, n(own * 34.0 + 19.0)) - 0.5) * 0.75);
    float spark = max(dot(N, l) * 0.85 + 0.15, 0.0) * (5.0 + 7.0 * light.x + 12.0 * light.z) / (0.6 + dot(at, at) * 0.55);
    float key = max(dot(N, vec3(-0.59, 0.55, 0.59)), 0.0), rim = max(dot(N, vec3(0.70, 0.16, -0.70)), 0.0);
    vec3 rock = stone * stone * (0.35 + 0.8 * a) * (0.55 + 0.7 * b) * (0.6 + 0.7 * c);
    vec3 col = rock * (vec3(0.06, 1.0, 0.32) * spark + vec3(1.0, 0.8, 0.56) * key * 1.05 + vec3(0.12, 0.8, 0.45) * rim * 1.3 + 0.08);
    gl_FragColor = vec4(pow(col / (col + 0.5) * 1.3, vec3(0.4545)) * light.y, 1.0);
  }`;

/** Every corner of every triangle, with the way the triangle faces, so the ground looks broken and not round. */
async function readShards(response) {
  const raw = await unzip(new Uint8Array(await response.arrayBuffer()));
  const view = new DataView(raw.buffer, raw.byteOffset);
  let at = 2;
  const lumps = [];
  for (let i = view.getUint16(0, true); i > 0; i--) {
    const [n, points, faces, blocks] = [0, 2, 4, 6].map((k) => view.getUint16(at + k, true));
    const middle = [8, 10, 12].map((k) => view.getInt16(at + k, true) / 16000);
    at += 14;
    const take = (count) => (at += count) - count;
    const [P, B, S, F] = [take(points * 6), take(blocks * 6), take(blocks * 6), take(faces * 6)];
    const [C, D, Y, W] = [take(points * 3), take(blocks * 3), take(blocks), take(blocks)];
    at += (points * 3 + blocks * 5) % 2;
    const out = new Float32Array(faces * 27 + blocks * 270);
    let o = 0;
    const triangle = (p, tints) => {
      const [u, v] = [1, 2].map((k) => p[k].map((x, j) => x - p[0][j]));
      const side = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...side) || 1;
      p.forEach((corner, k) => {
        out.set(corner, o);
        out.set(
          side.map((x) => x / l),
          o + 3,
        );
        out.set(tints[k], o + 6);
        o += 9;
      });
    };
    const three = (from, k) => [0, 1, 2].map((j) => view.getInt16(from + k * 6 + j * 2, true) / 16000);
    const tint = (from, k) => [0, 1, 2].map((j) => raw[from + k * 3 + j] / 255);
    for (let f = 0; f < faces; f++) {
      const c = [0, 1, 2].map((k) => view.getUint16(F + f * 6 + k * 2, true));
      triangle(
        c.map((v) => three(P, v)),
        c.map((v) => tint(C, v)),
      );
    }
    for (let b = 0; b < blocks; b++) {
      const [base, size, paint, top] = [three(B, b), three(S, b), tint(D, b), raw[W + b] / 255];
      const up = unit(base.map((x, j) => x + middle[j]));
      // the same way round as in tools/world/build.py: turned from straight up along z
      const k = 1 / Math.max(1e-3, 1 + up[2]);
      const ex = unit([1 - up[0] * up[0] * k, -up[0] * up[1] * k, -up[0]]);
      const ey = cross(up, ex);
      const [s, c] = [Math.sin((raw[Y + b] / 255) * 6.2832), Math.cos((raw[Y + b] / 255) * 6.2832)];
      const corner = (x, y, z) => {
        const k = (z ? top : 1) * 0.5;
        const [u, v] = [(x * c * size[0] - y * s * size[1]) * k, (x * s * size[0] + y * c * size[1]) * k];
        return base.map((p, j) => p + ex[j] * u + ey[j] * v + up[j] * (z ? size[2] : -0.01));
      };
      const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // prettier-ignore
      const [low, high] = [0, 1].map((z) => ring.map(([x, y]) => corner(x, y, z)));
      const all = [paint, paint, paint];
      for (let k = 0; k < 4; k++) {
        const m = (k + 1) % 4;
        triangle([low[k], low[m], high[m]], all);
        triangle([low[k], high[m], high[k]], all);
      }
      triangle([high[0], high[1], high[2]], all);
      triangle([high[0], high[2], high[3]], all);
    }
    lumps.push({ n, ...flightOf(n, lumps.length, unit(middle)), corners: out.length / 9, out });
  }
  return lumps.sort((a, b) => (a.n === LAST) - (b.n === LAST) || hash(a.n) - hash(b.n));
}

/**
 * gl: the opening's own drawing context. link(vertex, fragment, names): makes a program from it.
 * Returns { show(share), count(), flare(t), settle(t), frame(t, beat, w, h) }.
 */
export async function createShards(gl, link, response) {
  const lumps = await readShards(response);
  const p = link(VERTEX, FRAGMENT, ['a', 'side', 'tint']);
  const names = ['turn', 'place', 'right', 'up', 'back', 'lens', 'light'];
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const size = lumps.reduce((s, l) => s + l.out.byteLength, 0);
  gl.bufferData(gl.ARRAY_BUFFER, size, gl.STATIC_DRAW);
  let at = 0;
  for (const l of lumps) {
    gl.bufferSubData(gl.ARRAY_BUFFER, at * 36, l.out);
    Object.assign(l, { first: at, out: null, left: Infinity }); // left: when it begins to show
    at += l.corners;
  }
  const doom = lumps.find((l) => l.n === LAST).middle;
  let share = 0;
  let next = 0; // the first moment the next one may show
  let gone = 0; // how many have begun
  let born = 0;
  let settling = Infinity;
  return {
    /** How much of the download is here, 0 to 1. */
    show: (k) => (share = k),
    /** How many lands have come, and how many there are. The Shield is no land: it is built on them later. */
    count: () => `${gone} of ${lumps.length}`,
    /** The spark swells just before the film begins. */
    flare: (t) => smooth(0, SETTLE, t - settling) * 1.1,
    /** Everything is here: let the last one come, then drift to where the film begins. True when they are there. */
    settle(t) {
      share = 1;
      if (settling === Infinity && gone === lumps.length && t > lumps.at(-1).left + COME * 0.6) settling = t;
      return t > settling + SETTLE;
    },
    frame(t, beat, w, h) {
      born ||= t;
      while (gone < Math.floor(share * lumps.length + 0.001) && t >= next) {
        lumps[gone++].left = Math.max(t, next);
        next = Math.max(t, next) + RUSH;
      }
      // slower and slower, because nobody knows yet when the film begins
      const early =
        -SOON * Math.exp((born - Math.min(t, settling)) / (SOON * 2)) * (1 - smooth(0, SETTLE, t - settling));
      const eye = lookFrom(doom, 0);
      const back = [
        Math.sin(eye.phi) * Math.sin(eye.theta),
        Math.cos(eye.phi),
        Math.sin(eye.phi) * Math.cos(eye.theta),
      ];
      const right = unit(cross([0, 1, 0], back));
      const tall = 1 / Math.tan(Math.PI / 12); // 30 degrees from top to bottom, like the film
      const aspect = w / h;
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.uniform3f(u.right, ...right);
      gl.uniform3f(u.up, ...cross(back, right));
      gl.uniform3f(u.back, ...back);
      gl.uniform3f(u.lens, tall / aspect, tall, FAR * standBack(aspect));
      for (const l of lumps) {
        const age = t - l.left;
        if (!(age > 0)) continue;
        const pose = poseOf(l, early);
        const far = 1 + 0.35 * Math.pow(1 - clamp(age / COME), 3); // from a little further out
        gl.uniform4f(u.turn, ...pose.turn);
        gl.uniform3f(u.place, ...pose.place.map((x) => x * far));
        gl.uniform3f(u.light, beat, smooth(0, COME, age), Math.exp(-Math.max(0, age - 0.5) * 2) * smooth(0, 0.5, age));
        gl.drawArrays(gl.TRIANGLES, l.first, l.corners);
      }
      gl.disableVertexAttribArray(1);
      gl.disableVertexAttribArray(2);
      gl.disable(gl.DEPTH_TEST);
    },
  };
}
