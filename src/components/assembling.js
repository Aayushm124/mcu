import * as THREE from 'three';

/*
  Phase 1 "Assembling": the word HEROES is built out of metal pieces above the branch, one letter for each of the
  phase's six films. A 15-second loop while the phase is open:
    0–0.8s    the drawing appears: thin outlines of every piece on a drafting grid
    0.8–8.2s  letter by letter, the pieces fly in along dashed lines and lock; the letter's film is named underneath
    ~9.2s     the last letter is in: all six turn from green-edged steel to gold, and a pulse crosses the grid
    9.2–13s   the finished word holds
    13–14.6s  the pieces ease apart, ready to be built again
  On phones the view stays close to the letter being built, then pulls back to show the whole word.
*/

const LOOP = 14.6;
const FIRST = 0.8; // when the first letter starts
const EACH = 1.25; // time between letters
const FLIGHT = 0.8; // how long one piece is in the air
const STAGGER = 0.07; // time between the pieces of a letter
const LAND = 1.15; // a letter is complete this long after it starts
const DONE = FIRST + EACH * 5 + LAND + 0.95;
const RELEASE = 13;

/*
  Letter shapes of our own, drawn on a grid 7 wide and 10 tall. Each letter is a few separate pieces, cut on the
  diagonal, so the seams between them stay visible once they lock.
*/
const SPINE_UP = [[0, 5.2], [2, 4.2], [2, 10], [1, 10], [0, 9]]; // prettier-ignore
const SPINE_LOW = [[0, 0], [2, 0], [2, 4.2], [0, 5.2]]; // prettier-ignore
const LETTERS = {
  H: [
    SPINE_UP,
    SPINE_LOW,
    [[2, 4], [5, 4], [5, 6], [2, 6]],
    [[7, 4.8], [5, 5.8], [5, 10], [7, 10]],
    [[5, 0], [6, 0], [7, 1], [7, 4.8], [5, 5.8]],
  ], // prettier-ignore
  E: [
    SPINE_UP,
    [[0, 1], [1, 0], [2, 0], [2, 4.2], [0, 5.2]],
    [[2, 8], [5.6, 8], [6.6, 9], [6.6, 10], [2, 10]],
    [[2, 4], [4.8, 4], [5.6, 4.8], [5.6, 6], [2, 6]],
    [[2, 0], [6.6, 0], [6.6, 1], [5.6, 2], [2, 2]],
  ], // prettier-ignore
  R: [
    SPINE_UP,
    SPINE_LOW,
    [[2, 8], [5, 8], [7, 9], [6, 10], [2, 10]],
    [[5, 8], [5, 6], [7, 5], [7, 9]],
    [[2, 4], [6, 4], [7, 5], [5, 6], [2, 6]],
    [[2.9, 4], [5.2, 4], [7, 0], [4.7, 0]],
  ], // prettier-ignore
  O: [
    [[0, 5.2], [2, 4.2], [2, 8], [0, 9]],
    [[0, 1], [2, 2], [2, 4.2], [0, 5.2]],
    [[0, 9], [2, 8], [5, 8], [7, 9], [6, 10], [1, 10]],
    [[5, 5.8], [7, 4.8], [7, 9], [5, 8]],
    [[5, 2], [7, 1], [7, 4.8], [5, 5.8]],
    [[1, 0], [6, 0], [7, 1], [5, 2], [2, 2], [0, 1]],
  ], // prettier-ignore
  S: [
    [[0, 9], [2, 8], [6, 8], [7, 9], [7, 10], [1, 10]],
    [[0, 5], [2, 6], [2, 8], [0, 9]],
    [[0, 5], [1, 4], [5, 4], [7, 5], [6, 6], [2, 6]],
    [[5, 2], [7, 1], [7, 5], [5, 4]],
    [[0, 0], [6, 0], [7, 1], [5, 2], [1, 2], [0, 1]],
  ], // prettier-ignore
};
const WORD = 'HEROES';
const UNIT = 0.1; // one grid step
const ADVANCE = 0.86; // letter to letter
const WIDTH = ADVANCE * (WORD.length - 1) + 7 * UNIT;
const DEPTH = 0.17;

