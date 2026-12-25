import * as THREE from 'three';

/*
  Phase 4 "Fracture": a tall slab of mirror breaks above the branch, and every shard turns out to be a window into a
  different world. A 14-second loop while the phase is open:
    0–2.2s    the mirror is whole; light slides across it
    2.2–3.6s  something strikes it: a flash, then cracks run outward from that point
    3.9s      it bursts
    4–9.4s    the shards hang apart and turn slowly, each looking into its own world
    9.4–10.5s they snap back together
    10.5–13s  the mirror is whole again, but the cracks still glow
    13–14s    the scars fade
  The breaking is the main event; the repair is quick and never quite perfect.
*/

const LOOP = 14;
const HIT = 2.2;
const BURST = 3.9;
const JOIN = 9.4;
const WHOLE = 10.5;
const IMPACT = new THREE.Vector2(0.16, 0.3); // where the mirror is struck

// the slab: a tall pane with cut corners, 1.64 wide and 2.36 tall
const OUTLINE = [
  [-0.52, -1.18], [0.52, -1.18], [0.82, -0.88], [0.82, 0.88], [0.52, 1.18], [-0.52, 1.18], [-0.82, 0.88], [-0.82, -0.88],
].map(([x, y]) => new THREE.Vector2(x, y)); // prettier-ignore

/* Invented worlds: kind of landscape, then sky top, sky bottom, land and light. */
const RIDGES = 0;
const SEA = 1;
const CITY = 2;
const DUNES = 3;
const CRYSTAL = 4;
const RINGED = 5;
const WORLDS = [
  [RIDGES, '#1b2a6b', '#ff8a5c', '#2a1440', '#ffd9a0'],
  [SEA, '#0b4f6c', '#9fe8d8', '#0a3a52', '#f7fff0'],
  [CITY, '#2b0f45', '#ff4fa0', '#12061f', '#ffd166'],
  [DUNES, '#5a1f4a', '#ffb347', '#a8481e', '#fff0b8'],
  [CRYSTAL, '#08302e', '#4be3b0', '#0c5a55', '#c8fff0'],
  [RINGED, '#0a0a2a', '#5b4fd8', '#1a1440', '#ffb8e8'],
  [RIDGES, '#0d3b2e', '#c7f06a', '#0b2a24', '#f4ffc0'],
  [SEA, '#3a0d2e', '#ff6b6b', '#2a0a2a', '#ffe0a8'],
  [CITY, '#062a4a', '#38c8ff', '#04121f', '#d8f6ff'],
  [DUNES, '#123a5a', '#e8d8b0', '#7a6a58', '#ffffff'],
  [CRYSTAL, '#2a0a3a', '#d070ff', '#4a1a6a', '#ffd8ff'],
  [RINGED, '#2a0a0a', '#e8603a', '#3a1010', '#ffe0b0'],
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Small repeatable random numbers, so the mirror breaks the same way every time. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Keep the part of a polygon that is closer to a than to b. */
function clipCloser(poly, a, b) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const n = b.clone().sub(a);
  const side = (p) => (p.x - mid.x) * n.x + (p.y - mid.y) * n.y;
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const dp = side(p);
    const dq = side(q);
    if (dp <= 0) out.push(p);
    if (dp < 0 !== dq < 0) out.push(p.clone().lerp(q, dp / (dp - dq)));
  });
  return out;
}

/** Break the slab into shards that get larger away from the impact point. */
function shards() {
  const rnd = seeded(77);
  const seeds = [];
  [
    [0.2, 4],
    [0.6, 6],
    [1.12, 6],
    [1.6, 5],
  ].forEach(([r, n], ring) => {
    for (let k = 0; k < n; k++) {
      const a = ((k + ring * 0.5 + (rnd() - 0.5) * 0.55) / n) * Math.PI * 2;
      const d = r * (0.85 + rnd() * 0.3);
      seeds.push(new THREE.Vector2(IMPACT.x + Math.cos(a) * d, IMPACT.y + Math.sin(a) * d));
    }
  });
  return seeds
    .map((s) => seeds.reduce((poly, o) => (o === s || !poly.length ? poly : clipCloser(poly, s, o)), OUTLINE))
    .filter((poly) => poly.length > 2 && Math.abs(THREE.ShapeUtils.area(poly)) > 0.006)
    .map((poly) => ({
      poly,
      centre: poly.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(poly.length),
    }));
}

