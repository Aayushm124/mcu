/*
  Reads the lands of Battleworld from public/models/battleworld-*.bin (written by tools/world/pack.py, which says how).
  Runs in a worker (globeWorker.js), so the page stays smooth while millions of numbers are worked out.
*/

export const ROW = 16; // numbers kept for each plant or building
export const GRID = [360, 180]; // cells around and from pole to pole, to look up which land is where

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export async function unzip(bytes) {
  if (bytes[0] !== 31 || bytes[1] !== 139) return bytes; // the server already did it
  if (globalThis.DecompressionStream) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js');
  return gunzipSync(bytes);
}

/** The cell of the grid a point falls in. r: how far it is from the middle. */
export function cellOf(x, y, z, r) {
  const [W, H] = GRID;
  const a = Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * W) % W;
  return Math.min(H - 1, Math.floor((Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI) * H)) * W + a;
}

/** Returns { head, position, normal, color, kind, index, things, high, whose }, all plain arrays except head. */
export async function readGlobe(file) {
  const raw = await unzip(file);
  const headLength = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + headLength)));
  const { verts: V, tris: T, inst: N, bits } = head;
  const [DIR, UP, TINT] = bits.map((b, i) => 2 ** (i ? b : b - 1) - 1);
  let at = 4 + headLength;
  const bytes = (n) => raw.subarray(at, (at += n));
  /** n numbers of two bytes each, all low bytes first. */
  const plain = (n) => {
    const [low, top, out] = [bytes(n), bytes(n), new Int32Array(n)];
    for (let i = 0; i < n; i++) out[i] = low[i] | (top[i] << 8);
    return out;
  };
  /** Rows of n numbers, each kept as the step from the one before it. */
  const steps = (n, rows = 1) => {
    const out = plain(n * rows);
    for (let i = 0, sum = 0; i < out.length; i++) {
      if (i % n === 0) sum = 0;
      out[i] = sum += (out[i] >>> 1) ^ -(out[i] & 1);
    }
    return out;
  };

  /** A direction from two numbers between -1 and 1. */
  const d = [0, 0, 0];
  const octa = (x, y) => {
    const z = 1 - Math.abs(x) - Math.abs(y);
    const t = Math.max(0, -z);
    x -= x >= 0 ? t : -t;
    y -= y >= 0 ? t : -t;
    const l = Math.hypot(x, y, z);
    d[0] = x / l;
    d[1] = y / l;
    d[2] = z / l;
  };

  // ---- the ground
  const across = steps(V, 2);
  const height = steps(V);
  const position = new Float32Array(V * 3);
  for (let i = 0; i < V; i++) {
    octa(across[i] / DIR, across[V + i] / DIR);
    const r = (height[i] / UP) * 0.6 + 0.7;
    position[i * 3] = d[0] * r;
    position[i * 3 + 1] = d[1] * r;
    position[i * 3 + 2] = d[2] * r;
  }
  const tint = steps(V, 3);
  const linear = Uint16Array.from({ length: TINT + 1 }, (_, i) => Math.round(toLinear(i / TINT) * 65535));
  const color = new Uint16Array(V * 4).fill(65535);
  for (let k = 0; k < 3; k++) for (let i = 0; i < V; i++) color[i * 4 + k] = linear[tint[k * V + i]];
  const kinds = bytes(V * 3); // water, lava, edge of the land
  const kind = new Uint8Array(V * 4);
  for (let k = 0; k < 3; k++) for (let i = 0; i < V; i++) kind[i * 4 + k] = kinds[k * V + i];

  const [first, second, third] = [steps(T), plain(T), plain(T)];
  const index = new Uint32Array(T * 3);
  const slope = new Float32Array(V * 3);
  for (let i = 0; i < T; i++) {
    const a = first[i];
    const b = a + second[i];
    const c = a + third[i];
    index[i * 3] = a;
    index[i * 3 + 1] = b;
    index[i * 3 + 2] = c;
    // which way this triangle faces, the larger the more it counts
    const [x, y, z] = [position[a * 3], position[a * 3 + 1], position[a * 3 + 2]];
    const [ux, uy, uz] = [position[b * 3] - x, position[b * 3 + 1] - y, position[b * 3 + 2] - z];
    const [vx, vy, vz] = [position[c * 3] - x, position[c * 3 + 1] - y, position[c * 3 + 2] - z];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (let k = 0; k < 3; k++) {
      const p = index[i * 3 + k] * 3;
      slope[p] += nx;
      slope[p + 1] += ny;
      slope[p + 2] += nz;
    }
  }
  const normal = new Int8Array(V * 4);
  for (let i = 0; i < V; i++) {
    const l = 127 / (Math.hypot(slope[i * 3], slope[i * 3 + 1], slope[i * 3 + 2]) || 1);
    for (let k = 0; k < 3; k++) normal[i * 4 + k] = Math.round(slope[i * 3 + k] * l);
  }

  // ---- what stands on it. For each thing: place, land | turn | size, glow | colour
  const where = steps(N, 2);
  const far = steps(N);
  const leans = bytes(N * 2);
  const turns = bytes(N);
  const sizes = steps(N, 3);
  const paint = steps(N, 3);
  const glow = plain(N);
  const small = (v) => ((v << 24) >> 24) / 127;
  const things = new Float32Array(N * ROW);
  for (let i = 0; i < N; i++) {
    octa(where[i] / 8191, where[N + i] / 8191);
    const [x, y, z] = d;
    const r = (far[i] / 16383) * 1.6;
    // up is straight up, leaning over a little
    const [lx, ly] = [small(leans[i]), small(leans[N + i])];
    const side = z < 0 ? -1 : 1;
    const f = 1 / (1 + Math.abs(z));
    const e = [1 - x * x * f, -x * y * f, -x * side];
    const n = [y * e[2] - z * e[1], z * e[0] - x * e[2], x * e[1] - y * e[0]];
    const s = Math.sqrt(1 - lx * lx - ly * ly);
    const up = [x * s + e[0] * lx + n[0] * ly, y * s + e[1] * lx + n[1] * ly, z * s + e[2] * lx + n[2] * ly];
    let q = [-up[1], up[0], 1 + up[2]];
    if (up[2] < -0.9999) q = [1, 0, 0];
    const l = Math.hypot(...q);
    const [qx, qy, qw] = q.map((v) => v / l);
    const a = (((turns[i] << 24) >> 24) / 128) * Math.PI;
    const [sin, cos] = [Math.sin(a), Math.cos(a)];
    // prettier-ignore
    things.set([
      x * r, y * r, z * r, 0,
      qx * cos + qy * sin, qy * cos - qx * sin, qw * sin, qw * cos,
      (sizes[i] / 8191) * 0.4, (sizes[N + i] / 8191) * 0.4, (sizes[N * 2 + i] / 8191) * 0.4, (((glow[i] << 16) >> 16) / 32767) * 4,
      toLinear(paint[i] / 255), toLinear(paint[N + i] / 255), toLinear(paint[N * 2 + i] / 255), 1,
    ], i * ROW);
  }

  // ---- which land is where, for the mouse: the highest ground in every small cell of the ball
  const high = new Float32Array(GRID[0] * GRID[1]);
  const whose = new Uint8Array(high.length);
  for (const p of head.parts)
    for (let i = p.v[0]; i < p.rim[0]; i++) {
      const [x, y, z] = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
      const r = Math.hypot(x, y, z);
      const c = cellOf(x, y, z, r);
      if (r > high[c]) ((high[c] = r), (whose[c] = p.k));
    }
  return { head, position, normal, color, kind, index, things, high, whose };
}
