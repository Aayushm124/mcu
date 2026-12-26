import * as THREE from 'three';
import { closeShapes, farShapes } from './globeShapes.js';

/*
  The lands of Battleworld, read from public/models/battleworld.bin (made by tools/world/build.py).
  The ground of each land is a mesh of its own. Everything standing on the lands is drawn by shape, all trees at once.
  Every land can be moved, turned and lit without touching its data: see `pose` and `glow`.
*/

const CASTLE = 42; // numbers from here on are pieces of the castle of Doomstadt, which can rise out of the ground
const LANDS = 54; // numbers 1 to 41 are the lands
const ROW = 16; // numbers kept for each plant or building

// ---------- reading the file ----------

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

async function unpack(bytes) {
  if (bytes[0] !== 31 || bytes[1] !== 139) return bytes; // the server already did it
  if (window.DecompressionStream) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js');
  return gunzipSync(bytes);
}

async function download(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !onProgress) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
    if (total) onProgress(Math.min(1, size / total));
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) (all.set(p, at), (at += p.length));
  return all;
}

const breathe = () => new Promise((r) => setTimeout(r));

/** The file keeps each kind of number in a row of its own, because that packs far smaller. This puts them back. */
async function read(url, onProgress) {
  const raw = await unpack(await download(url, onProgress));
  const headLength = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + headLength)));
  let at = 4 + headLength;
  const bytes = (n) => raw.subarray(at, (at += n));
  const shorts = (n) => {
    const [low, high, out] = [bytes(n), bytes(n), new Int16Array(n)];
    for (let i = 0; i < n; i++) out[i] = low[i] | (high[i] << 8);
    return out;
  };
  const V = head.verts;
  await breathe();

  const steps = shorts(V * 3);
  const position = new Float32Array(V * 3);
  for (let k = 0; k < 3; k++) {
    let sum = 0;
    for (let i = 0; i < V; i++) {
      sum = ((sum + steps[k * V + i]) << 16) >> 16;
      position[i * 3 + k] = (sum / 32767) * 1.4;
    }
  }
  const spread = (n, Type, map = (x) => x) => {
    const src = bytes(V * n);
    const out = new Type(V * 4);
    for (let k = 0; k < n; k++) for (let i = 0; i < V; i++) out[i * 4 + k] = map(src[k * V + i]);
    return out;
  };
  const linear = Uint16Array.from({ length: 256 }, (_, i) => Math.round(toLinear(i / 255) * 65535));
  const normal = spread(3, Int8Array);
  const color = spread(3, Uint16Array, (c) => linear[c]);
  for (let i = 3; i < color.length; i += 4) color[i] = 65535;
  const kind = spread(3, Uint8Array); // water, lava, edge of the land
  await breathe();

  const T = head.tris * 3;
  const b = [0, 1, 2, 3].map(() => bytes(T));
  const index = new Uint32Array(T);
  let sum = 0;
  for (let i = 0; i < T; i++) {
    const z = (b[0][i] | (b[1][i] << 8) | (b[2][i] << 16) | (b[3][i] << 24)) >>> 0;
    sum += (z >>> 1) ^ -(z & 1);
    index[i] = sum;
  }
  // for each thing: place, land | turn | size, glow | colour
  const N = head.inst;
  const s = shorts(N * 14);
  const things = new Float32Array(N * ROW);
  const paint = (x) => toLinear(Math.max(0, x / 32767));
  for (let i = 0; i < N; i++) {
    const v = (k) => s[k * N + i];
    const size = (k) => ((v(k) + 32768) / 65535) * 0.4;
    // prettier-ignore
    things.set([
      (v(0) / 32767) * 1.6, (v(1) / 32767) * 1.6, (v(2) / 32767) * 1.6, 0,
      v(3) / 32767, v(4) / 32767, v(5) / 32767, v(6) / 32767,
      size(7), size(8), size(9), (v(13) / 32767) * 4,
      paint(v(10)), paint(v(11)), paint(v(12)), 1,
    ], i * ROW);
  }
  const attributes = {
    position: new THREE.BufferAttribute(position, 3),
    normal: new THREE.BufferAttribute(normal, 4, true),
    color: new THREE.BufferAttribute(color, 4, true),
    kind: new THREE.BufferAttribute(kind, 4, true),
  };
  return {
    head,
    attributes,
    index: new THREE.BufferAttribute(index, 1),
    things,
  };
}