/** A flat band of even width running just inside a polygon's edge. */
function band(poly, w) {
  const n = poly.length;
  const turn = Math.sign(THREE.ShapeUtils.area(poly));
  const normal = (a, b) => new THREE.Vector2(a.y - b.y, b.x - a.x).normalize().multiplyScalar(turn);
  const inner = poly.map((p, i) => {
    const n1 = normal(poly[(i + n - 1) % n], p);
    const n2 = normal(p, poly[(i + 1) % n]);
    const mid = n1.clone().add(n2).normalize();
    return p.clone().addScaledVector(mid, w / Math.max(0.35, mid.dot(n1)));
  });
  const v = [];
  poly.forEach((p, i) => {
    const k = (i + 1) % n;
    for (const q of [p, poly[k], inner[k], p, inner[k], inner[i]]) v.push(q.x, q.y, 0.028);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}

const VERTEX = `
  uniform vec2 uCentre;
  varying vec2 vLocal; varying vec2 vMirror; varying vec3 vEye; varying vec3 vN;
  void main() {
    vLocal = position.xy;
    vMirror = position.xy + uCentre;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vEye = transpose(mat3(modelMatrix)) * (cameraPosition - world.xyz); // eye direction as the shard sees it
    vN = normal;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const FRAGMENT = `
  uniform vec2 uImpact; uniform float uTime, uOpen, uSheen, uScar, uCrack, uSeed, uFade; uniform int uKind;
  uniform vec3 uSkyA, uSkyB, uLand, uLight;
  varying vec2 vLocal; varying vec2 vMirror; varying vec3 vEye; varying vec3 vN;

  float hash(float n) { return fract(sin(n * 127.1 + uSeed * 31.7) * 43758.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453); }
  float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
  }

  float plain2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } // the same on every shard

  /** The landscape behind the glass. q.y = 0 is about eye level. */
  vec3 landscape(vec2 q) {
    float h = clamp(q.y * 0.9 + 0.35, 0.0, 1.0);
    vec3 c = mix(uSkyB, uSkyA, pow(h, 0.7));
    vec2 sun = vec2((hash(3.0) - 0.5) * 0.7, 0.24 + hash(4.0) * 0.14);
    float d = length(q - sun);
    c += uLight * (smoothstep(0.115, 0.1, d) * 0.55 + exp(-d * 6.0) * 0.32);
    float star = step(0.98, hash2(floor(q * 40.0))) * smoothstep(0.35, 0.1, length(fract(q * 40.0) - 0.5)) * smoothstep(0.25, 0.7, h);
    c += star * 0.5;

    if (uKind == 5) { // a ringed planet low in the sky
      vec2 p = q - vec2(-sun.x * 0.8, 0.2);
      float r = length(p);
      float lit = clamp(dot(normalize(vec3(p, 0.2)), normalize(vec3(sun - q, 0.25))), 0.0, 1.0);
      vec2 e = mat2(0.94, -0.34, 0.34, 0.94) * p; e.y *= 4.2;
      float ring = smoothstep(0.03, 0.0, abs(length(e) - 0.4)) + 0.6 * smoothstep(0.02, 0.0, abs(length(e) - 0.48));
      float body = smoothstep(0.215, 0.205, r);
      c = mix(c, mix(uLand, uSkyB, 0.25 + lit * 0.75) * (0.8 + 0.2 * sin(p.y * 40.0)), body);
      c += uLight * ring * 0.45 * (1.0 - body * step(0.0, e.y));
    }
    for (int k = 0; k < 3; k++) {
      float f = float(k);
      float near = (f + 1.0) / 3.0;
      float x = q.x * (3.0 - f * 0.7) + f * 7.3 + uTime * 0.02 * near;
      float top;
      if (uKind == 0) top = 0.1 - f * 0.15 + abs(noise(x * 1.6) - 0.5) * 0.55 + noise(x * 6.0) * 0.06;
      else if (uKind == 2) top = 0.04 - f * 0.17 + hash(floor(x * 5.0) + f * 19.0) * (0.42 - f * 0.05);
      else if (uKind == 3) top = -0.05 - f * 0.13 + sin(x * 1.9 + f * 2.0) * 0.07 + noise(x * 1.3) * 0.12;
      else if (uKind == 4) { float t = fract(x * 2.4); top = -0.1 - f * 0.12 + (1.0 - abs(t - 0.5) * 2.0) * (0.16 + hash(floor(x * 2.4) + f * 11.0) * 0.36); }
      else if (uKind == 5) top = -0.14 - f * 0.12 + noise(x * 2.2) * 0.12;
      else top = -9.0;
      float m = smoothstep(0.0, 0.006, top - q.y);
      vec3 land = mix(mix(uLand, uSkyB, 0.45), uLand * 0.7, near);
      if (uKind == 2) land += uLight * step(0.62, hash2(floor(vec2(x * 26.0, q.y * 34.0)) + f)) * step(0.25, fract(q.y * 34.0)) * 0.5;
      if (uKind == 3) land += uLight * 0.22 * smoothstep(0.05, 0.0, top - q.y);
      if (uKind == 4) land = mix(land, uSkyB * 1.1, step(0.5, fract(x * 2.4)) * 0.22);
      c = mix(c, land, m);
    }
    if (uKind == 1) { // open water with the light broken up on it
      float sea = smoothstep(0.0, 0.004, -0.02 - q.y);
      float depth = clamp((-0.02 - q.y) * 2.2, 0.0, 1.0);
      float wave = noise2(vec2(q.x * 7.0, q.y * (60.0 - depth * 34.0) - uTime * 0.6));
      vec3 w = mix(uSkyB * 0.75, uLand, depth) + (wave - 0.5) * 0.12;
      w += uLight * smoothstep(0.55, 0.8, wave) * exp(-abs(q.x - sun.x) * (7.0 - depth * 3.0)) * 0.6;
      c = mix(c, w, sea);
    }
    return c;
  }

  void main() {
    vec3 e = normalize(vEye);
    float facing = max(abs(e.z), 0.25);

    // whole: silvered glass. It mirrors a dim sky above and the green glow of the tree below, with light sliding over it
    vec2 m = vMirror - e.xy / facing * 0.9;
    vec3 glass = mix(vec3(0.004, 0.03, 0.022), vec3(0.008, 0.008, 0.02), smoothstep(-1.3, -0.3, m.y));
    glass = mix(glass, vec3(0.075, 0.045, 0.085), smoothstep(-0.2, 1.6, m.y));
    glass += vec3(0.02, 0.13, 0.085) * exp(-pow((m.y + 0.95) * 3.6, 2.0)) * (0.7 + 0.3 * sin(m.x * 6.0));
    glass += step(0.985, plain2(floor(m * 26.0) + 4.0)) * smoothstep(0.32, 0.1, length(fract(m * 26.0) - 0.5)) * smoothstep(-0.2, 0.5, m.y) * 0.9;
    float s = vMirror.x * 0.8 + vMirror.y * 0.5 - uSheen;
    glass += vec3(0.7, 0.66, 0.78) * (exp(-pow(s * 6.0, 2.0)) * 0.5 + smoothstep(0.03, 0.015, abs(s - 0.42)) * 0.22);
    glass += vec3(1.0, 0.6, 0.82) * pow(1.0 - facing, 2.0) * 0.4;

    // open: a window, so what is behind it shifts as the shard turns
    vec3 world = landscape(vLocal * 1.35 - e.xy / facing * 0.4 + vec2(0.0, 0.05));
    world *= 0.82;
    world += vec3(1.0) * exp(-pow((vLocal.x + vLocal.y - uSheen * 0.6) * 7.0, 2.0)) * 0.1;

    vec3 c = mix(glass, world, uOpen);
    c += vec3(1.0, 0.7, 0.88) * exp(-distance(vMirror, uImpact) * 9.0) * uCrack; // light at the point of impact
    // the cut edges stay invisible until there is something to see
    if (vN.z < 0.5) c = mix(c, mix(vec3(0.5, 0.2, 0.36), uSkyB, uOpen) * 0.8, max(uOpen, uScar));
    gl_FragColor = vec4(c, uFade);
  }`;

/** view: () => ({ width, phone }), how much of the scene is visible beside or above the panel, in scene units. */
export function buildFracture(tex, { colour, view, facing, calm = false }) {
  const g = new THREE.Group();
  const stage = new THREE.Group();
  stage.rotation.y = facing;
  g.add(stage);
  const mirror = new THREE.Group();
  stage.add(mirror);

  const pink = new THREE.Color(colour);
  const white = new THREE.Color('#ffffff');
  const rnd = seeded(4242);

  const sprite = (map, tint) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        color: tint,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    mirror.add(s);
    return s;
  };
  const halo = sprite(tex.glow, colour);
  halo.position.z = -0.5;
  const flash = sprite(tex.star, '#ffe6f2');
  flash.position.set(IMPACT.x, IMPACT.y, 0.12);

  const frame = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(OUTLINE.map((p) => new THREE.Vector3(p.x, p.y, 0.03))),
    new THREE.LineBasicMaterial({
      color: pink.clone().lerp(white, 0.5),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mirror.add(frame);

  let last = -1;
  const pieces = shards().map(({ poly, centre }, i) => {
    const local = poly.map((p) => p.clone().sub(centre));
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(local), { depth: 0.05, bevelEnabled: false });
    geo.translate(0, 0, -0.025);
    // neighbours never share a world
    let w = Math.floor(rnd() * WORLDS.length);
    if (w === last) w = (w + 5) % WORLDS.length;
    last = w;
    const [kind, ...hex] = WORLDS[w];
    const [a, b, land, light] = hex.map((h) => new THREE.Color(h));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      uniforms: {
        uCentre: { value: centre },
        uImpact: { value: IMPACT },
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uSheen: { value: -3 },
        uScar: { value: 0 },
        uCrack: { value: 0 },
        uFade: { value: 1 },
        uSeed: { value: i * 3.17 + 1 },
        uKind: { value: kind },
        uSkyA: { value: a },
        uSkyB: { value: b },
        uLand: { value: land },
        uLight: { value: light },
      },
    });
    // the glowing outline: a narrow band just inside the shard's edge
    const rim = new THREE.Mesh(
      band(local, 0.013),
      new THREE.MeshBasicMaterial({
        color: pink,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const holder = new THREE.Group();
    holder.add(new THREE.Mesh(geo, mat), rim);
    mirror.add(holder);

    const out = centre.clone().sub(IMPACT);
    const dist = out.length();
    out.normalize();
    const size = Math.sqrt(Math.abs(THREE.ShapeUtils.area(poly)));
    return {
      holder,
      mat,
      rim,
      home: new THREE.Vector3(centre.x, centre.y, 0),
      // sideways most of all, so the cloud of shards fills a wide frame; small ones come closest
      push: new THREE.Vector3(
        out.x * (0.55 + dist * 0.62) + (rnd() - 0.5) * 0.2,
        out.y * (0.26 + dist * 0.2) + (rnd() - 0.5) * 0.16,
        (rnd() - 0.35) * 0.7 + (0.35 - size) * 0.8,
      ),
      // never turned far enough to hide the view inside
      tilt: new THREE.Euler((rnd() - 0.5) * 0.8, out.x * 0.35 + (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.7),
      dist,
      phase: rnd() * Math.PI * 2,
    };
  });

  // glass dust thrown by the burst
  const N = 220;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const dust = Array.from({ length: N }, () => {
    const a = rnd() * Math.PI * 2;
    return {
      a,
      r: 0.1 + rnd() * 0.9,
      v: 0.5 + rnd() * 1.5,
      z: (rnd() - 0.3) * 1.6,
      y: rnd() * 0.25,
      k: 0.4 + rnd() * 0.6,
    };
  });
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      size: 0.05,
      map: tex.star,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  points.frustumCulled = false;
  mirror.add(points);

  let t0 = null;
  g.userData.reset = () => {
    t0 = null;
  };

  /** Draw the scene at second s of the loop. Everything follows from s, so any moment can be drawn directly. */
  function pose(s, time) {
    const { width, phone } = view();
    const scale = phone ? 0.58 : Math.min(1.05, width / 4.3);
    mirror.scale.setScalar(scale);
    mirror.position.y = Math.sin(time * 0.9) * 0.02;
    mirror.rotation.y = Math.sin(time * 0.5) * 0.12;

    const since = s - BURST;
    // fast out, then a slow drift, then a hard pull home
    const fly = since > 0 ? 1 - Math.exp(-since * 3.2) : 0;
    const back = s > JOIN ? Math.pow(clamp01((s - JOIN) / (WHOLE - JOIN)), 3) : 0;
    const apart = (fly * 0.86 + clamp01(since / 6) * 0.2) * (1 - back);
    const scar = s >= WHOLE ? 1 - smooth(LOOP - 1.4, LOOP - 0.1, s) : 0;
    const slam = s >= WHOLE ? Math.exp(-(s - WHOLE) * 3.5) : 0;
    const struck = s >= HIT ? Math.exp(-(s - HIT) * 2.2) : 0;
    const blast = since > 0 ? Math.exp(-since * 2.8) : 0;
    const strain = smooth(HIT + 1.1, BURST, s) * (since < 0 ? 1 : 0); // the mirror trembles before it goes

    for (const p of pieces) {
      const float = apart * 0.05;
      p.holder.position.set(
        p.home.x + p.push.x * apart + Math.sin(time * 0.7 + p.phase) * float,
        p.home.y + p.push.y * apart + Math.sin(time * 0.9 + p.phase * 1.7) * float,
        p.push.z * apart + strain * Math.sin(time * 60 + p.phase) * 0.006,
      );
      p.holder.scale.setScalar(1 + apart * 0.16);
      p.holder.rotation.set(
        p.tilt.x * apart + Math.sin(time * 0.6 + p.phase) * 0.12 * apart,
        p.tilt.y * apart + Math.sin(time * 0.5 + p.phase * 2.1) * 0.16 * apart,
        p.tilt.z * apart,
      );
      // cracks spread outward from the impact
      const cracked = smooth(HIT + p.dist * 0.75, HIT + p.dist * 0.75 + 0.3, s) * (since < 0 ? 1 : 0);
      const u = p.mat.uniforms;
      u.uTime.value = time;
      u.uOpen.value = smooth(BURST - 0.05, BURST + 0.5, s) * (1 - smooth(WHOLE - 0.25, WHOLE + 0.1, s));
      u.uSheen.value = -1.7 + ((s + 0.4) % 3.5) * 1.5;
      u.uScar.value = Math.max(cracked, scar);
      u.uCrack.value = Math.max(struck, strain * 0.7, blast, slam * 0.5);
      p.rim.material.opacity = Math.max(
        cracked,
        clamp01(apart * 3) * 0.4,
        scar * (0.5 + 0.18 * Math.sin(time * 2 + p.phase)),
        slam,
      );
      p.rim.material.color.copy(pink).lerp(white, Math.max(blast, slam, struck * 0.6) * 0.7);
    }

    frame.material.opacity = 0.75 * (1 - clamp01(apart * 8));
    halo.material.opacity = 0.1 + blast * 0.4 + slam * 0.3 + scar * 0.06;
    halo.scale.set(3.4 + apart * 1.4 + blast, 3.6 + blast, 1);
    flash.material.opacity = Math.max(struck, blast * 0.9, slam * 0.7);
    flash.scale.setScalar(0.35 + struck * 0.6 + blast * 2.2 + slam * 1.2);

    const life = since > 0 ? Math.exp(-since * 0.9) : 0;
    dust.forEach((d, k) => {
      const reach = d.r * 0.4 + d.v * (1 - Math.exp(-Math.max(0, since) * 1.8));
      pos[k * 3] = IMPACT.x + Math.cos(d.a) * reach;
      pos[k * 3 + 1] = IMPACT.y + Math.sin(d.a) * reach * 0.8 - d.y * Math.max(0, since) * 0.4;
      pos[k * 3 + 2] = d.z * reach * 0.5;
      const l = life * d.k * (0.6 + 0.4 * Math.sin(time * 9 + k));
      col.set([l, l * 0.72, l * 0.86], k * 3);
    });
    dustGeo.attributes.position.needsUpdate = true;
    dustGeo.attributes.color.needsUpdate = true;
  }

  g.userData.spin = (time) => {
    if (t0 === null) t0 = time;
    if (calm) return pose(7, 0); // reduced motion: the shards hanging open, standing still
    pose((time - t0) % LOOP, time);
  };
  return g;
}
