import * as THREE from 'three';

/*
  Phase 6 "incursion": two Earths from different universes drift into each other.
  A 12-second loop that plays while the Incursions phase is open:
    0–5.2s   the alternate Earth approaches from deep space, the sky turns red
    3–7.5s   lightning arcs between the atmospheres, debris streams off the facing sides
    ~5.9s    contact: flash, screen shake, a burst of fragments, the seam glows white-hot
    9.5–12s  everything fades, then the loop starts again
  Planet surfaces and clouds are rendered in Blender (tools/blender/render_planets.py).
*/

const LOOP = 12;
const R = 0.72; // planet radius
const CONTACT = 5.9;
const LIGHT = new THREE.Vector3(-0.55, 0.45, 0.7).normalize();

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Planet surface: day/night shading, atmosphere rim, and a heat glow on the side facing the other world. */
function surfaceMaterial(map, rimColour, { clouds = false, cloudAlpha = 0.85 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: !clouds,
    uniforms: {
      map: { value: map },
      uLight: { value: LIGHT },
      uRim: { value: new THREE.Color(rimColour) },
      uContactDir: { value: new THREE.Vector3(1, 0, 0) },
      uHeat: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 uLight, uRim, uContactDir;
      uniform float uHeat, uOpacity;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        vec4 tex = texture2D(map, vUv);
        float ndl = dot(normalize(vN), uLight);
        float day = smoothstep(-0.12, 0.4, ndl);
        vec3 col = tex.rgb * (0.05 + 1.25 * day);
        float fres = pow(1.0 - max(dot(normalize(vN), vView), 0.0), 3.0);
        col += uRim * fres * (0.35 + 0.65 * day);
        // heat where this world faces the other one
        float facing = max(dot(normalize(vN), uContactDir), 0.0);
        float hot = pow(facing, 6.0) * uHeat;
        col += vec3(1.0, 0.42, 0.12) * hot * 1.3 + vec3(1.0, 0.85, 0.7) * pow(facing, 40.0) * uHeat * 2.0;
        float a = ${clouds ? `tex.a * ${cloudAlpha.toFixed(2)}` : '1.0'};
        gl_FragColor = vec4(col, a * uOpacity);
      }`,
  });
}

/** Soft atmosphere halo: brightest at the limb. */
function atmosphereMaterial(colour) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColour: { value: new THREE.Color(colour) }, uPower: { value: 1 }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColour;
      uniform float uPower, uOpacity;
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        float i = pow(max(0.0, 0.72 + dot(normalize(vN), vView)), 2.6);
        gl_FragColor = vec4(uColour * i * uPower, i * uOpacity);
      }`,
  });
}

function makePlanet(surfaceTex, cloudsTex, rimColour, atmoColour, cloudAlpha = 0.85) {
  const group = new THREE.Group();
  const surface = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), surfaceMaterial(surfaceTex, rimColour));
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.015, 72, 48),
    surfaceMaterial(cloudsTex, rimColour, { clouds: true, cloudAlpha }),
  );
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.16, 48, 32), atmosphereMaterial(atmoColour));
  group.add(surface, clouds, atmo);
  surface.rotation.z = 0.35; // axial tilt
  clouds.rotation.z = 0.35;
  return { group, surface, clouds, atmo, mats: [surface.material, clouds.material] };
}

/**
 * Build the incursion group.
 * @param {object} tex  { home, other, clouds, glow, star } textures
 */
