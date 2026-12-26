import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/*
  How Battleworld was made: the second half of the Secret Wars opening (about 16 seconds).
    - a green spark beats in the dark, and its light finds the lands of dead worlds floating around it
    - threads of energy catch them, and they fall in and lock together, faster and faster
    - Doomstadt comes last, into the only hole left
    - the gold borders weld shut from there outward, and light bursts from the cracks until everything is white
    - the light clears, and a voice hails the one who made it. Doomstadt and the gold borders answer every line
  It borrows the real globe (globe.js): the lands themselves fly, with everything standing on them, and afterwards
  everything is put back as it was.
  The sound is public/audio/battleworld-assembles.mp3. Every hit in it belongs to one landing below.
*/

// When each land hits, in seconds. If these change, the sound has to be made again (tools/audio/make_assembly.py).
// prettier-ignore
const LANDS_AT = { S34: 2.3, S35: 2.58, S33: 2.839, S31: 3.072, S13: 3.408, S37: 3.645, S29: 3.822, S39: 3.995, S40: 4.185, S24: 4.33, S30: 4.487, S36: 4.662, S26: 4.739, S06: 4.86, S38: 5.033, S08: 5.138, S28: 5.206, S27: 5.32, S32: 5.404, S23: 5.496, S03: 5.527, S25: 5.638, S11: 5.686, S15: 5.746, S01: 5.814, S41: 5.865, S04: 5.91, S22: 5.953, S07: 6.017, S14: 6.055, S09: 6.075, S20: 6.12, S21: 6.163, S05: 6.198, S12: 6.23, S10: 6.245, S17: 6.284, S18: 6.306, S02: 6.32, S16: 6.35, S19: 7.35 };
const LAST = 'S19'; // Doomstadt
const HIT = 7.35; // it lands
const PEAK = 8.75; // everything is white
const AWAY = 15.05; // the camera leaves the castle
const REST = 16.95; // and has come to rest
const LINES = [9.6, 11.2, 12.8, 13.95]; // All hail / All hail / God Emperor / Doom
const QUIET = 16; // the words are gone
const RELEASE = 16.7; // the page can be used again
const END = 17.1; // the globe is an ordinary globe again

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const pause = () => new Promise((r) => setTimeout(r));
const Y = new THREE.Vector3(0, 1, 0);