/** Rough, repeating noise in a small block, instead of working it out for every pixel of every frame. */
function grainTexture() {
  const S = 64;
  const layer = (cells) => {
    const seeds = Float32Array.from({ length: cells ** 3 }, (_, i) => {
      const x = Math.sin(i * 127.1 + cells * 311.7) * 43758.5453;
      return x - Math.floor(x);
    });
    const step = Array.from({ length: S }, (_, i) => {
      const p = (i / S) * cells;
      const f = p - Math.floor(p);
      return [Math.floor(p), (Math.floor(p) + 1) % cells, f * f * (3 - 2 * f)];
    });
    return (x, y, z) => {
      const [[x0, x1, u], [y0, y1, v], [z0, z1, w]] = [step[x], step[y], step[z]];
      const s = (a, b, c) => seeds[(c * cells + b) * cells + a];
      const row = (b, c) => s(x0, b, c) + (s(x1, b, c) - s(x0, b, c)) * u;
      const [a, b] = [row(y0, z0) + (row(y1, z0) - row(y0, z0)) * v, row(y0, z1) + (row(y1, z1) - row(y0, z1)) * v];
      return a + (b - a) * w;
    };
  };
  const [a, b, c, d] = [4, 8, 16, 32].map(layer);
  const data = new Uint8Array(S ** 3 * 2);
  let i = 0;
  for (let z = 0; z < S; z++)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        data[i++] = 255 * (a(x, y, z) * 0.5 + b(x, y, z) * 0.27 + c(x, y, z) * 0.15 + d(x, y, z) * 0.08);
        data[i++] = 255 * d(x, y, z);
      }
  const t = new THREE.Data3DTexture(data, S, S, S);
  t.format = THREE.RGFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

// ---------- how it is drawn ----------

const TURN = `
  uniform vec4 landTurn[${LANDS}]; uniform vec4 landMove[${LANDS}]; // move.w: how brightly the land is lit up
  vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`;

// ground: which land it is comes from the mesh
const GROUND_HEAD = `${TURN} uniform float landId; `;
const GROUND_PLACE = `int land = int(landId + 0.5);
  transformed = turned(landTurn[land], transformed) + landMove[land].xyz;`;
const GROUND_NORMAL = 'objectNormal = turned(landTurn[int(landId + 0.5)], objectNormal);';
// things: place, turn and size are read here, without a matrix for each
const THING_HEAD = `${TURN} attribute vec4 iPlace, iTurn, iSize, iColor;`;
const THING_PLACE = `int land = int(iPlace.w + 0.5);
  transformed = turned(landTurn[land], turned(iTurn, transformed * iSize.xyz) + iPlace.xyz) + landMove[land].xyz;`;
const THING_NORMAL =
  'objectNormal = turned(landTurn[int(iPlace.w + 0.5)], turned(iTurn, normalize(objectNormal / iSize.xyz)));';

/** The gold light at the edges of the lands: borders closing, lines of the hail, and the land being pointed at. */
const GOLD = `
  float away = acos(clamp(dot(normalize(vHome), from), -1.0, 1.0)) / 3.1416;
  vec3 off = (rings - away) / 0.085;
  vec3 ring = exp(-off * off) * step(vec3(0.0), rings) * (1.0 - smoothstep(0.55, 1.15, rings));
  float gold = (ring.x + ring.y + ring.z * 1.5) * 1.3 + exp(-abs(front - away) / 0.10) * step(away, front) * step(front, 1.09) * step(0.0, front) * 2.4;
  gold = gold * 1.5 + vLit * 2.6;`;