const STEEL = new THREE.Color('#2b3a3a');
const GOLD_METAL = new THREE.Color('#d99a2b');
const GOLD_EDGE = new THREE.Color('#ffd98a');

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Fast arrival with a tiny overshoot, so a piece seems to click into place. */
const snap = (t) => 1 + 2.1 * Math.pow(t - 1, 3) + 1.1 * Math.pow(t - 1, 2);

/** One bevelled metal piece, centred on itself, plus where that centre sits inside the letter. */
function pieceGeometry(points) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2((x - 3.5) * UNIT, (y - 5) * UNIT)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelOffset: -0.022, // leaves a thin gap between neighbouring pieces
    bevelSegments: 1,
  });
  geo.translate(0, 0, -DEPTH / 2);
  geo.computeBoundingBox();
  const home = geo.boundingBox.getCenter(new THREE.Vector3());
  geo.translate(-home.x, -home.y, -home.z);
  return { geo, home };
}

const lineMat = (colour, opacity) =>
  new THREE.LineBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

/** Square drafting grid that fades towards its edge; a pulse of light runs outward across it. */
function draftingGrid(colour) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColour: { value: new THREE.Color(colour) }, uOpacity: { value: 0 }, uPulse: { value: -1 } },
    vertexShader: `varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 p; uniform vec3 uColour; uniform float uOpacity, uPulse;
      float grid(float s, float w) { vec2 g = abs(fract(p / s - 0.5) - 0.5) / fwidth(p / s); return 1.0 - min(min(g.x, g.y) / w, 1.0); }
      void main() {
        float d = length(p * vec2(0.5, 1.0));
        float fade = 1.0 - smoothstep(0.45, 1.45, d);
        float lines = max(grid(0.125, 1.0) * 0.18, grid(0.5, 1.4) * 0.55);
        float ring = uPulse < 0.0 ? 0.0 : exp(-pow((d - uPulse * 1.6) * 9.0, 2.0)) * (1.0 - uPulse);
        gl_FragColor = vec4(mix(uColour, vec3(1.0, 0.85, 0.5), ring), (lines * (1.0 + ring * 5.0) + ring * 0.12) * fade * uOpacity);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** A film title drawn on a canvas, shown under the word. */
function caption(text) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 112;
  const x = c.getContext('2d');
  x.font = '600 58px Barlow, system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.shadowColor = 'rgba(0, 0, 0, 0.95)';
  x.shadowBlur = 16;
  x.fillStyle = '#c4b99e'; // kept below the bloom threshold, so the text stays sharp
  x.fillText(text, 512, 58, 1000);
  x.fillText(text, 512, 58, 1000); // twice, for a firmer shadow
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 112 / 1024),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
      fog: false,
    }),
  );
  m.renderOrder = 5;
  return m;
}

/**
 * films: titles of the phase in release order (one per letter).
 * view: () => ({ width, phone }), how much of the scene is visible beside or above the panel, in scene units.
 */
export function buildAssembling(tex, { colour, films, view, facing, calm = false }) {
  const g = new THREE.Group();
  const stage = new THREE.Group();
  stage.rotation.y = facing; // the word faces the camera
  g.add(stage);

  const key = new THREE.PointLight('#ffe9c8', 7, 7, 1.5);
  key.position.set(-1.4, 1.5, 2.2);
  const fill = new THREE.PointLight('#bdf5dd', 3, 7, 1.5);
  fill.position.set(1.8, 0.3, 2.2);
  stage.add(key, fill);

  const grid = draftingGrid(colour);
  grid.position.y = -0.74;
  stage.add(grid);

  const word = new THREE.Group(); // moves and scales on phones to follow the letter being built
  stage.add(word);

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
    s.position.z = -0.25;
    word.add(s);
    return s;
  };
  const halo = sprite(tex.glow, '#ffc65c');

  const green = new THREE.Color(colour).lerp(new THREE.Color('#b8ffe0'), 0.35);
  const letters = [...WORD].map((ch, i) => {
    const x = (i - (WORD.length - 1) / 2) * ADVANCE;
    const start = FIRST + i * EACH;
    const mat = new THREE.MeshStandardMaterial({
      color: STEEL,
      emissive: green,
      emissiveIntensity: 0.02,
      metalness: 0.8,
      roughness: 0.38,
      envMap: tex.env || null,
      envMapIntensity: 0.75,
      flatShading: true,
      transparent: true,
    });
    const edge = lineMat(green, 0.9);
    const ghost = lineMat(green, 0);
    const guide = new THREE.LineDashedMaterial({
      color: green,
      dashSize: 0.045,
      gapSize: 0.035,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pieces = LETTERS[ch].map((points, k) => {
      const { geo, home } = pieceGeometry(points);
      const lines = new THREE.EdgesGeometry(geo, 25);
      home.x += x;
      // pieces come from above, below and in front, away from the letters already standing
      const a = i * 1.9 + k * 2.4;
      const from = new THREE.Vector3(
        home.x + 0.35 + Math.abs(Math.cos(a)) * 0.55,
        home.y + (k % 2 ? -0.75 : 1.05) + Math.sin(a) * 0.25,
        0.75 + Math.abs(Math.sin(a * 1.3)) * 0.7,
      );
      const axis = new THREE.Vector3(Math.sin(a), Math.cos(a * 0.7), 0.6 * Math.cos(a)).normalize();
      const holder = new THREE.Group();
      holder.add(new THREE.Mesh(geo, mat), new THREE.LineSegments(lines, edge));
      const outline = new THREE.LineSegments(lines, ghost);
      outline.position.copy(home);
      const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, home]), guide);
      path.computeLineDistances();
      word.add(holder, outline, path);
      return { holder, home, from, axis, start: start + k * STAGGER, locked: false, k };
    });
    const label = caption(films[i] ?? '');
    stage.add(label);
    return { i, x, start, mat, edge, ghost, guide, pieces, label };
  });

  // sparks thrown when a piece locks
  const N = 180;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const life = new Float32Array(N);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      size: 0.06,
      map: tex.star,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sparks.frustumCulled = false;
  word.add(sparks);
  let slot = 0;
  const throwSparks = (p) => {
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * Math.PI * 2;
      pos.set([p.home.x + Math.cos(a) * 0.09, p.home.y + Math.sin(a) * 0.12, DEPTH / 2], slot * 3);
      vel.set([Math.cos(a) * 0.5, Math.sin(a) * 0.5 + 0.15, 0.2 + Math.random() * 0.4], slot * 3);
      life[slot] = 1;
      slot = (slot + 1) % N;
    }
  };

  let t0 = null;
  let last = 0;
  g.userData.reset = () => {
    t0 = null;
  };

  /** Draw the scene at second s of the loop. */
  function pose(s, time, dt) {
    const { width, phone } = view();
    const leaving = smooth(LOOP - 0.7, LOOP - 0.05, s);
    const drawn = smooth(0, 0.7, s) * (1 - leaving);
    const gold = smooth(DONE - 0.1, DONE + 0.45, s) * (1 - smooth(RELEASE, RELEASE + 0.7, s));
    const since = s - DONE;
    const blaze = since > 0 ? Math.exp(-since * 2.4) : 0;

    // the whole word fits the visible width; on phones, stay close to the current letter until the word is done
    const fit = Math.min(1.05, (width * 0.84) / WIDTH);
    const near = phone ? 1 - smooth(DONE - 0.3, DONE + 0.4, s) + smooth(LOOP - 0.5, LOOP, s) : 0;
    let at = letters[0].x;
    for (const l of letters) if (l.i) at += ADVANCE * smooth(l.start - 0.25, l.start + 0.3, s);
    if (s > LOOP - 0.5) at = letters[0].x;
    const scale = fit * (1 + near * 0.6);
    word.scale.setScalar(scale);
    word.position.set(-at * scale * near, Math.sin(time * 1.1) * 0.02, 0);
    stage.rotation.y = facing + Math.sin(time * 0.45) * 0.16 * (phone ? 0.5 : 1);

    for (const l of letters) {
      let lit = 0;
      let here = 0;
      for (const p of l.pieces) {
        const t = clamp01((s - p.start) / FLIGHT);
        const away = smooth(RELEASE + l.i * 0.05 + p.k * 0.04, LOOP - 0.1, s);
        const k = t < 1 ? snap(t) : 1 - away * 0.5;
        p.holder.visible = t > 0.02 && leaving < 0.99;
        p.holder.position.lerpVectors(p.from, p.home, k);
        p.holder.quaternion.setFromAxisAngle(p.axis, (1 - k) * 2.6);
        p.holder.scale.setScalar(Math.max(0.001, smooth(0, 0.35, t)));
        if (t >= 1) {
          lit = Math.max(lit, Math.exp(-(s - p.start - FLIGHT) * 3));
          if (!p.locked && dt > 0) throwSparks(p);
          p.locked = true;
        } else p.locked = false;
        here = Math.max(here, t);
      }
      const done = smooth(l.start + LAND - 0.35, l.start + LAND, s);
      l.mat.opacity = 1 - leaving;
      l.mat.color.copy(STEEL).lerp(GOLD_METAL, gold);
      l.mat.emissive.copy(green).lerp(GOLD_METAL, gold);
      l.mat.emissiveIntensity = 0.02 + lit * 0.3 + gold * 0.1 + blaze * 0.6;
      l.edge.color.copy(green).lerp(GOLD_EDGE, gold);
      l.edge.opacity = Math.min(1, 0.7 + lit * 0.3 + blaze * 0.3) * (1 - leaving);
      l.ghost.opacity = drawn * (1 - done) * 0.3;
      l.guide.opacity = smooth(l.start - 0.35, l.start, s) * (1 - done) * 0.5;

      // the film's name, while its letter is the newest one standing
      const show = calm
        ? 0
        : smooth(l.start + LAND - 0.45, l.start + LAND - 0.2, s) *
          (1 - smooth(l.start + LAND + 0.55, l.start + LAND + 0.76, s));
      const w = Math.min(width * (phone ? 1.35 : 1), 3.4);
      l.label.material.opacity = show;
      l.label.visible = show > 0.01;
      l.label.scale.setScalar(w);
      l.label.position.set(0, -0.5 * scale - 0.17 - (1 - show) * 0.04, 0.35);
    }

    grid.position.y = -0.5 * scale - 0.24;
    halo.material.opacity = gold * 0.1 + blaze * 0.3;
    halo.scale.set(WIDTH * 1.25, 2.1 + blaze * 0.8, 1);
    grid.material.uniforms.uOpacity.value = 0.25 + drawn * 0.6;
    grid.material.uniforms.uPulse.value = since > 0 && since < 1.6 ? since / 1.6 : -1;

    for (let k = 0; k < N; k++) {
      life[k] = Math.max(0, life[k] - dt * 1.7);
      const l = life[k];
      col.set([l * 1.0, l * 0.85, l * 0.5], k * 3);
      for (let a = 0; a < 3; a++) pos[k * 3 + a] += vel[k * 3 + a] * dt;
      vel[k * 3 + 1] -= dt * 1.1;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.color.needsUpdate = true;
  }

  g.userData.spin = (time) => {
    if (t0 === null) {
      t0 = last = time;
      life.fill(0);
    }
    const dt = Math.min(0.05, time - last);
    last = time;
    if (calm) return pose(DONE + 2, 0, 0); // reduced motion: the finished word, standing still
    pose((time - t0) % LOOP, time, dt);
  };
  return g;
}
