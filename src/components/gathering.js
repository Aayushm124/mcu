import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/*
  Phase 3 "The gathering": six faceted gems of light float above the branch.
  A 10-second loop while the phase is open:
    0–5.5s   the gems drift in a loose, slowly turning ring, bobbing and spinning so their facets catch the light
    5.5–7s   they spiral inward together
    ~7s      they meet in a burst of white light
    7–10s    they drift back out to the ring
  The stones are rough, uncut crystals modelled procedurally in Blender (each a one-off natural shape) with a glassy,
  light-bending material. Classic jewellery cuts stand in until the model file loads.
*/

const LOOP = 10;
const MEET = 7;
const COLOURS = ['#1f5bff', '#ffc400', '#ff1030', '#8a2be2', '#10e060', '#ff6a00'];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Profile of a classic faceted stone: pointed pavilion below, wide girdle, flat table on top. */
const BRILLIANT = [
  new THREE.Vector2(0, -0.26),
  new THREE.Vector2(0.17, -0.02),
  new THREE.Vector2(0.18, 0.02),
  new THREE.Vector2(0.12, 0.1),
  new THREE.Vector2(0, 0.1),
];
// stepped profile for the emerald and cushion cuts
const STEP = [
  new THREE.Vector2(0, -0.18),
  new THREE.Vector2(0.1, -0.14),
  new THREE.Vector2(0.16, -0.05),
  new THREE.Vector2(0.18, 0.02),
  new THREE.Vector2(0.15, 0.07),
  new THREE.Vector2(0.11, 0.1),
  new THREE.Vector2(0, 0.1),
];

function finish(geo) {
  const g = geo.toNonIndexed();
  g.computeVertexNormals(); // flat facets
  return g;
}

/** Bend a stone's outline: f(x, z) returns the new [x, z] for each vertex. */
function reshape(geo, f) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = f(p.getX(i), p.getZ(i));
    p.setX(i, x);
    p.setZ(i, z);
  }
  return geo;
}

/** Six classic jewellery cuts, one per gem. */
const CUTS = {
  round: () => finish(new THREE.LatheGeometry(BRILLIANT, 12)),
  oval: () => finish(new THREE.LatheGeometry(BRILLIANT, 12).scale(1.35, 1, 0.85)),
  emerald: () => finish(new THREE.LatheGeometry(STEP, 4, Math.PI / 4).scale(1.35, 1, 0.85)),
  cushion: () => finish(new THREE.LatheGeometry(STEP, 8, Math.PI / 8).scale(1.05, 1, 1.05)),
  pear: () =>
    finish(
      reshape(new THREE.LatheGeometry(BRILLIANT, 12), (x, z) => {
        const k = Math.max(0, x) / 0.18; // stretch one side into a point
        return [x > 0 ? x * 1.75 : x, z * (1 - 0.55 * k)];
      }),
    ),
  marquise: () =>
    finish(
      reshape(new THREE.LatheGeometry(BRILLIANT, 12), (x, z) => {
        const k = Math.abs(x) / 0.18; // long and pointed at both ends
        return [x * 1.8, z * (1 - 0.6 * k * k) * 0.8];
      }),
    ),
};
const GEM_CUTS = ['emerald', 'cushion', 'marquise', 'oval', 'round', 'pear']; // matches COLOURS order