function materials(shared) {
  const patch = (material, vertex, fragment, uniforms = {}) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared, uniforms);
      for (const [a, b] of vertex) shader.vertexShader = shader.vertexShader.replace(a, b);
      for (const [a, b] of fragment) shader.fragmentShader = shader.fragmentShader.replace(a, b);
    };
    return material;
  };
  const common = '#include <common>';
  const begin = '#include <begin_vertex>';
  const normal = '#include <beginnormal_vertex>';
  const goldHead = 'varying vec3 vHome; varying float vLit; uniform float front; uniform vec3 from, rings;';

  const ground = (id) => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.93,
    });
    m.customProgramCacheKey = () => 'sw-ground';
    return patch(
      m,
      [
        [common, `${common}\n${GROUND_HEAD} attribute vec3 kind; varying vec3 vKind, vHome; varying float vLit;`],
        [normal, `${normal}\n${GROUND_NORMAL}`],
        [begin, `${begin}\nvKind = kind; vHome = position; ${GROUND_PLACE} vLit = landMove[land].w;`],
      ],
      [
        [
          common,
          `${common}\nvarying vec3 vKind; uniform float t, beat, on; uniform highp sampler3D grain; ${goldHead}`,
        ],
        [
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 g = texture(grain, vHome * 17.5).rg, fine = texture(grain, vHome * 105.0).rg;
           float land = 1.0 - max(vKind.x, vKind.y);
           diffuseColor.rgb *= mix(1.0, (0.62 + 0.76 * g.r) * (0.8 + 0.4 * fine.r), land);`,
        ],
        [
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.16, vKind.x);',
        ],
        [
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
           {
             float bump = vKind.x > 0.5 ? 0.0011 * texture(grain, vHome * 28.0 + vec3(t * 0.05, 0.0, t * 0.03)).r : g.r * 0.010 + fine.r * 0.0022;
             vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
             float d = dot(sx, r1);
             normal = normalize(abs(d) * normal - sign(d) * (dFdx(bump) * r1 + dFdy(bump) * r2) * 0.5);
           }`,
        ],
        [
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           float deep = 1.0 - smoothstep(0.82, 0.985, length(vHome));
           totalEmissiveRadiance += vec3(0.004, 0.20, 0.06) * deep * deep * (0.35 + g.r * 1.2) * (0.8 + beat * 0.9) * on;
           if (vKind.y > 0.01) {
             float l = texture(grain, vHome * 9.5 + vec3(0.0, t * 0.035, 0.0)).r;
             totalEmissiveRadiance += vKind.y * mix(vec3(0.25, 0.015, 0.0), vec3(3.2, 0.95, 0.10), smoothstep(0.30, 0.62, l));
           }
           ${GOLD}
           totalEmissiveRadiance += vec3(1.0, 0.62, 0.17) * gold * vKind.z;
           totalEmissiveRadiance += diffuseColor.rgb * vLit * 0.10;`,
        ],
      ],
      { landId: { value: id } },
    );
  };
  const groundShadow = (id) =>
    patch(
      Object.assign(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
        customProgramCacheKey: () => 'sw-ground-shadow',
      }),
      [
        [common, `${common}\n${GROUND_HEAD}`],
        [begin, `${begin}\n${GROUND_PLACE}`],
      ],
      [],
      { landId: { value: id } },
    );
  const things = patch(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    [
      [
        common,
        `${common}\n${THING_HEAD} varying float vGlow, vLit, vAlive; varying vec3 vOwn, vFace, vHome; varying vec3 vTint;`,
      ],
      [normal, `${normal}\n${THING_NORMAL}`],
      [
        begin,
        `${begin}\nvGlow = iSize.w; vTint = iColor.rgb; vOwn = position * iSize.xyz; vFace = normal; vHome = iPlace.xyz; ${THING_PLACE} vLit = landMove[land].w; vAlive = step(${CASTLE}.0, iPlace.w);`,
      ],
    ],
    [
      [
        common,
        `${common}\nvarying float vGlow, vAlive; uniform float beat; varying vec3 vOwn, vFace, vTint; ${goldHead}
         float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`,
      ],
      ['#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;'],
      [
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         if (vGlow > 0.0) totalEmissiveRadiance += diffuseColor.rgb * vGlow * 1.5 * (1.0 + vAlive * (beat * 1.4 - 0.2));
         else if (vGlow < 0.0 && abs(vFace.z) < 0.5) { // windows. Below -2: narrow slits in stone walls
           bool stone = vGlow < -2.0;
           float many = min(0.75, (stone ? -vGlow - 2.0 : -vGlow) * 0.55);
           vec2 q = vec2(abs(vFace.x) > 0.6 ? vOwn.y : vOwn.x, vOwn.z) / (stone ? vec2(0.0052, 0.0095) : vec2(0.0030, 0.0036));
           vec2 cell = floor(q), f = fract(q);
           float px = max(fwidth(q.x), fwidth(q.y));
           float pane = stone ? step(0.38, f.x) * step(f.x, 0.62) * step(0.25, f.y) * step(f.y, 0.7) : step(0.22, f.x) * step(f.x, 0.78) * step(0.25, f.y) * step(f.y, 0.8);
           pane = mix(pane, stone ? 0.1 : 0.33, smoothstep(0.45, 1.2, px));
           float lit = mix(step(1.0 - many, h(vec3(cell, dot(vHome, vec3(91.0, 37.0, 53.0))))), many, smoothstep(0.8, 2.0, px));
           vec3 lamp = mix(vec3(1.0, 0.62, 0.25), vec3(0.55, 0.8, 1.0), step(0.72, h(vHome * 40.0)));
           diffuseColor.rgb *= 1.0 - pane * 0.55;
           totalEmissiveRadiance += lamp * pane * lit * 0.95;
         }
         totalEmissiveRadiance += diffuseColor.rgb * vLit * 0.10;`,
      ],
    ],
  );
  const thingShadow = patch(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
    [
      [common, `${common}\n${THING_HEAD}`],
      [begin, `${begin}\n${THING_PLACE}`],
    ],
    [],
  );
  return { ground, groundShadow, things, thingShadow };
}