function threadMaterial(noise, time, root) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { t: time, root },
    vertexShader: `${noise}
      attribute vec4 to; attribute float seed; uniform float t, root; varying vec2 q; varying float power, id;
      vec3 path(float x) {
        vec3 wide = vec3(n(vec3(x * 3.0 + seed, t * 1.7, seed)), n(vec3(x * 3.0 + seed, seed, t * 1.7)), n(vec3(seed, x * 3.0 + seed, t * 1.7 + 9.0))) - 0.5;
        vec3 fine = vec3(n(vec3(x * 11.0 + seed, t * 5.0, seed)), n(vec3(x * 11.0 + seed, seed, t * 5.0)), n(vec3(seed, x * 11.0, t * 5.0))) - 0.5;
        return mix(normalize(to.xyz) * root * 0.6, to.xyz, x) + (wide + 0.45 * fine) * sin(x * 3.1416) * 0.55 * min(1.0, length(to.xyz) * 0.35);
      }
      void main() {
        vec4 p = modelViewMatrix * vec4(path(position.x), 1.0), ahead = modelViewMatrix * vec4(path(position.x + 0.02), 1.0);
        float thick = fract(seed * 0.318) < 0.34 ? 1.0 : 0.45;
        p.xyz += normalize(cross(normalize(ahead.xyz - p.xyz), normalize(p.xyz))) * position.y * 0.034 * thick * (1.0 - 0.5 * position.x);
        q = position.xy; power = to.w * thick; id = seed;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `${noise}
      varying vec2 q; varying float power, id; uniform float t;
      void main() {
        float y = abs(q.y), run = 0.55 + 0.75 * smoothstep(0.55, 0.9, n(vec3(q.x * 7.0 + t * 7.0, id, 0.0)));
        vec3 c = vec3(0.55, 1.5, 0.8) * exp(-y * y * 60.0) + vec3(0.03, 0.85, 0.3) * exp(-y * y * 5.0) * 0.22 * (1.0 - y);
        gl_FragColor = vec4(c * power * run * (1.0 - 0.55 * q.x), 1.0);
      }`,
  });
}

/** Dust and sparks knocked out along the edges of a land when it hits. */
function sparkCloud(lands, time, each) {
  const at = new Float32Array(lands.length * each * 3);
  const go = new Float32Array(lands.length * each * 4); // direction, and the moment of the hit
  lands.forEach((land, i) => {
    const corners = land.rim.length / 3;
    for (let k = 0; k < each; k++) {
      const v = new THREE.Vector3().copy(land.middle);
      if (corners) v.fromArray(land.rim, Math.floor(hash(i * 91 + k) * corners) * 3).normalize();
      const out = v.clone().sub(land.middle).normalize();
      out.multiplyScalar(0.25 + hash(k + i) * 0.6).addScaledVector(v, 0.3 + hash(k * 3 + i) * 0.9);
      out.multiplyScalar((land.last ? 2.1 : 1) * (0.4 + hash(k * 7 + i) * 1.1));
      at.set(v.toArray(), (i * each + k) * 3);
      go.set([...out.toArray(), land.at], (i * each + k) * 4);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('go', new THREE.BufferAttribute(go, 4));
  return new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: time },
      vertexShader: `attribute vec4 go; uniform float t; varying float a;
        float mixed(vec3 v) { return fract(v.x * 91.0 + v.y * 37.0 + v.z * 53.0 + 200.0); }
        void main() {
          float age = t - go.w, life = 0.35 + mixed(position) * 0.75;
          a = age < 0.0 || age > life ? 0.0 : pow(1.0 - age / life, 1.6);
          vec4 p = modelViewMatrix * vec4(position * 0.985 + go.xyz * (1.0 - exp(-age * 3.2)) / 3.2, 1.0);
          gl_Position = projectionMatrix * p;
          gl_PointSize = a > 0.0 ? (1.2 + mixed(position.yzx) * 2.6) * 7.0 / -p.z : 0.0;
        }`,
      fragmentShader: `varying float a;
        void main() { gl_FragColor = vec4(vec3(0.55, 1.6, 0.85) * a * smoothstep(1.0, 0.1, length(gl_PointCoord - 0.5) * 2.0) * 1.5, 1.0); }`,
    }),
  );
}

/** Light streaming outward from the globe, and the white at the end. */
const RAYS = (taps) => ({
  uniforms: {
    tDiffuse: { value: null },
    middle: { value: new THREE.Vector2(0.5, 0.5) },
    streaks: { value: 0 },
    white: { value: 0 },
    aspect: { value: 1 },
  },
  vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 middle; uniform float streaks, white, aspect; varying vec2 q;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.2))) * 43758.5); }
    void main() {
      vec3 c = texture2D(tDiffuse, q).rgb;
      if (streaks > 0.001) {
        vec2 step = (q - middle) * 0.94 / ${taps}.0, p = q - step * h(gl_FragCoord.xy);
        float w = 1.0; vec3 s = vec3(0.0);
        for (int i = 0; i < ${taps}; i++) { s += max(texture2D(tDiffuse, p).rgb - 0.35, 0.0) * w; p -= step; w *= ${Math.pow(0.965, 40 / taps).toFixed(4)}; }
        c += min(s / ${taps}.0, vec3(3.0)) * streaks;
      }
      float r = length((q - middle) * vec2(aspect, 1.0));
      gl_FragColor = vec4(c + vec3(1.05, 1.0, 0.84) * white * white * 6.0 * exp(-r * r * mix(9.0, 0.25, white)), 1.0);
    }`,
});

/**
 * Take the globe apart and get ready to film. Resolves to { play, skip }, or null if it was cancelled.
 *   globe      the parts of the real globe (see createGlobe)
 *   cancelled  () => true once the visitor has skipped
 *   onWhite    called when the screen is white: the page can change its layout unseen
 *   onWords    called with the line being spoken, 1 to 4, and with 0 when none is
 */
