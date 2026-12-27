import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { loadWorld } from './globeWorld.js';
import { calm, handheld } from '../lib/utils.js';
import { EDGE } from '../data/road.js';

/*
  The Secret Wars globe: the lands (globeWorld.js), and what holds them together.
  The cracks are filled with dark green energy:
    - a sphere inside the globe carries the moving energy itself
    - thin shells above it draw light standing up out of the cracks
    - every few seconds it beats
  The camera is run by two things: the direction it looks down from, and `zoom`, which goes from the whole globe (0)
  down to a visit to one land (1), seen at an angle.
*/

const BEAT = 3; // seconds between beats

const NOISE = `
  float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { return n(p) * 0.5 + n(p * 2.03) * 0.27 + n(p * 4.1) * 0.15 + n(p * 8.2) * 0.08; }`;

const time = { value: 0 };
const beat = { value: 0 }; // 1 at the moment of a beat, then fading
// Used only while the globe is being put together (assembly.js). These values mean "finished".
const flood = { value: 0 }; // blinding light in the cracks
const weld = { value: 0 }; // light running through the cracks behind the front
const front = { value: 2 }; // how far the borders have closed, as a share of the way around
const from = { value: new THREE.Vector3(0, 1, 0) }; // where they started to close
const on = { value: 1 }; // the light above the cracks
const rings = { value: new THREE.Vector3(-1, -1, -1) }; // gold light running outward, one for each line of the hail

const CORE = 0.845; // the size of the energy inside. The lands reach down to 0.8

/** Dark green energy with thin bright veins crawling through it. */
function energyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { t: time, beat, flood },
    vertexShader: `varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `${NOISE}
      varying vec3 d; uniform float t, beat, flood;
      void main() {
        vec3 q = d * 3.2;
        float w = fbm(q + vec3(0.0, t * 0.12, 0.0));
        vec3 p = q * 1.7 + w * 2.4 + vec3(t * 0.10, -t * 0.07, t * 0.05);
        float vein = pow(smoothstep(0.86, 1.0, 1.0 - abs(fbm(p) * 2.0 - 1.0)), 2.0);
        float fine = pow(smoothstep(0.84, 1.0, 1.0 - abs(fbm(p * 2.3 + 9.0) * 2.0 - 1.0)), 2.0);
        vec3 c = mix(vec3(0.001, 0.016, 0.006), vec3(0.002, 0.058, 0.020), smoothstep(0.3, 0.75, w));
        c += vec3(0.018, 0.60, 0.175) * vein * (0.75 + beat * 1.3) + vec3(0.006, 0.18, 0.058) * fine;
        c += vec3(0.005, 0.09, 0.032) * max(0.0, beat - 1.0);
        c += mix(vec3(0.1, 1.5, 0.55), vec3(3.0, 3.0, 2.1), smoothstep(0.3, 1.0, flood)) * flood * (1.2 + vein);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

/** One thin layer of the light above the cracks. f runs from 0 (inside) to 1 (outermost). */
function rayMaterial(cracks, f, strength) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      t: time,
      beat,
      cracks: { value: cracks },
      f: { value: f },
      strength: { value: strength },
      flood,
      weld,
      front,
      from,
      on,
    },
    vertexShader: `varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `${NOISE}
      varying vec3 d; uniform samplerCube cracks; uniform float t, beat, f, strength, flood, weld, front, on; uniform vec3 from;
      void main() {
        float open = smoothstep(0.28 + f * 0.18, 1.0, textureLod(cracks, d, 1.2 + f * 2.6).r);
        if (open < 0.004) discard; // most of the globe: nothing to draw
        float ray = smoothstep(0.34, 0.85, n(d * 15.0 + vec3(0.0, t * 0.25, 0.0)) * 0.6 + n(d * 34.0 - t * 0.2) * 0.4);
        float rise = 0.6 + 0.4 * sin(f * 7.0 - t * 2.6 + n(d * 5.0) * 6.0);
        float a = open * (0.25 + ray * 1.1) * pow(1.0 - f, 1.7) * rise * (0.085 + beat * 0.15) * strength;
        vec3 c = vec3(0.006, 0.36, 0.10) * a * on;
        if (weld > 0.0) {
          float away = acos(clamp(dot(d, from), -1.0, 1.0)) / 3.1416;
          c += mix(vec3(0.05, 1.0, 0.35), vec3(1.5, 1.4, 0.95), flood) * open * (0.3 + ray) * pow(1.0 - f, mix(1.2, 0.45, flood))
            * smoothstep(away - 0.05, away + 0.02, front) * weld * (0.10 + flood * 0.75) * strength;
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

// kept, because making its shader again takes a quarter of a second
const black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide });

/** Look outward from the centre of the globe: land is black, gaps are white. */
function findCracks(renderer, { lands, ground }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(1, 1, 1);
  for (const l of lands) {
    if (!l.faces[1]) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', ground.attributes.position);
    g.setIndex(ground.index);
    g.boundingSphere = l.ball; // or three.js measures every point of the globe again, for each land
    g.setDrawRange(l.faces[0] * 3, l.faces[1] * 3); // the surface, without the cliffs
    const m = new THREE.Mesh(g, black);
    m.frustumCulled = false;
    scene.add(m);
  }
  const target = new THREE.WebGLCubeRenderTarget(512, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const tone = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  new THREE.CubeCamera(0.05, 5, target).update(renderer, scene);
  renderer.toneMapping = tone;
  return target;
}

function starfield() {
  const N = 700;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.randomDirection().multiplyScalar(18 + Math.random() * 8);
    pos.set([v.x, v.y, v.z], i * 3);
    const b = 0.12 + Math.random() ** 3 * 0.8;
    col.set([b, b * 0.98, b * 0.92], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 1.6,
      sizeAttenuation: false,
      vertexColors: true,
    }),
  );
}

/** A round glow, painted once. stops: [distance from the middle, colour] */
function softLight(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, colour] of stops) grd.addColorStop(at, colour);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** A soft pool of green light behind the globe. */
function backlight() {
  const map = softLight([
    [0.31, 'rgba(36, 120, 78, 0.55)'],
    [0.62, 'rgba(18, 70, 46, 0.26)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  s.scale.setScalar(6.4);
  s.renderOrder = -1;
  return s;
}

/**
 * Build the globe inside a stage element.
 * file: the bytes of battleworld-light.bin. Returns { start, stop, assemble, focus, point, at }: the globe only draws between
 * start and stop, and assemble() gets it ready for the film in which it is put together (assembly.js).
 */
export async function createGlobe({ stage, canvas, file }) {
  const phone = () => stage.clientWidth <= 760;
  const light = handheld; // lighter shaders, geometry and pixels on phones/tablets
  const maxRatio = light ? 1 : 1.75;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // only when something moved, see draw()

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#040605');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();
  const stars = starfield();
  scene.add(stars);
  const pool = backlight();
  scene.add(pool);

  // haze on the horizon, only seen from close by, so dark towers stand out against the sky
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, light ? 40 : 96, light ? 28 : 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { k: { value: 0 } },
      vertexShader: `varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float k; varying vec3 at;
        void main() {
          vec3 dir = normalize(at - cameraPosition);
          float low = length(cross(cameraPosition, dir)); // how close this line of sight comes to the ground
          float h = clamp((low - 0.98) / 0.40, 0.0, 1.0);
          gl_FragColor = vec4((mix(vec3(0.018, 0.21, 0.085), vec3(0.003, 0.042, 0.022), smoothstep(0.0, 0.55, h)) * pow(1.0 - h, 2.2)) * k, 1.0);
        }`,
    }),
  );
  haze.renderOrder = -1;
  scene.add(haze);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  const key = new THREE.DirectionalLight('#ffe2bd', 4.6);
  const rim = new THREE.DirectionalLight('#3fd08c', 2.1);
  const fill = new THREE.DirectionalLight('#7fa8d8', 0.55);
  scene.add(key, key.target, rim, fill);
  key.castShadow = !light;
  key.shadow.mapSize.setScalar(light ? 512 : 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 8;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.004;

  const shared = { t: time, beat, on, front, from, rings };
  let world = await loadWorld(file, shared, { shadows: !light });
  scene.add(world.group);
  let cracks = findCracks(renderer, world);

  const energy = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(CORE, light ? 48 : 96, light ? 32 : 64), energyMaterial());
  core.renderOrder = 1; // after the lands, so what they hide costs nothing
  energy.add(core);
  const layers = [];
  const layerCount = light ? 4 : 13;
  for (let i = 0; i < layerCount; i++) {
    const f = i / (layerCount - 1);
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.875 + f * 0.27, light ? 40 : 72, light ? 28 : 48),
      rayMaterial(cracks.texture, f, 20 / layerCount),
    );
    m.renderOrder = i + 3;
    layers.push(m);
    energy.add(m);
  }
  const glow = new THREE.PointLight('#0a7a34', 1.2, 2.2, 2); // lights the crack walls from inside
  energy.add(glow);
  // stays dark except in the film, where it lights Doomstadt. (Adding a light later would rebuild every material.)
  const crown = new THREE.PointLight('#38ff86', 0, 1.5, 1.8);
  scene.add(crown);
  scene.add(energy);

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: light ? 0 : 4,
    }),
  );
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(light ? 128 : 256, light ? 128 : 256), 0.34, 0.5, 0.8);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- the camera ----------
  const controls = { enabled: true };
  const START = new THREE.Vector3(-0.143, 0.075, 0.987).normalize();
  const above = START.clone(); // the camera looks down from here
  const target = new THREE.Vector3();
  const east = new THREE.Vector3();
  const north = new THREE.Vector3();
  let zoom = 0;
  let level = 1.03; // height of the land being visited
  let back = 0; // further away from lands with something tall
  let raised = 0; // phones: the land moves up to make room for the panel
  let away = 0; // 1: the globe stands aside at the right edge, for the path (road.js)
  let awayTo = 0;
  let trip = null;
  let chosen = 0;
  let pointed = 0;
  let spin = [0, 0]; // keeps turning a little after a drag
  const TILT = 1.02;
  const smooth = (a, b, x) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  const frame = (dir) => {
    east.set(0, 1, 0).cross(dir).normalize();
    north.crossVectors(dir, east);
  };
  /** Turn by these angles, staying clear of the poles. */
  function turn(dx, dy, limit = 1.02) {
    const lat = Math.asin(above.y);
    const lon = Math.atan2(above.x, above.z) + dx;
    const y = Math.min(Math.max(limit, Math.abs(lat)), Math.max(-Math.max(limit, Math.abs(lat)), lat + dy));
    above.set(Math.cos(y) * Math.sin(lon), Math.sin(y), Math.cos(y) * Math.cos(lon));
  }
  function place() {
    frame(above);
    const closer = smooth(0, 0.75, zoom);
    const near = (phone() ? 0.92 : 0.68) + back;
    const d = Math.exp(Math.log(parts.view.distance) * (1 - zoom) + Math.log(near) * zoom);
    const tilt = TILT * smooth(0.25, 1, zoom);
    target.copy(above).multiplyScalar(level * closer);
    camera.position
      .copy(target)
      .addScaledVector(above, d * Math.cos(tilt))
      .addScaledVector(north, -d * Math.sin(tilt));
    camera.up.copy(north);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  /** The lamps travel with the camera, so the globe is well lit from every side. */
  function lamps(dir, close = smooth(0, 0.75, zoom)) {
    frame(dir);
    const put = (lamp, x, y, z) =>
      lamp.position.set(0, 0, 0).addScaledVector(east, x).addScaledVector(north, y).addScaledVector(dir, z);
    put(key, -2.6, 2.4, 2.6).add(target);
    put(rim, 2.6, 0.6, -2.6);
    put(fill, 2.5, -0.6, 2);
    key.target.position.copy(target);
    key.target.updateMatrixWorld();
    const s = 1.28 - 0.6 * close;
    const c = key.shadow.camera;
    if (c.right !== s) {
      c.left = c.bottom = -s;
      c.right = c.top = s;
      c.updateProjectionMatrix();
    }
  }

  let down = null;
  canvas.style.touchAction = 'pan-y'; // sideways drags turn the globe, up and down still scrolls the page
  canvas.addEventListener('pointerdown', (e) => {
    if (!controls.enabled || !e.isPrimary || e.button) return;
    down = [e.clientX, e.clientY];
    spin = [0, 0];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!down || !controls.enabled || trip) return;
    const speed = (2.2 * (1 - zoom) + 0.5 * zoom) / canvas.clientHeight;
    spin = [(down[0] - e.clientX) * speed, (e.clientY - down[1]) * speed];
    down = [e.clientX, e.clientY];
    turn(...spin);
  });
  for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => (down = null));

  const clock = new THREE.Clock(false);
  let raf = 0;
  let t = 0;

  // what assembly.js needs to take the globe apart and put it back
  // prettier-ignore
  const parts = {
    scene, camera, renderer, composer, bloom, bloomStrength: bloom.strength, controls, light, world, lands: world.lands, core, coreRadius: CORE,
    layers, glow, crown, stars, pool, key, rim, softLight, noise: NOISE, uniforms: { t: time, beat, flood, weld, front, from, on, rings },
    film: null, // while it plays: { frame(), apart }
    quality: 1, // share of the usual pixels
    view: { distance: 5, x: 0, y: 0, W: 1, H: 1 },
    resize, aim, compile, setClock: (v) => (t = v),
    resetCamera: () => (above.copy(START), resize()),
    /** Carry on from wherever the film left the camera. */
    takeCamera: () => (above.copy(camera.position).normalize(), (zoom = 0), (trip = null), (spin = [0, 0])),
  };

  function resize() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!W || !H) return;
    const ratio = Math.min(devicePixelRatio || 1, maxRatio) * parts.quality;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(ratio);
    composer.setSize(W, H);
    camera.aspect = W / H;
    // desktop: globe to the right of the title. Phones: below it, filling the width.
    const radius = phone() ? Math.min(W * 0.47, H * 0.33) : Math.min(H * 0.44, W * 0.27);
    const distance =
      1.13 / Math.sin(Math.atan((radius / (H / 2)) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
    Object.assign(parts.view, { distance, radius, W, H }, phone() ? { x: 0, y: -H * 0.13 } : { x: -W * 0.15, y: 0 });
    if (parts.film) return camera.updateProjectionMatrix();
    aim(1);
    stale = 2;
  }
  /** 0: the globe is in the middle of the stage. 1: it is where the page wants it. */
  function aim(k) {
    const { x, y, W, H, radius } = parts.view;
    // standing aside: only the left edge of the globe looks into the picture
    const edge = -(W / 2 - EDGE * W + radius * 1.13);
    camera.setViewOffset(W, H, (x + (edge - x) * smooth(0, 1, away)) * k, (y + raised * H * 0.36) * k, W, H);
    camera.updateProjectionMatrix();
  }

  // ---------- drawing ----------
  let stale = 2; // frames until the shadows are drawn again. 0: nothing moved
  let count = 0;
  let sharper = null; // the detailed lands, waiting for a quiet moment
  let struggling = false; // this machine had to leave out pixels
  let resting = false; // the page of a land is open in front of the globe
  const lit = new Float32Array(42);
  const last = { at: new THREE.Vector3(), zoom: 0 }; // where the camera was
  function visit(dt) {
    if (away !== awayTo) {
      const by = calm ? 1 : dt / 1.1;
      away = awayTo > away ? Math.min(awayTo, away + by) : Math.max(awayTo, away - by);
      aim(1);
    }
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.time);
      const e = trip.t * trip.t * (3 - 2 * trip.t);
      above.copy(trip.from).applyAxisAngle(trip.axis, trip.angle * e);
      // between two lands: rise, travel, come down again
      const rise = Math.sin(trip.t * Math.PI) * Math.min(0.5, trip.angle * 0.45) * Math.min(trip.zoom[0], trip.zoom[1]);
      zoom = trip.zoom[0] + (trip.zoom[1] - trip.zoom[0]) * e - rise;
      level = trip.level[0] + (trip.level[1] - trip.level[0]) * e;
      raised = trip.up[0] + (trip.up[1] - trip.up[0]) * e;
      back = trip.back[0] + (trip.back[1] - trip.back[0]) * e;
      aim(1);
      if (trip.t === 1) trip = null;
    } else if (!down) {
      if (Math.abs(spin[0]) + Math.abs(spin[1]) > 0.0002) {
        turn(...spin);
        spin = spin.map((x) => x * Math.exp(-dt * 4.5));
      }
      if (!chosen && !calm) turn(-dt * 0.047, 0); // a full turn takes a little over two minutes
    }
    for (let n = 1; n < 42; n++) {
      const goal = n === chosen ? 0.55 : n === pointed ? 0.8 : 0;
      if (Math.abs(goal - lit[n]) < 0.002 && lit[n] === goal) continue;
      lit[n] += (goal - lit[n]) * (1 - Math.exp(-dt * 9));
      if (Math.abs(goal - lit[n]) < 0.002) lit[n] = goal;
      world.glow(n, lit[n]);
    }
  }
  function sky(k) {
    haze.material.uniforms.k.value = k;
    haze.visible = k > 0;
  }
  function draw(dt) {
    count++;
    if (parts.film) {
      const { apart } = parts.film;
      parts.film.frame();
      if (!parts.film) return; // that was the last picture
      const { near = 0, looking } = parts.film;
      target.set(0, 0, 0);
      if (looking) target.copy(looking).multiplyScalar(near);
      lamps(above.copy(camera.position).normalize(), near);
      sky(near);
      world.look(camera, { all: apart, closeUp: near > 0.3 });
      renderer.shadowMap.needsUpdate = key.shadow.intensity > 0 && count % (parts.easy ? 8 : 3) === 0;
      return composer.render(dt);
    }
    t += dt;
    const p = calm ? 1 : (t % BEAT) / BEAT;
    time.value = calm ? 0 : t;
    beat.value = calm ? 0.15 : Math.exp(-p * 5) * (1 - Math.exp(-p * 60));
    glow.intensity = 1.2 + beat.value * 2;
    visit(dt);
    place();
    lamps(above);
    pool.position.copy(camera.position).setLength(1.6).negate(); // always on the far side
    pool.material.opacity = 1 - 0.65 * zoom;
    sky(smooth(0.45, 1, zoom));
    const changed = world.look(camera, { closeUp: zoom > 0.4 });
    // the globe turns so slowly that its shadows can be a few frames old
    if (last.at.distanceToSquared(above) > 1e-12 || last.zoom !== zoom) stale ||= trip || down ? 2 : 4;
    last.at.copy(above);
    last.zoom = zoom;
    if (stale && --stale === 0) renderer.shadowMap.needsUpdate = true;
    if (changed) renderer.shadowMap.needsUpdate = true;
    if (light) renderer.render(scene, camera);
    else composer.render(dt);
  }
  // fewer pixels on machines that can't keep up
  let slow = 0;
  let usual = 16; // milliseconds for a picture, evened out
  let before = null; // how it was before the last cut
  let hopeless = false; // cutting did not help
  function pace(ms) {
    if (parts.film || document.hidden || ms > 400) return;
    usual += (Math.min(ms, 100) - usual) * 0.05;
    if (before && slow < -60) {
      // a second later: did that help? If not, something else sets the pace (a battery, another window), so give it back
      const helped = usual < before.ms * 0.88;
      if (!helped) {
        parts.quality = before.quality;
        struggling = false;
        resize();
      }
      hopeless = !helped;
      before = null;
      slow = 0;
    }
    if (before) return void slow--;
    if (usual < 22) hopeless = false;
    slow = ms > 27 && !hopeless ? slow + 1 : Math.max(0, slow - 1);
    if (slow < (light ? 20 : 45) || parts.quality < 0.6) return;
    before = { ms: usual, quality: parts.quality };
    parts.quality *= 0.82;
    struggling = true;
    slow = 0;
    resize();
  }
  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = clock.getDelta();
    if (resting) return;
    pace(dt * 1000);
    if (sharper && !parts.film && !parts.busy && !trip && !down) swap();
    draw(Math.min(0.05, dt));
  }

  /** Get every shader ready for the picture the page draws. (What it draws into decides which shader that is.) */
  function compile(what) {
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(composer.readBuffer);
    const done = renderer.compileAsync?.(what, camera, scene);
    renderer.setRenderTarget(before);
    return done;
  }
  /** Hand the detailed lands to the graphics card piece by piece, one in each picture, so nobody sees it happen. */
  async function warm(next) {
    const nook = new THREE.WebGLRenderTarget(1, 1);
    const aside = new THREE.Scene();
    const eye = new THREE.Camera();
    const dot = new THREE.PointsMaterial({ size: 1 });
    for (const piece of next.parcels()) {
      await new Promise(requestAnimationFrame);
      // a single point drawn with it is enough to send all of it over. These are never disposed of: the lands use them
      const g = new THREE.BufferGeometry();
      if (piece.isIndex) g.setAttribute('position', next.ground.attributes.position).setIndex(piece.isIndex);
      else g.setAttribute('position', piece);
      g.setDrawRange(0, 1);
      g.boundingSphere = new THREE.Sphere();
      const p = new THREE.Points(g, dot);
      p.frustumCulled = false;
      aside.add(p);
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(nook);
      renderer.render(aside, eye);
      renderer.setRenderTarget(before);
      aside.remove(p);
    }
    await new Promise(requestAnimationFrame);
    next.cracks = findCracks(renderer, next);
    nook.dispose();
    dot.dispose();
  }
  /** Put the detailed lands where the light ones are. */
  function swap() {
    const old = [world, cracks];
    world = sharper;
    sharper = null;
    Object.assign(parts, { world, lands: world.lands });
    scene.remove(old[0].group);
    scene.add(world.group);
    cracks = world.cracks;
    for (const m of layers) m.material.uniforms.cracks.value = cracks.texture;
    // not now: what the two share would be thrown away as well, and made again in the next picture
    setTimeout(() => old.forEach((x) => x.dispose()), 6000);
    lit.forEach((k, n) => n && world.glow(n, k));
    stale = 2;
  }

  // ---------- choosing a land ----------
  const ray = new THREE.Raycaster();
  /** Fly to a land, or back to the whole globe (0). */
  function focus(n) {
    if (n === chosen) return;
    chosen = n;
    spin = [0, 0];
    const l = world.byNumber.get(n);
    const goal = l ? l.spot.clone() : above.clone();
    if (!l) {
      const lat = Math.min(1.02, Math.max(-1.02, Math.asin(above.y)));
      const flat = Math.hypot(above.x, above.z);
      goal.set((above.x / flat) * Math.cos(lat), Math.sin(lat), (above.z / flat) * Math.cos(lat));
    }
    const axis = above.clone().cross(goal);
    if (axis.lengthSq() < 1e-10) axis.set(0, 1, 0);
    const tall = Math.max(0, (l?.tall ?? 0) - 0.11);
    const height = (l?.level ?? level) + tall * 0.42;
    trip = {
      back: [back, l ? tall * 2.6 : back],
      t: 0,
      time: calm ? 0.01 : 1.7,
      from: above.clone(),
      axis: axis.normalize(),
      angle: above.angleTo(goal),
      zoom: [zoom, l ? 1 : 0],
      level: [zoom > 0.05 ? level : height, l ? height : level],
      up: [raised, l && phone() ? 1 : 0],
    };
  }

  new ResizeObserver(resize).observe(stage);
  resize();

  return {
    focus,
    /** Is this machine quick enough for the detailed lands? */
    fit: () => !light && !struggling && !parts.struggling,
    /** Take over the detailed lands from this file, as soon as nothing is moving. */
    async sharpen(file) {
      const next = await loadWorld(file, { ...shared, grain: world.grain }, { shadows: true });
      await compile(next.group);
      await warm(next);
      sharper = next;
    },
    /** Light the edge of a land (0: none). */
    point: (n) => (pointed = n),
    /** The land at this spot of the stage, or 0. */
    at(x, y) {
      if (parts.film || trip) return 0;
      ray.setFromCamera(new THREE.Vector2((x / parts.view.W) * 2 - 1, 1 - (y / parts.view.H) * 2), camera);
      return world.at(ray.ray);
    },
    /** Three photos of a land, as addresses for <img>: from above, up close, from the ground. Then the globe rests. */
    async photos(n) {
      const l = world.byNumber.get(n);
      const { quality } = parts;
      resting = true;
      camera.clearViewOffset();
      renderer.setPixelRatio(1);
      composer.setPixelRatio(1);
      const [W, H] = light ? [900, 600] : [1500, 1000];
      renderer.setSize(W, H, false);
      composer.setSize(W, H);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      const up = l.spot;
      frame(up);
      const [e, f] = [east.clone(), north.clone()];
      const tall = Math.max(0.05, l.tall);
      // how far, how low (0: straight down), from which side, how high to look
      const views = [
        [0.72 + tall * 1.5, 0.92, 0.35, tall * 0.25],
        [0.3 + tall * 1.25, 1.12, -0.75, tall * 0.42],
        [0.24 + tall * 0.95, 1.36, 1.05, tall * 0.55],
      ];
      const out = [];
      for (const [far, low, way, high] of views) {
        target.copy(up).multiplyScalar(l.level + high);
        camera.position
          .copy(target)
          .addScaledVector(up, far * Math.cos(low))
          .addScaledVector(f, -far * Math.sin(low) * Math.cos(way))
          .addScaledVector(e, far * Math.sin(low) * Math.sin(way));
        const ground = world.high(camera.position) + 0.05; // never inside a hill
        if (camera.position.length() < ground) camera.position.setLength(ground);
        camera.up.copy(up);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        lamps(up, 1);
        frame(up);
        sky(1);
        world.look(camera, { closeUp: true });
        renderer.shadowMap.needsUpdate = true;
        composer.render(0);
        out.push(canvas.toDataURL('image/jpeg', 0.88));
        await new Promise((done) => setTimeout(done));
      }
      parts.quality = quality;
      return out;
    },
    /** Move the globe to the right edge of the stage, or back. */
    aside(yes) {
      awayTo = yes ? 1 : 0;
    },
    pause() {
      resting = true;
    },
    photosDone() {
      resting = false;
      resize();
    },
    /** Get ready to be put together on screen. See prepareAssembly. */
    assemble(options) {
      chosen = pointed = 0;
      zoom = raised = 0;
      trip = null;
      parts.busy = true; // from here on the lands are the film's
      return import('./assembly.js').then((m) => m.prepareAssembly(parts, options)).finally(() => (parts.busy = false));
    },
    start() {
      if (raf) return;
      resize();
      clock.start();
      loop();
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      clock.stop();
    },
  };
}