/**
 * Load the lands. uniforms: the shared ones from globe.js (t, beat, on, front, from, rings).
 * Returns { group, lands, ground, pose, glow, look, at }.
 */
export async function loadWorld(url, uniforms, { onProgress, shadows }) {
  const { head, attributes, index, things } = await read(url, onProgress);
  await breathe();
  const landTurn = {
    value: Array.from({ length: LANDS }, () => new THREE.Vector4(0, 0, 0, 1)),
  };
  const landMove = {
    value: Array.from({ length: LANDS }, () => new THREE.Vector4(0, 0, 0, 0)),
  };
  const shared = {
    ...uniforms,
    landTurn,
    landMove,
    grain: { value: grainTexture() },
  };
  const make = materials(shared);
  const group = new THREE.Group();

  const lands = head.parts.map((p) => ({
    n: p.k,
    middle: new THREE.Vector3(...p.c).normalize(),
    spot: new THREE.Vector3(...p.a).normalize(), // the best place to visit
    level: p.lvl,
    area: p.area,
    angle: p.ang, // how far it reaches from its middle
    top: p.top,
    tall: p.tall ?? 0, // height of what stands in the middle
    rim: attributes.position.array.subarray(p.rim[0] * 3, (p.rim[0] + p.rim[1]) * 3),
    faces: p.t,
    ball: new THREE.Sphere(new THREE.Vector3(...p.c).normalize(), 2 * Math.sin(p.ang / 2) + p.top - 1 + 0.03),
    seen: true,
    mesh: null,
  }));
  for (const [i, l] of lands.entries()) {
    const [start, count] = [head.parts[i].t[0], head.parts[i].t[1] + head.parts[i].s[1]];
    if (!count) continue; // the wall is made of things only
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(attributes)) g.setAttribute(name, a);
    g.setIndex(index);
    g.setDrawRange(start * 3, count * 3);
    l.mesh = new THREE.Mesh(g, make.ground(l.n));
    l.mesh.customDepthMaterial = make.groundShadow(l.n);
    l.mesh.castShadow = l.mesh.receiveShadow = shadows;
    l.mesh.frustumCulled = false; // look() does it
    group.add(l.mesh);
  }

  // ---- things, one mesh for each shape. look() fills it with those on lands that can be seen
  const [close, far] = [closeShapes(), farShapes()];
  const kinds = [];
  let from = 0;
  const wall = [];
  head.types.forEach((counts, k) => {
    const total = counts.reduce((a, b) => a + b, 0);
    if (!total) return;
    const src = things.subarray(from * ROW, (from + total) * ROW);
    from += total;
    let at = 0;
    const blocks = counts.map((n, land) => {
      for (let i = at; i < at + n; i++) src[i * ROW + 3] = land;
      if (land === 41 && k === 0)
        for (let i = at; i < at + n; i++) wall.push(new THREE.Vector3().fromArray(src, i * ROW).normalize());
      return [at, (at += n)];
    });
    const buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(src), ROW);
    buffer.setUsage(THREE.DynamicDrawUsage);
    const geometry = (shape) => {
      const g = new THREE.InstancedBufferGeometry();
      for (const name of ['position', 'normal', 'color']) g.setAttribute(name, shape.attributes[name]);
      if (shape.index) g.setIndex(shape.index);
      ['iPlace', 'iTurn', 'iSize', 'iColor'].forEach((name, i) =>
        g.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4)),
      );
      g.instanceCount = total;
      return g;
    };
    const both = [geometry(far[k]), geometry(close[k])];
    const mesh = new THREE.Mesh(both[0], make.things);
    mesh.customDepthMaterial = make.thingShadow;
    mesh.castShadow = mesh.receiveShadow = shadows;
    mesh.frustumCulled = false;
    group.add(mesh);
    kinds.push({ mesh, both, src, blocks, buffer });
  });

  // ---- which land is where, for the mouse: the highest ground in every small cell of the ball
  const [GW, GH] = [360, 180];
  const cellLand = new Uint8Array(GW * GH);
  const cellHigh = new Float32Array(GW * GH);
  const cell = (x, y, z, r) => {
    const a = Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * GW) % GW;
    return Math.min(GH - 1, Math.floor((Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI) * GH)) * GW + a;
  };
  const P = attributes.position.array;
  for (const [i, l] of lands.entries()) {
    const [start] = head.parts[i].v;
    const end = head.parts[i].rim[0]; // only the top
    for (let v = start; v < end; v++) {
      const [x, y, z] = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
      const r = Math.hypot(x, y, z);
      const c = cell(x, y, z, r);
      if (r > cellHigh[c]) ((cellHigh[c] = r), (cellLand[c] = l.n));
    }
  }
  for (const w of wall) {
    const c = cell(w.x, w.y, w.z, 1);
    for (const d of [0, -1, 1, GW, -GW])
      if (cellHigh[c + d] !== undefined) ((cellHigh[c + d] = 1.07), (cellLand[c + d] = 41));
  }

  const frustum = new THREE.Frustum();
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  let shown = '';
  let near = -1;
  const byNumber = new Map(lands.map((l) => [l.n, l]));
  const up = new THREE.Vector3();
  const capital = byNumber.get(19);
  const risen = head.rise.map(() => 1);
  const buried = (i) => -(head.rise[i] + 0.012) * (1 - risen[i]);
  /** The castle goes where its land goes, each piece as far out of the ground as it has risen. */
  function castle() {
    const [q, w] = [landTurn.value[capital.n], landMove.value[capital.n]];
    head.rise.forEach((_, i) => {
      up.copy(capital.spot).applyQuaternion(q).multiplyScalar(buried(i));
      landTurn.value[CASTLE + i].copy(q);
      landMove.value[CASTLE + i].set(w.x + up.x, w.y + up.y, w.z + up.z, 0);
    });
  }
  return {
    group,
    lands,
    byNumber,
    ground: { attributes, index },
    pieces: head.rise.length,
    /** How far a piece of the castle is out of the ground: 0 to 1. */
    raise(i, k) {
      risen[i] = k;
      if (i === risen.length - 1) castle();
    },
    /** Move a land away from home: turned by q around its middle, and the middle at place. */
    pose(l, q, place) {
      landTurn.value[l.n].copy(q);
      v.copy(l.middle).applyQuaternion(q);
      const w = landMove.value[l.n];
      w.set(place.x - v.x, place.y - v.y, place.z - v.z, w.w);
      if (l === capital) castle();
    },
    home() {
      for (const l of lands) {
        landTurn.value[l.n].set(0, 0, 0, 1);
        const w = landMove.value[l.n];
        w.set(0, 0, 0, w.w);
      }
      risen.fill(1);
      castle();
    },
    glow: (n, k) => (landMove.value[n].w = k),
    /** Draw only what this camera can see. all: the lands are flying about, so draw everything. */
    look(camera, { closeUp = false, all = false } = {}) {
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const D = camera.position.length();
      const facing = v.copy(camera.position).normalize();
      const horizon = Math.acos(Math.min(1, 0.96 / D));
      let key = '';
      for (const l of lands) {
        const over = horizon + Math.acos(0.96 / Math.max(1, l.top)) + l.angle;
        l.seen = all || (l.middle.angleTo(facing) < over && frustum.intersectsSphere(l.ball));
        if (l.mesh) l.mesh.visible = l.seen;
        key += l.seen ? 1 : 0;
      }
      if (near !== +closeUp) {
        near = +closeUp;
        for (const k of kinds) {
          k.both[near].instanceCount = k.both[1 - near].instanceCount;
          k.mesh.geometry = k.both[near];
        }
      }
      if (key === shown) return false;
      shown = key;
      const on = new Set(lands.filter((l) => l.seen).map((l) => l.n));
      for (const k of kinds) {
        let at = 0;
        const out = k.buffer.array;
        k.blocks.forEach(([a, b], land) => {
          if (a === b || !on.has(land < CASTLE ? land : capital.n)) return;
          out.set(k.src.subarray(a * ROW, b * ROW), at * ROW);
          at += b - a;
        });
        k.buffer.clearUpdateRanges();
        k.buffer.addUpdateRange(0, at * ROW);
        k.buffer.needsUpdate = true;
        k.mesh.geometry.instanceCount = at;
        k.mesh.visible = at > 0;
      }
      return true;
    },
    /** How high the ground is below this point. */
    high: ({ x, y, z }) => cellHigh[cell(x, y, z, Math.hypot(x, y, z))],
    /** The land a ray meets first, or 0. */
    at({ origin, direction }) {
      const b = origin.dot(direction);
      const reach = (r) => b * b - origin.lengthSq() + r * r;
      if (reach(1.2) < 0) return 0;
      const end = reach(0.95) > 0 ? -b - Math.sqrt(reach(0.95)) : -b;
      for (let s = Math.max(0, -b - Math.sqrt(reach(1.2))); s <= end + 0.004; s += 0.004) {
        v.copy(origin).addScaledVector(direction, s);
        const r = v.length();
        const c = cell(v.x, v.y, v.z, r);
        if (r <= cellHigh[c]) return cellLand[c];
      }
      return 0;
    },
  };
}