export async function prepareAssembly(globe, { cancelled, onWhite, onWords }) {
  const {
    scene,
    camera,
    renderer,
    composer,
    uniforms: U,
    world,
    coreRadius,
    glow,
    crown,
    core,
    layers,
    stars,
    pool,
    key,
    rim,
    noise,
  } = globe;
  const small = globe.light;
  const film = new THREE.Group();
  const own = []; // everything to throw away afterwards
  const keep = (x) => (own.push(x), x);

  const lands = globe.lands.map(({ n, middle, area, rim }, i) => {
    const name = `S${String(n).padStart(2, '0')}`;
    const last = name === LAST;
    const axis = new THREE.Vector3(hash(i) - 0.5, hash(i + 9) - 0.5, hash(i + 5) - 0.5).normalize();
    return {
      land: globe.lands[i],
      rim,
      middle,
      area,
      last,
      axis, // it tumbles around this
      orbit: new THREE.Vector3().crossVectors(middle, axis).normalize(), // and circles around this
      at: last ? HIT : (LANDS_AT[name] ?? 5),
      fall: last ? 2.3 : 1.35 + hash(i + 3) * 0.7,
      far: last ? 4.6 : 1.5 + hash(i + 1) * 2.5,
      swirl: last ? 0 : 1.1 + hash(i + 2) * 1.1,
      tumble: (hash(i + 4) < 0.5 ? -1 : 1) * (last ? 0.55 : 1.6 + hash(i + 6) * 2.6),
      place: new THREE.Vector3(),
      turn: new THREE.Quaternion(),
      caught: 0,
      since: -9,
    };
  });
  const doom = lands.find((l) => l.last) ?? lands[0];
  // the castle: its towers break out of the ground with the voice, and the keep with the last word
  const rises = Array.from({ length: world.pieces }, (_, i) => {
    if (i === world.pieces - 1) return { at: LINES[3] - 0.42, time: 0.6, weight: 3 };
    const line = Math.min(2, Math.floor(i / 4));
    return {
      at: LINES[line] - 0.12 + (i % 4) * 0.19,
      time: 0.5,
      weight: 0.8 + i * 0.06,
    };
  });
  const castle = doom.land.spot.clone();
  const east = new THREE.Vector3(0, 1, 0).cross(castle).normalize();
  const north = new THREE.Vector3().crossVectors(castle, east);
  const stage = castle.clone().multiplyScalar(1.15); // the top of the hill
  const looking = new THREE.Vector3();
  const gaze = new THREE.Vector3();
  const from = new THREE.Vector3();
  const whole = lands.reduce((sum, l) => sum + l.area, 0);

  // threads of energy, three for each land
  const SEGMENTS = 28;
  const ribbon = keep(new THREE.InstancedBufferGeometry());
  const strip = [];
  const index = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    strip.push(i / SEGMENTS, -1, 0, i / SEGMENTS, 1, 0);
    if (i < SEGMENTS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  ribbon.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
  ribbon.setIndex(index);
  const threadCount = lands.length * 3;
  const to = new THREE.InstancedBufferAttribute(new Float32Array(threadCount * 4), 4);
  ribbon.setAttribute('to', to);
  ribbon.setAttribute(
    'seed',
    new THREE.InstancedBufferAttribute(
      Float32Array.from({ length: threadCount }, (_, i) => i * 3.17 + 1),
      1,
    ),
  );
  ribbon.instanceCount = threadCount;
  const root = { value: 0 };
  const threads = new THREE.Mesh(ribbon, keep(threadMaterial(noise, U.t, root)));
  threads.renderOrder = 2;

  // small rubble that streams in between the lands
  const rubbleCount = small ? 350 : 900;
  const rubble = new THREE.InstancedMesh(
    keep(new THREE.DodecahedronGeometry(0.022, 0)),
    keep(new THREE.MeshStandardMaterial({ color: '#5a554c', roughness: 0.95 })),
    rubbleCount,
  );
  const stones = Array.from({ length: rubbleCount }, (_, i) => ({
    dir: new THREE.Vector3(hash(i + 0.1) - 0.5, hash(i + 0.2) - 0.5, hash(i + 0.3) - 0.5).normalize(),
    axis: new THREE.Vector3(hash(i + 0.4) - 0.5, 1.2, hash(i + 0.5) - 0.5).normalize(),
    far: 1.6 + hash(i + 0.6) * 4.2,
    at: 2 + Math.pow(hash(i + 0.7), 0.7) * 4.5,
    size: 0.3 + Math.pow(hash(i + 0.8), 4) * 2.4,
    own: hash(i + 0.9),
  }));
  const sparks = sparkCloud(lands, U.t, small ? 36 : 70);
  keep(sparks.geometry);
  keep(sparks.material);
  sparks.renderOrder = 30;

  const halo = new THREE.Sprite(
    keep(
      new THREE.SpriteMaterial({
        map: keep(
          globe.softLight([
            [0, 'rgba(225,255,235,1)'],
            [0.05, 'rgba(120,255,175,.75)'],
            [0.16, 'rgba(20,150,70,.30)'],
            [0.45, 'rgba(6,60,30,.09)'],
            [1, 'rgba(0,0,0,0)'],
          ]),
        ),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  const crownGlow = new THREE.Sprite(
    keep(
      new THREE.SpriteMaterial({
        map: keep(
          globe.softLight([
            [0, 'rgba(230,255,235,.9)'],
            [0.08, 'rgba(90,255,150,.55)'],
            [0.3, 'rgba(16,140,64,.2)'],
            [1, 'rgba(0,0,0,0)'],
          ]),
        ),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  crownGlow.position.copy(doom.middle).multiplyScalar(1.3);
  crown.position.copy(doom.middle).multiplyScalar(1.46);
  for (const o of [threads, rubble, sparks]) o.frustumCulled = false;
  film.add(threads, rubble, sparks, halo, crownGlow);
  const rays = new ShaderPass(RAYS(small ? 22 : 40));

  // ---- from here on the real globe is in pieces, until restore()
  const before = {
    background: scene.background,
    glow: [glow.color.clone(), glow.distance, glow.decay],
    environment: scene.environmentIntensity,
    key: key.intensity,
    rim: rim.intensity,
  };
  U.from.value.copy(doom.middle);
  scene.add(film);
  scene.background = new THREE.Color('#030504');
  glow.color.set('#17c45c');
  glow.distance = 0;
  glow.decay = 1.6;
  stars.material.transparent = true;
  composer.insertPass(rays, composer.passes.length - 1);
  globe.controls.enabled = false;

  let whitened = false;
  let line = 0;
  let now = 0;
  const speak = (n) => n !== line && onWords?.((line = n));
  let done = false;
  function restore() {
    if (done) return;
    done = true;
    globe.film = null;
    speak(0);
    crown.intensity = 0;
    U.rings.value.setScalar(-1);
    world.home();
    scene.remove(film);
    composer.removePass(rays);
    rays.dispose();
    rubble.dispose();
    own.forEach((x) => x.dispose());
    scene.background = before.background;
    scene.environmentIntensity = before.environment;
    glow.color.copy(before.glow[0]);
    [, glow.distance, glow.decay] = before.glow;
    key.intensity = before.key;
    key.shadow.intensity = 1;
    rim.intensity = before.rim;
    core.visible = true;
    core.scale.setScalar(1);
    for (const m of layers) m.visible = true;
    pool.material.opacity = 1;
    stars.material.opacity = 1;
    U.on.value = 1;
    U.weld.value = U.flood.value = 0;
    U.front.value = 2;
    globe.bloom.strength = globe.bloomStrength;
    globe.quality = 1;
    globe.controls.enabled = true;
    globe.takeCamera();
    globe.resize();
    globe.setClock(END - HIT); // the beat goes on from where the film left it
  }

  // the camera looks at the side where Doomstadt will land
  const facing = new THREE.Spherical().setFromVector3(doom.middle);
  const spot = new THREE.Spherical();
  const v = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const breath = (x) => (x < 0 ? 0 : Math.exp(-x * 3.2) * (1 - Math.exp(-x * 30)));

  /** Drifts in the dark, is caught, falls faster and faster, hits. */
  function placeLand(l, t) {
    const start = l.at - l.fall;
    const u = clamp((t - start) / l.fall);
    const wait = Math.max(0, start - t);
    const left = 1 - Math.pow(u, l.last ? 2.1 : 2.6);
    l.since = t - l.at;
    l.caught = u;
    const bounce = l.since > 0 ? -0.02 * Math.exp(-l.since * 13) * Math.cos(l.since * 34) : 0;
    const angle = l.swirl * Math.pow(left, 1.35) + wait * 0.035;
    l.place
      .copy(l.middle)
      .applyAxisAngle(l.orbit, angle)
      .multiplyScalar(1 + l.far * left + wait * 0.05 + bounce);
    const upright = smooth(0, l.last ? 0.72 : 0.86, u);
    l.turn
      .setFromAxisAngle(
        l.axis,
        l.tumble * (1 - upright) * (1 + 0.25 * Math.sin(t * 0.5 + l.at)) + wait * 0.12 * Math.sign(l.tumble),
      )
      .premultiply(turn.setFromAxisAngle(l.orbit, angle));
    world.pose(l.land, l.turn, l.place);
  }

  /** How strongly the globe answers the voice right now. */
  function answer(t) {
    const swell = (at, rise, fade, strength) =>
      t < at ? 0 : (1 - Math.exp(-(t - at) * rise)) * Math.exp(-(t - at) * fade) * strength;
    const [a, b, c, d] = LINES;
    const sum = swell(a, 22, 2.3, 1) + swell(b, 22, 2.3, 1) + swell(c, 22, 1.25, 1.5) + swell(d, 16, 1.05, 1.6);
    return sum * (1 - smooth(QUIET - 0.9, END - 0.1, t));
  }

  function draw(t) {
    now = t;
    U.t.value = t;
    const hail = answer(t);
    speak(t < LINES[0] || t > QUIET ? 0 : LINES.filter((at) => t >= at).length);
    let hit = 0;
    let landed = 0;
    lands.forEach((l, i) => {
      placeLand(l, t);
      if (l.since > 0) {
        hit += Math.exp(-l.since * 7) * (l.last ? 2.4 : 0.25 + l.area * 0.9);
        landed += l.area;
      }
      const pull = smooth(0, 0.22, l.caught) * 0.8 * (l.since < 0 ? 1 : Math.exp(-l.since * 6)) * (l.last ? 0.5 : 1);
      for (let k = 0; k < 3; k++)
        to.setXYZW(i * 3 + k, l.place.x * 0.97, l.place.y * 0.97, l.place.z * 0.97, pull * (k ? 0.5 : 1));
    });
    to.needsUpdate = true;
    const full = landed / whole;
    const after = t - HIT;
    const wake = smooth(1.15, 2.2, t);
    const fade = smooth(PEAK + 0.05, PEAK + 1, t);
    const charge = smooth(HIT + 0.05, PEAK, t);
    const settled = smooth(HIT, HIT + 1, t);

    // the energy
    U.beat.value =
      after < 0 ? Math.min(1.4, breath(t - 0.15) + breath(t - 1.15) * 1.5 + hit * 0.55) : hit + breath(after % 3) * 0.8;
    U.beat.value += hail * 0.85;
    const run = (from, speed) => (t > from ? (t - from) * speed : -1);
    U.rings.value.set(
      run(LINES[0], 0.95),
      run(LINES[1], 0.95),
      t > LINES[3] ? run(LINES[3], 0.85) : run(LINES[2], 0.95),
    );
    const height = 1.17 + 0.29 * smooth(LINES[2] - 0.2, LINES[3] + 0.2, t); // the light sits on top of what has risen
    crownGlow.position.copy(castle).multiplyScalar(height - 0.02);
    crown.position.copy(castle).multiplyScalar(height + 0.05);
    crown.intensity = hail * (t < AWAY ? 0.6 : 1.35);
    crownGlow.material.opacity = Math.min(1, hail * 0.42);
    crownGlow.scale.setScalar(0.45 + hail * 0.35);
    U.flood.value = Math.pow(charge, 2.2) * (1 - fade);
    U.weld.value = after < 0 ? 0 : 1 - fade;
    U.front.value = after < 0 ? -1 : smooth(0, 1.15, after) * 1.12 - 0.03 + (after > 1.2 ? 1 : 0);
    U.on.value = after < 0 ? full * full * 0.8 : 1;
    for (const m of layers) m.visible = full > 0.25;
    const size =
      after < 0 ? Math.min(coreRadius, 0.012 + 0.3 * smooth(1.2, 3.2, t) + 0.533 * Math.pow(full, 0.8)) : coreRadius;
    // the castle rises
    let quake = 0;
    rises.forEach((r, i) => {
      const x = t - r.at;
      const u = clamp(x / r.time);
      const settle = x > r.time ? 0.03 * Math.exp(-(x - r.time) * 9) * Math.cos((x - r.time) * 38) : 0;
      world.raise(i, x < 0 ? 0 : 1 - Math.pow(1 - u, 2.6) + settle);
      if (x > 0) quake += r.weight * Math.exp(-x * 5.5) * Math.min(1, x * 14);
    });
    root.value = size;
    core.visible = t > 1.2;
    core.scale.setScalar(size / coreRadius);
    halo.scale.setScalar(0.55 + U.beat.value * 0.35 + size * 2.6);
    halo.material.opacity = (1 - smooth(HIT - 1.5, HIT, t)) * (0.8 + U.beat.value * 0.4);

    // shadows cost a lot while everything moves, and nobody sees them there: they arrive with Doomstadt
    key.shadow.intensity = smooth(HIT, HIT + 0.45, t);

    // light: only the spark at first, then the lamps come up as the world grows
    glow.intensity = after < 0 ? wake * (15 + U.beat.value * 16) * (1 - 0.7 * full) : (1.2 + U.beat.value * 2) * 0.2;
    key.intensity = before.key * (0.34 * wake + 0.36 * smooth(2.2, 6, t) + 0.3 * settled);
    rim.intensity = before.rim * (wake * 1.5 - 0.5 * smooth(HIT - 1, HIT + 1, t));
    scene.environmentIntensity = before.environment * (0.7 * wake + 0.3 * settled);
    pool.material.opacity = smooth(HIT, HIT + 1.2, t);
    stars.material.opacity = wake * 0.7 + 0.3 * settled;

    rubble.visible = t > 1 && after < 0;
    if (rubble.visible) {
      stones.forEach((s, i) => {
        const fall = 2.2 + s.own;
        const u = clamp((t - (s.at - fall)) / fall);
        const left = 1 - Math.pow(u, 2.4);
        const wait = Math.max(0, s.at - fall - t);
        v.copy(s.dir)
          .applyAxisAngle(s.axis, 1.9 * left + wait * 0.05 + s.own * 3)
          .multiplyScalar(Math.max(0.05, size * 0.9) + s.far * left + wait * 0.06);
        turn.setFromAxisAngle(s.axis, t * (1 + s.own * 3));
        rubble.setMatrixAt(i, matrix.compose(v, turn, scale.setScalar(u >= 1 ? 0 : s.size)));
      });
      rubble.instanceMatrix.needsUpdate = true;
    }

    if (whitened && t < AWAY + 0.6) {
      // pieces of the hill thrown up by the towers
      rubble.visible = true;
      stones.forEach((s, i) => {
        const n = i % rises.length;
        const x = t - rises[n].at - 0.05 - s.own * 0.12;
        const big = n === rises.length - 1 ? 1.5 : 1;
        const a = s.own * 40;
        const r = 0.02 + hash(i + 0.33) * 0.036 + x * (0.05 + hash(i + 0.44) * 0.12) * big;
        const h = x * (0.16 + hash(i + 0.55) * 0.3) * big - x * x * 0.42;
        const seen = x > 0 && h > -0.03 && i < 400;
        v.copy(stage)
          .addScaledVector(castle, h)
          .addScaledVector(east, Math.cos(a) * r)
          .addScaledVector(north, Math.sin(a) * r);
        turn.setFromAxisAngle(s.axis, t * (3 + s.own * 6));
        rubble.setMatrixAt(i, matrix.compose(v, turn, scale.setScalar(seen ? 0.05 + s.size * 0.09 : 0)));
      });
      rubble.instanceMatrix.needsUpdate = true;
    }

    // the camera: close to the spark, back as the world grows, then to where the page wants the globe
    const rest = smooth(AWAY, REST, t);
    const near = whitened ? 1 - rest : 0;
    const narrow = Math.max(1, 0.68 / camera.aspect); // upright phones stand further back
    const distance = whitened
      ? globe.view.distance
      : narrow * (3.6 + 5.4 * smooth(0.6, 2.5, t) - 2.8 * smooth(3.4, HIT - 0.5, t));
    const shake =
      (after > 0 ? Math.exp(-after * 5) * 0.05 : 0) + Math.min(hit, 2) * 0.006 + hail * 0.004 + quake * 0.012;
    const jolt = (n) => (hash(Math.floor(t * 30) + n) - 0.5) * shake;
    spot.set(
      distance,
      facing.phi + (whitened ? 0.6 : 0.2) - (1 - smooth(1, HIT, t)) * 0.06,
      facing.theta - 0.1 - 0.75 * (1 - smooth(0.5, HIT - 0.3, t)) - Math.max(0, t - AWAY) * 0.047,
    );
    camera.position.setFromSpherical(spot);
    camera.up.copy(Y);
    gaze.set(0, 0, 0);
    // the higher the castle, the further back and up the camera
    const grown = 0.45 * smooth(LINES[1] - 0.3, LINES[2] + 0.6, t) + 0.55 * smooth(LINES[3] - 0.75, LINES[3] + 0.25, t);
    looking.copy(castle).multiplyScalar(1.185 + 0.085 * grown);
    if (near > 0) {
      // the white light hides the cut: now the camera stands in front of the castle, and later rises away from it
      const s = (t - PEAK) / (AWAY - PEAK);
      const way = 0.42 - 0.6 * s;
      const low = 1.2 - 0.08 * s;
      const steady = Math.min(1, near);
      from
        .copy(castle)
        .multiplyScalar(Math.cos(low))
        .addScaledVector(north, -Math.sin(low) * Math.cos(way))
        .addScaledVector(east, Math.sin(low) * Math.sin(way));
      v.copy(camera.position).normalize().lerp(from, steady).normalize();
      const close = (0.8 + 0.42 * grown) * Math.max(1, 0.8 / camera.aspect);
      const away = Math.exp(Math.log(close) * steady + Math.log(distance) * (1 - steady));
      gaze.copy(looking).multiplyScalar(steady);
      camera.position.copy(gaze).addScaledVector(v, away);
      camera.up.copy(Y).lerp(castle, steady).normalize();
    }
    const nudge = 1 - 0.82 * near;
    camera.position.x += jolt(0) * nudge;
    camera.position.y += jolt(7) * nudge;
    camera.lookAt(gaze);
    Object.assign(globe.film ?? {}, { near, looking });
    globe.aim(whitened ? 1 : 0);
    camera.updateMatrixWorld();
    pool.position.copy(camera.position).setLength(1.6).negate();

    pool.material.opacity *= 1 - 0.65 * near;
    crownGlow.scale.multiplyScalar(1 - 0.55 * near);
    crownGlow.material.opacity *= 1 - 0.6 * near;

    v.copy(gaze).project(camera);
    rays.uniforms.middle.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
    rays.uniforms.aspect.value = camera.aspect;
    rays.uniforms.streaks.value =
      Math.min(1.5, hail * 0.3) * (1 - 0.6 * near) +
      (after < 0 ? 0 : Math.exp(-after * 4.5) * 2.4) +
      charge * 2.6 * (1 - fade);
    rays.uniforms.white.value = t < PEAK ? smooth(PEAK - 0.55, PEAK, t) ** 2 : 0;
    globe.bloom.strength = globe.bloomStrength + 0.5 * (1 - settled) + U.flood.value * 0.9 + Math.min(0.5, hail * 0.09);
  }

  // compile and upload everything now, while the screen is still black
  await pause();
  draw(3);
  await renderer.compileAsync?.(scene, camera);
  if (cancelled()) return (restore(), null);
  for (const t of [3, HIT + 0.6, 0]) {
    draw(t);
    composer.render(0);
    await pause();
    if (cancelled()) return (restore(), null);
  }

  let finish;
  const released = new Promise((r) => (finish = r));
  return {
    /** The globe is in its place in the page, so leaving needs no black cover. */
    settled: () => now > REST,
    /** flash(0..1): how white the whole window should be. Resolves when the page can be used again. */
    play({ flash }) {
      const zero = performance.now();
      let last = zero;
      let slow = 0;
      let pictures = 0; // drawn before Doomstadt lands
      globe.film = {
        apart: true, // some lands are still on their way
        frame() {
          const now = performance.now();
          const t = (now - zero) / 1000;
          // fewer pixels on machines that can't keep up
          if (t < HIT) pictures++;
          slow = t > 1.5 && now - last > 36 ? slow + 1 : Math.max(0, slow - 0.5);
          last = now;
          if (slow > 14 && globe.quality > 0.5 && t < HIT - 0.3) {
            globe.quality *= 0.72;
            globe.resize();
            slow = 0;
          }
          if (t >= PEAK && !whitened) {
            whitened = true;
            flash(1);
            onWhite();
            // the castle is the heaviest part: draw it a little softer unless this machine has time to spare
            globe.quality = pictures / HIT > 100 ? 1 : 0.74;
            globe.resize();
          }
          flash(t < PEAK ? smooth(PEAK - 0.25, PEAK, t) : 1 - smooth(PEAK + 0.1, PEAK + 0.85, t));
          if (t >= RELEASE) finish();
          if (t >= END) restore();
          else draw(t);
          this.apart = t < HIT + 0.6;
        },
      };
      return released;
    },
    /** Jump to the finished globe. */
    skip() {
      if (!whitened) onWhite();
      const settled = now > REST;
      whitened = true;
      restore();
      if (!settled) globe.resetCamera();
      finish();
    },
  };
}