export function buildIncursion(tex) {
  const g = new THREE.Group();
  const stage = new THREE.Group(); // shaken on impact
  stage.position.set(0, -0.5, 1.2);
  g.add(stage);

  // red sky behind the worlds
  const sky = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glow,
      color: '#ff3215',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sky.scale.set(9, 6, 1);
  sky.position.set(0, 0, -2.2);
  stage.add(sky);

  const home = makePlanet(tex.home, tex.clouds, '#6fc3ff', '#4aa8ff');
  const other = makePlanet(tex.other, tex.clouds, '#ff7a3c', '#ff4a1a', 0.35);
  home.group.position.set(-0.76, 0, 0);
  stage.add(home.group, other.group);

  // lightning arcs between the atmospheres: thin glowing tubes, rebuilt on every flicker
  const SEG = 18;
  const boltMat = () =>
    new THREE.MeshBasicMaterial({
      color: '#dff4ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  const bolts = [0, 1, 2, 3].map(() => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), boltMat());
    stage.add(mesh);
    return mesh;
  });

  // contact flash
  const flash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.star,
      color: '#fff2dc',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  stage.add(flash);
  const seamGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glow,
      color: '#ff9a4a',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  stage.add(seamGlow);

  // debris: fragments streaming off the facing sides, and a burst on contact
  const N = 320;
  const dPos = new Float32Array(N * 3);
  const dCol = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const life = new Float32Array(N);
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  const debris = new THREE.Points(
    dGeo,
    new THREE.PointsMaterial({
      size: 0.12,
      map: tex.star,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  stage.add(debris);
  let nextSlot = 0;
  const spawn = (origin, speed, spread) => {
    const i = nextSlot;
    nextSlot = (nextSlot + 1) % N;
    dPos.set([origin.x, origin.y + (Math.random() - 0.5) * 0.3, origin.z + (Math.random() - 0.5) * 0.3], i * 3);
    const a = Math.random() * Math.PI * 2;
    vel.set([(Math.random() - 0.5) * spread, Math.cos(a) * speed, Math.sin(a) * speed], i * 3);
    life[i] = 1;
  };

  const mid = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let last = 0;
  let lastBolt = 0;
  let burstDone = false;
  let t0 = null;

  g.userData.reset = () => {
    t0 = null;
  };

  g.userData.spin = (time) => {
    if (t0 === null) {
      t0 = time;
      last = time;
      burstDone = false;
      life.fill(0);
    }
    const dt = Math.min(0.05, time - last);
    last = time;
    const s = (time - t0) % LOOP;
    if (s < 0.1) burstDone = false;

    // approach: from deep space to contact, then a slow push into each other
    const approach = easeInOut(Math.min(1, s / 5.2));
    const push = smooth(5.2, 6.4, s);
    const start = new THREE.Vector3(4.6, 1.4, -6.5);
    const touch = new THREE.Vector3(0.76, 0, 0);
    other.group.position.lerpVectors(start, touch, approach);
    other.group.position.x -= push * 0.14;
    home.group.position.x = -0.76 + push * 0.05;

    // fade out at the end of the loop
    const fade = 1 - smooth(9.5, 11.4, s);
    const fadeIn = smooth(0, 0.8, s);
    for (const m of [...home.mats, ...other.mats])
      m.uniforms.uOpacity.value = m === home.mats[0] || m === home.mats[1] ? 1 : fade * fadeIn;
    other.atmo.material.uniforms.uOpacity.value = fade * fadeIn;
    other.atmo.material.uniforms.uPower.value = (0.9 + smooth(3, 6, s) * 0.6) * fade * fadeIn;
    home.atmo.material.uniforms.uPower.value = 0.8 + smooth(3, 6, s) * 0.6 * fade;

    // spin the worlds
    home.surface.rotation.y += dt * 0.12;
    home.clouds.rotation.y += dt * 0.16;
    other.surface.rotation.y -= dt * 0.1;
    other.clouds.rotation.y -= dt * 0.14;

    // heat on the facing sides
    const dir = tmp.subVectors(other.group.position, home.group.position).normalize();
    const heat = smooth(3.5, 6, s) * fade;
    for (const m of home.mats) {
      m.uniforms.uContactDir.value.copy(dir);
      m.uniforms.uHeat.value = heat;
    }
    for (const m of other.mats) {
      m.uniforms.uContactDir.value.copy(dir).negate();
      m.uniforms.uHeat.value = heat;
    }

    // the sky turns red
    sky.material.opacity =
      (smooth(0.5, 5, s) * 0.55 +
        smooth(CONTACT, CONTACT + 0.3, s) * 0.25 * (1 - smooth(CONTACT + 0.3, CONTACT + 2, s))) *
      fade;

    mid.addVectors(home.group.position, other.group.position).multiplyScalar(0.5);

    // lightning between the atmospheres
    const charge = smooth(3, 5.6, s) * (1 - smooth(7, 8, s));
    if (time - lastBolt > 0.07) {
      lastBolt = time;
      for (const b of bolts) {
        const on = Math.random() < 0.35 + charge * 0.6 && charge > 0.02;
        b.material.opacity = on ? (0.45 + Math.random() * 0.55) * charge : 0;
        if (!on) continue;
        const off = new THREE.Vector3(0, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.9);
        const a = home.group.position
          .clone()
          .addScaledVector(dir, R * 1.05)
          .add(off.clone().multiplyScalar(0.6));
        const c = other.group.position
          .clone()
          .addScaledVector(dir, -R * 1.05)
          .add(off.clone().multiplyScalar(0.6));
        const pts = [];
        for (let k = 0; k <= SEG; k++) {
          const f = k / SEG;
          const p = a.clone().lerp(c, f);
          const jit = Math.sin(f * Math.PI) * 0.24;
          p.y += (Math.random() - 0.5) * jit + off.y * Math.sin(f * Math.PI) * 0.4;
          p.z += (Math.random() - 0.5) * jit;
          pts.push(p);
        }
        b.geometry.dispose();
        b.geometry = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1),
          SEG * 2,
          0.011 + Math.random() * 0.008,
          4,
          false,
        );
      }
    }

    // debris trickle as they near, burst on contact
    if (s > 3.5 && s < 8.5 && fade > 0.2) {
      const rate = Math.floor(2 + smooth(3.5, 6, s) * 6);
      for (let k = 0; k < rate; k++) spawn(mid, 0.25 + Math.random() * 0.6, 0.5);
    }
    if (!burstDone && s >= CONTACT) {
      burstDone = true;
      for (let k = 0; k < 150; k++) spawn(mid, 0.6 + Math.random() * 1.8, 1.6);
    }
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) {
        dCol.set([0, 0, 0], i * 3);
        continue;
      }
      life[i] -= dt * 0.55;
      dPos[i * 3] += vel[i * 3] * dt;
      dPos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      dPos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      const l = Math.max(0, life[i]);
      dCol.set([1 * l, 0.62 * l * l, 0.3 * l * l * l], i * 3);
    }
    dGeo.attributes.position.needsUpdate = true;
    dGeo.attributes.color.needsUpdate = true;

    // contact flash, seam glow and shake
    const sinceContact = s - CONTACT;
    const flashK = sinceContact > 0 && sinceContact < 1 ? 1 - sinceContact : 0;
    flash.position.copy(mid);
    flash.material.opacity = flashK;
    flash.scale.setScalar(0.4 + (1 - flashK) * 4.5 * (flashK > 0 ? 1 : 0));
    seamGlow.position.copy(mid);
    seamGlow.material.opacity = smooth(5, CONTACT, s) * 0.9 * fade;
    seamGlow.scale.setScalar(0.8 + push * 0.8 + Math.sin(time * 18) * 0.05);
    const shake = sinceContact > 0 && sinceContact < 0.7 ? (0.7 - sinceContact) * 0.12 : 0;
    stage.position.set((Math.random() - 0.5) * shake, -0.5 + (Math.random() - 0.5) * shake, 1.2);
  };

  return g;
}