export function buildGathering(tex) {
  const g = new THREE.Group();
  const stage = new THREE.Group();
  // in front of the trunk (toward the camera) and a little above, so the gems sit clear of the title lights
  stage.position.set(-1.1, innerWidth < 700 ? -0.45 : 0.45, 0.1); // lower on phones, where the panel covers the bottom
  stage.scale.setScalar(1.45);
  g.add(stage);

  const gems = COLOURS.map((hex, i) => {
    const colour = new THREE.Color(hex);
    const mesh = new THREE.Mesh(
      CUTS[GEM_CUTS[i]](), // stand-in until the Blender stones load
      new THREE.MeshPhysicalMaterial({
        color: colour,
        emissive: colour,
        emissiveIntensity: 0.45,
        metalness: 0,
        roughness: 0.1,
        // light-bending crystal, tinted deep inside (glass transmission is skipped on phones to keep it smooth)
        transmission: innerWidth < 700 ? 0 : 0.35,
        thickness: 0.6,
        ior: 1.65,
        attenuationColor: colour,
        attenuationDistance: 0.25,
        clearcoat: 0.6,
        clearcoatRoughness: 0.08,
        envMap: tex.env || null,
        envMapIntensity: 0.55,
        flatShading: true,
      }),
    );
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex.glow,
        color: colour,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.scale.setScalar(0.9);
    const holder = new THREE.Group();
    holder.add(glow, mesh);
    stage.add(holder);
    return { holder, mesh, glow, colour, phase: (i / COLOURS.length) * Math.PI * 2, tilt: (Math.random() - 0.5) * 0.6 };
  });

  // rough crystal stones modelled in Blender (tools/blender/model_stones.py)
  new GLTFLoader().load('./models/stones.json', (gltf) => {
    gems.forEach((gem, i) => {
      const m = gltf.scene.getObjectByName(`stone_${i}`);
      if (m && m.geometry) gem.mesh.geometry = m.geometry;
    });
  });

  // sparkles trailing the gems
  const N = 240;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const life = new Float32Array(N);
  const geoP = new THREE.BufferGeometry();
  geoP.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geoP.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sparkles = new THREE.Points(
    geoP,
    new THREE.PointsMaterial({
      size: 0.07,
      map: tex.star,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  stage.add(sparkles);
  const tint = new Float32Array(N * 3);
  let slot = 0;

  // the burst when they meet
  const burst = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.star,
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glow,
      color: '#fff1d0',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  stage.add(halo, burst);

  let t0 = null;
  let last = 0;
  g.userData.reset = () => {
    t0 = null;
  };

  g.userData.spin = (time) => {
    if (t0 === null) {
      t0 = time;
      last = time;
      life.fill(0);
    }
    const dt = Math.min(0.05, time - last);
    last = time;
    const s = (time - t0) % LOOP;

    // ring radius: wide while floating, pulled in to meet, then released
    const pull = smooth(5.5, MEET, s) * (1 - smooth(MEET + 0.4, 9.6, s));
    const radius = 0.95 * (1 - pull * 0.92);
    const turn = time * 0.35 + pull * 2.4;

    gems.forEach((gem, i) => {
      const a = gem.phase + turn;
      const bob = Math.sin(time * 1.3 + i * 1.7) * 0.12 * (1 - pull);
      gem.holder.position.set(
        Math.cos(a) * radius,
        bob + Math.sin(a * 2) * 0.12 * (1 - pull),
        Math.sin(a) * radius * 0.55,
      );
      gem.mesh.rotation.y = time * (0.9 + i * 0.12);
      gem.mesh.rotation.x = gem.tilt + Math.sin(time * 0.8 + i) * 0.25;
      const flare = smooth(MEET - 0.4, MEET, s) * (1 - smooth(MEET, MEET + 1.2, s));
      gem.mesh.material.emissiveIntensity = 0.45 + Math.sin(time * 3 + i) * 0.1 + flare * 1.4;
      gem.glow.scale.setScalar(0.9 + Math.sin(time * 2.2 + i) * 0.08 + flare * 0.8);

      // trail sparkles
      if (Math.random() < 0.55) {
        const k = slot;
        slot = (slot + 1) % N;
        const p = gem.holder.position;
        pos.set(
          [p.x + (Math.random() - 0.5) * 0.08, p.y + (Math.random() - 0.5) * 0.08, p.z + (Math.random() - 0.5) * 0.08],
          k * 3,
        );
        tint.set([gem.colour.r, gem.colour.g, gem.colour.b], k * 3);
        life[k] = 1;
      }
    });

    for (let k = 0; k < N; k++) {
      if (life[k] <= 0) {
        col.set([0, 0, 0], k * 3);
        continue;
      }
      life[k] -= dt * 0.9;
      pos[k * 3 + 1] += dt * 0.05;
      const l = Math.max(0, life[k]);
      col.set([tint[k * 3] * l + l * 0.3, tint[k * 3 + 1] * l + l * 0.3, tint[k * 3 + 2] * l + l * 0.3], k * 3);
    }
    geoP.attributes.position.needsUpdate = true;
    geoP.attributes.color.needsUpdate = true;

    // the meeting burst
    const since = s - MEET;
    const b = since > -0.15 && since < 1.4 ? Math.max(0, 1 - Math.abs(since + 0.05) / 1.4) : 0;
    burst.material.opacity = b * 0.85;
    burst.scale.setScalar(0.4 + b * 1.5);
    halo.material.opacity = b * 0.35 + pull * 0.18;
    halo.scale.setScalar(0.8 + b * 1.4 + pull * 0.4);
  };

  return g;
}
