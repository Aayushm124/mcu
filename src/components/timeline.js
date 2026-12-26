import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import anime from 'animejs/lib/anime.es.js';
import { $, esc, calm, mobile } from '../lib/utils.js';
import { DATA, typeLabel } from '../lib/data.js';
import PHASES from '../data/phases.js';
import { cardHTML } from './card.js';
import { openDetail } from './detail.js';
import { buildIncursion } from './incursion.js';
import { buildGathering } from './gathering.js';
import { buildAssembling } from './assembling.js';
import { buildFracture } from './fracture.js';

/*
  The timeline tree, built from the "3D Luminous Timeline Tree" concept model:
  - 78 braided strands (woven dark-green thread with black patches) twist up the trunk and curl out into three boughs.
  - 54 tangled root filaments, a breathing emerald heart glow, ground mist and drifting pollen.
  - Three volumetric nebula clouds: rose-emerald (left, Phase 4), amber-chartreuse (middle, Phase 6), aqua-emerald (right, Phase 5).
  - Titles are white-gold star flares: Phases 1–3 around the trunk, Phases 4–6 inside their bough's cloud.
  Hover a star for its watch-before threads; pick a phase to fly to it. First view: light threads, flash, the tree grows.
*/

const SEEN_KEY = 'mcu-reel-tree-seen';
const UP = new THREE.Vector3(0, 1, 0);
const TARGET = new THREE.Vector3(0, 1.4, 0);
const BG = new THREE.Color(0x000000); // pure black: the output pass re-encodes colours, so a dark grey would render lighter
const RADIAL = 8; // tube radial segments
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOutBack = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

// seeded random so the tree has the same shape on every visit
let seed = 7;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

let section, stage, canvas, renderer, scene, camera, composer, controls, tree, streaks, mist, pathGroup;
const G = {}; // layers: strands, roots, clouds, mist, lights
const heart = {}; // inner glow sprites
const pollenClouds = [];
const mistSheets = [];
let incursionTex = null; // textures for the Phase 6 incursion
let crystalEnv = null; // reflections for the Phase 3 crystals
const clock = new THREE.Clock();
const growables = []; // tubes that grow with drawRange: { mesh, start, dur, count, step }
const fades = []; // materials that fade in during growth: { mat, base, start, dur }
const nodes = []; // one per title
const nodeByIndex = new Map();
const phaseObj = {}; // per phase: { mats, anchor, label, emblem, colour }
const growth = { g: 1 };
let growing = false;
let streakBoost = 0;
let hovered = null;
let selected = null;
let focusPhase = null;
let ready = false;
let seq = 0;
let raf = 0;
let visible = false;

const byPhase = (p) => DATA.filter((x) => x.phase === p).sort((a, b) => a.date - b.date);

// ---------- building blocks ----------

const glowMat = (colour, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

/** A tube along points that grows from start to start+dur of the growth timeline. */
function tube(points, radius, colour, opacity, start, dur, phase, segments = 64, radial = RADIAL) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const mesh = new THREE.Mesh(geo, glowMat(colour, opacity));
  tree.add(mesh);
  growables.push({ mesh, start, dur, count: geo.index.count, step: radial * 6 });
  if (phase) phaseObj[phase].mats.push({ mat: mesh.material, base: opacity });
  return curve;
}

/** A fading material record: opacity rises from 0 to base between start and start+dur. */
function fadeIn(mat, base, start, dur, phase) {
  const rec = { mat, base, start, dur };
  mat.opacity = 0;
  fades.push(rec);
  if (phase) phaseObj[phase].mats.push(rec);
  return rec;
}

// ---------- the model: procedural textures ----------

function radialTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, col] of stops) grd.addColorStop(o, col);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Textures rendered in Blender (see tools/blender/render_textures.py), served from public/textures.
const texLoader = new THREE.TextureLoader();
function blenderTexture(name, onLoad) {
  const t = texLoader.load(`./textures/${name}`, onLoad);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Deep emerald radial gradient behind the tree (shown until the Blender backdrop loads). */
function makeBackground() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(256, 246, 0, 256, 256, 362);
  grd.addColorStop(0, '#072218');
  grd.addColorStop(0.48, '#03110c');
  grd.addColorStop(1, '#010504');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Crisp four-point star flare for the title lights and pollen. */
function makeStarTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 60);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,250,220,.85)');
  grd.addColorStop(0.45, 'rgba(110,231,183,.25)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  g.translate(64, 64);
  for (let r = 0; r < 2; r++) {
    g.rotate((r * Math.PI) / 2);
    const s = g.createLinearGradient(-60, 0, 60, 0);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(0.5, 'rgba(255,255,255,.95)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(-60, -1.6, 120, 3.2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Woven thread: twisted plies and fibres in dark forest green with mottled black patches, plus a bump map. */
function makeThreadTextures() {
  const size = 256;
  const cc = document.createElement('canvas');
  const bc = document.createElement('canvas');
  cc.width = cc.height = bc.width = bc.height = size;
  const cx = cc.getContext('2d');
  const bx = bc.getContext('2d');
  const ci = cx.createImageData(size, size);
  const bi = bx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const ply = Math.sin((u * 14 + v * 6) * Math.PI * 2);
      const fibre = Math.sin((v * 42 + Math.sin(u * 18) * 0.35) * Math.PI * 2);
      const cross = Math.cos((u * 28 - v * 4) * Math.PI * 2);
      const height = (ply * 0.52 + fibre * 0.33 + cross * 0.15 + 1) * 0.5;
      const patch =
        Math.sin(u * Math.PI * 6) * Math.cos(v * Math.PI * 4) * 0.6 + Math.sin((u * 11 - v * 3) * Math.PI * 2) * 0.4;
      const blend = patch < -0.14 ? Math.max(0.06, (patch + 1) * 0.22) : Math.min(1, 0.48 + (patch + 0.14) * 0.55);
      const shade = (0.35 + height * 0.65) * blend;
      const i = (y * size + x) * 4;
      ci.data[i] = 14 * shade;
      ci.data[i + 1] = 145 * shade;
      ci.data[i + 2] = 78 * shade;
      ci.data[i + 3] = 255;
      const b = THREE.MathUtils.clamp(height * 255, 0, 255);
      bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = b;
      bi.data[i + 3] = 255;
    }
  }
  cx.putImageData(ci, 0, 0);
  bx.putImageData(bi, 0, 0);
  const colorTex = new THREE.CanvasTexture(cc);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  const bumpTex = new THREE.CanvasTexture(bc);
  for (const t of [colorTex, bumpTex]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(14, 2);
  }
  return { colorTex, bumpTex };
}

// ---------- the model: tree ----------

const LITE = innerWidth < 700; // fewer strands and particles on small screens
const GREEN_MIX = 0.82; // the model's green-dominant colour story
const CORE_RADIANCE = 1.25;
const CLOUD_BLOOM = 1.15;
const TRUNK_TOP = new THREE.Vector3(0, 1.4, 0);
// bough cloud centres: left (rose-emerald), middle (amber-chartreuse), right (aqua-emerald)
const BOUGH_CENTRES = [new THREE.Vector3(-3.8, 3.6, 0), new THREE.Vector3(0, 4.7, 0), new THREE.Vector3(3.8, 3.5, 0)];
const BOUGH_PHASE = [4, 6, 5]; // which Multiverse phase lives on each bough
const TRUNK_BANDS = { 1: [-1.55, -0.75], 2: [-0.6, 0.3], 3: [0.45, 1.3] };
const hex = (h) => new THREE.Color(h);

/** The model's strand colour by height (0 = trunk base, 1 = bough tip), blended toward its green palette. */
function strandColour(h, b, out) {
  const A = new THREE.Color();
  const B = new THREE.Color();
  if (h < 0.28) A.setHex(0x0e7490).lerp(hex(0x4c1d95), h / 0.28);
  else if (h < 0.58) A.setHex(0x4c1d95).lerp(hex(0x92400e), (h - 0.28) / 0.3);
  else A.setHex(0x92400e).lerp(hex([0x9d174d, 0x9a3412, 0x115e59][b]), Math.min(1, (h - 0.58) / 0.42));
  if (h < 0.32) B.setHex(0x052e16).lerp(hex(0x065f46), h / 0.32);
  else if (h < 0.62) B.setHex(0x065f46).lerp(hex(0x15803d), (h - 0.32) / 0.3);
  else B.setHex(0x166534).lerp(hex([0x831843, 0x78350f, 0x064e3b][b]), Math.min(1, (h - 0.62) / 0.38) * 0.35);
  return out.copy(A).lerp(B, GREEN_MIX);
}

// Shared "charge" state: a glowing front that climbs from the trunk base out to every tip.
const charge = { uCharge: { value: 0 }, uTime: { value: 0 }, uLevel: { value: 1 }, uResid: { value: 0 } };
const CHARGE_PERIOD = 3; // seconds between surges
const CHARGE_CLIMB = 2.2; // seconds for the front to reach the tips
const CHARGE_REST = 0.3; // glow left on the strands between surges
let chargeStart = -1;
let seedN = 0;

function threadMaterial(thread, emissive, intensity, bump, glow = 1, rate = 1) {
  const m = new THREE.MeshStandardMaterial({
    map: thread.colorTex,
    bumpMap: thread.bumpTex,
    bumpScale: bump,
    roughness: 0.88,
    metalness: 0.04,
    vertexColors: true,
    emissive: new THREE.Color(emissive),
    emissiveMap: thread.colorTex,
    emissiveIntensity: intensity,
  });
  const own = { uGlow: { value: glow }, uRate: { value: rate }, uSeed: { value: (seedN++ * 7.31) % 40 } };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, charge, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vAlong;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvAlong = uv.x;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vAlong;\nuniform float uCharge, uTime, uGlow, uRate, uSeed, uLevel, uResid;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          float front = uCharge * uRate;
          float charged = 1.0 - smoothstep(front - 0.03, front + 0.01, vAlong);
          float edge = exp(-pow((vAlong - front) * 16.0, 2.0)) * step(0.0, front) * (1.0 - smoothstep(1.02, 1.12, front));
          float flow = pow(0.5 + 0.5 * sin(vAlong * 24.0 - uTime * 4.2 + uSeed), 6.0);
          float hum = 0.75 + 0.25 * sin(uTime * 1.6 + uSeed * 0.7);
          vec3 energy = mix(vec3(0.12, 1.0, 0.55), vec3(0.75, 1.0, 0.45), smoothstep(0.4, 1.0, vAlong));
          float tex = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
          float body = clamp(0.3 + tex * 14.0, 0.3, 1.0);
          totalEmissiveRadiance += energy * (max(charged * uLevel, uResid) * (0.2 * hum + 0.55 * flow) * body + edge * vec3(1.5, 1.35, 1.15) * (0.4 + 0.6 * body)) * uGlow;
        }`,
      );
  };
  return m;
}

function runCharge(instant = false) {
  charge.uLevel.value = 1;
  if (instant) {
    chargeStart = -1;
    charge.uCharge.value = 1.2;
    charge.uResid.value = CHARGE_REST;
    return;
  }
  charge.uCharge.value = 0;
  charge.uResid.value = 0;
  chargeStart = clock.elapsedTime;
}

function stopCharge() {
  chargeStart = -1;
  charge.uCharge.value = 0;
  charge.uResid.value = 0;
  charge.uLevel.value = 1;
}

/** Every CHARGE_PERIOD seconds a fresh front climbs the trunk and runs out to every tip, then eases back. */
function updateCharge(t) {
  if (chargeStart < 0) return;
  const e = t - chargeStart;
  const c = e % CHARGE_PERIOD;
  const k = Math.min(c / CHARGE_CLIMB, 1);
  charge.uCharge.value = (0.5 - 0.5 * Math.cos(Math.PI * k)) * 1.2;
  if (c < CHARGE_CLIMB) {
    charge.uLevel.value = 1;
  } else {
    const f = (c - CHARGE_CLIMB) / (CHARGE_PERIOD - CHARGE_CLIMB);
    charge.uLevel.value = 1 - (1 - CHARGE_REST) * f;
    charge.uResid.value = CHARGE_REST;
  }
}

/** Braided strands: each twists up the trunk, then curls out into one of the three boughs. */
function buildStrands(thread) {
  const total = LITE ? 45 : 78;
  const c = new THREE.Color();
  for (let i = 0; i < total; i++) {
    const b = i % 3;
    const target = BOUGH_CENTRES[b];
    const baseAngle = (i / total) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const braid = 1.65 + (rand() - 0.5) * 0.35;
    const r0 = 0.38 + rand() * 0.38;
    const subA = rand() * Math.PI * 2;
    const subE = (rand() - 0.32) * 1.65;
    const subS = 0.7 + rand() * 2.15;
    const end = new THREE.Vector3(target.x + Math.cos(subA) * subS, target.y + subE, target.z + Math.sin(subA) * subS);
    const pts = [];
    for (let s = 0; s <= 36; s++) {
      const u = s / 36;
      if (u < 0.48) {
        const t = u / 0.48;
        const waist = 1 - 0.44 * Math.sin(t * Math.PI * 0.85);
        const a = baseAngle + t * Math.PI * braid * (i % 2 === 0 ? 1 : -0.85);
        pts.push(new THREE.Vector3(Math.cos(a) * r0 * waist, -1.7 + t * 3.1, Math.sin(a) * r0 * waist));
      } else {
        const t = (u - 0.48) / 0.52;
        const top = pts[pts.length - 1];
        const e = t * t * (3 - 2 * t);
        const amp = Math.sin(t * Math.PI) * 0.42;
        pts.push(
          new THREE.Vector3(
            THREE.MathUtils.lerp(top.x, end.x, e) + Math.cos(baseAngle * 3 + t * 5) * amp,
            THREE.MathUtils.lerp(top.y, end.y, e) +
              Math.sin(baseAngle * 2 + t * 4) * amp * 0.6 +
              Math.sin(t * Math.PI * 0.5) * 0.55,
            THREE.MathUtils.lerp(top.z, end.z, e) + Math.sin(baseAngle * 3 + t * 5) * amp,
          ),
        );
      }
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, i % 4 === 0 ? 0.064 : 0.042, 8, false);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const phase = rand() * Math.PI * 2;
    const rad = THREE.MathUtils.clamp(CORE_RADIANCE * 0.72, 0.3, 1.15);
    for (let v = 0; v < pos.count; v++) {
      const h = THREE.MathUtils.clamp((pos.getY(v) + 1.8) / 7.2, 0, 1);
      strandColour(h, b, c);
      const noise = Math.sin(h * 38 + phase * 3.2) * 0.55 + Math.cos(h * 19 - phase * 1.9 + (v % 8) * 0.4) * 0.45;
      const k = (noise < -0.12 ? 0.07 : THREE.MathUtils.clamp(0.45 + (noise + 0.12) * 0.65, 0.35, 0.95)) * rad;
      col.set([c.r * k, c.g * k, c.b * k], v * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, threadMaterial(thread, 0x042f1e, 0.28 * CORE_RADIANCE, 0.048, 1, 1));
    G.strands.add(mesh);
    growables.push({ mesh, start: 0.02 + (i / total) * 0.05, dur: 0.6, count: geo.index.count, step: 48 });
  }
}

/** Tangled root filaments spreading out and down, fading into the mist. */
function buildRoots(thread) {
  const total = LITE ? 30 : 54;
  const inSpec = hex(0x0e7490);
  const outSpec = hex(0x083344);
  const inGreen = hex(0x065f46);
  const outGreen = hex(0x022c22);
  const A = new THREE.Color();
  const B = new THREE.Color();
  for (let i = 0; i < total; i++) {
    const angle = (i / total) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const r0 = 0.35 + rand() * 0.45;
    const spread = 2.8 + rand() * 4.2;
    const drop = -2.4 - rand() * 1.65;
    const pts = [];
    for (let s = 0; s <= 22; s++) {
      const t = s / 22;
      const r = THREE.MathUtils.lerp(r0, spread, 1 - Math.pow(1 - t, 2.2));
      const a = angle + Math.sin(t * 7 + i) * 0.25 * t * 0.4;
      const y = THREE.MathUtils.lerp(-1.62, drop, Math.pow(t, 0.78)) + Math.cos(t * 9 + i) * 0.14 * t;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, i % 3 === 0 ? 0.052 : 0.034, 7, false);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const phase = rand() * Math.PI * 2;
    for (let v = 0; v < pos.count; v++) {
      const d = THREE.MathUtils.clamp(Math.hypot(pos.getX(v), pos.getZ(v)) / 6.8, 0, 1);
      const fade = Math.pow(1 - d, 1.25);
      const patch = Math.sin(d * 28 + phase * 2.7) * Math.cos(d * 15 - phase) < -0.15 ? 0.08 : 0.85;
      A.copy(inSpec).lerp(outSpec, d);
      B.copy(inGreen).lerp(outGreen, d);
      A.lerp(B, GREEN_MIX).multiplyScalar(fade * patch);
      col.set([A.r, A.g, A.b], v * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, threadMaterial(thread, 0x022417, 0.35, 0.042, 0.5, 1.6));
    G.roots.add(mesh);
    growables.push({ mesh, start: rand() * 0.04, dur: 0.22, count: geo.index.count, step: 42 });
  }
}

/** A cloud of particles around a centre, with per-particle colours. */
function particleCloud(centre, count, radius, power, squash, colourFn, material, group) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const baseY = new Float32Array(count);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    const r = Math.pow(rand(), power) * radius;
    const x = centre.x + r * Math.sin(ph) * Math.cos(th) * squash[0];
    const y = centre.y + r * Math.cos(ph) * squash[1];
    const z = centre.z + r * Math.sin(ph) * Math.sin(th) * squash[2];
    pos.set([x, y, z], i * 3);
    baseY[i] = y;
    phase[i] = rand() * Math.PI * 2;
    const c = colourFn(i, rand());
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, material);
  pts.userData = { baseY, phase };
  group.add(pts);
  return pts;
}

const additivePoints = (map, size, opacity) =>
  new THREE.PointsMaterial({
    size,
    map,
    vertexColors: true,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

function buildCanopy(smokeTex, starTex) {
  const nebula = LITE ? 100 : 174; // per bough
  const pollen = LITE ? 170 : 300;
  BOUGH_CENTRES.forEach((centre, b) => {
    const p = BOUGH_PHASE[b];
    const B = BOUGH[p];
    // volumetric nebula cloud
    const nebColour = (i, seed) => {
      const A = hex([0xff2e93, 0xff7714, 0x2dd4bf][b]);
      const G2 =
        b === 0
          ? hex(seed > 0.36 ? 0xf472b6 : 0x10b981).lerp(hex(0x34d399), 0.45)
          : b === 1
            ? hex(seed > 0.52 ? 0xf59e0b : 0x22c55e).lerp(hex(0x4ade80), 0.55)
            : hex(0x10b981).lerp(hex(0x6ee7b7), seed * 0.7);
      return A.lerp(G2, GREEN_MIX);
    };
    // each bough mixes the three Blender smoke renders so no puff repeats too often
    smokeTex.forEach((tex, v) => {
      const nm = additivePoints(tex, 2.7, 0);
      particleCloud(centre, Math.round(nebula / 3), 2.85, 0.58, [1.15, 0.88, 1.1], nebColour, nm, G.clouds);
      fadeIn(nm, 0.3 * CLOUD_BLOOM, B.start + 0.08 + v * 0.02, 0.3, p);
    });
    // sparkling pollen
    const polColour = (i) => {
      const A = hex([0xff77bc, 0xffb74d, 0x67e8f9][b]);
      const G2 = hex(
        b === 0 ? (i % 3 === 0 ? 0xf9a8d4 : 0x6ee7b7) : b === 1 ? (i % 3 === 0 ? 0xfde047 : 0x86efac) : 0x6ee7b7,
      );
      return A.lerp(G2, GREEN_MIX);
    };
    const pm = additivePoints(starTex, 0.24, 0);
    pollenClouds.push(particleCloud(centre, pollen, 3.45, 0.45, [1.25, 0.95, 1.25], polColour, pm, G.clouds));
    fadeIn(pm, Math.min(1, 0.75 * CLOUD_BLOOM), B.start + 0.14, 0.3, p);
  });
}

/** Ground-hugging mist drifting around the roots. */
function buildMist(cloudTex, mistTex) {
  const n = LITE ? 150 : 260;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const baseX = new Float32Array(n);
  const phase = new Float32Array(n);
  const c = hex(0x164e63).lerp(hex(0x065f46), GREEN_MIX);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const d = 1.2 + rand() * 8.5;
    const x = Math.cos(a) * d;
    pos.set([x, -2.4 - rand() * 1.9, Math.sin(a) * d], i * 3);
    baseX[i] = x;
    phase[i] = rand() * Math.PI * 2;
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = additivePoints(cloudTex, 3.6, 0);
  mist = new THREE.Points(geo, mat);
  mist.userData = { baseX, phase };
  G.mist.add(mist);
  fadeIn(mat, 0.1, 0, 0.3, null);

  // wide, wispy mist sheets rendered in Blender, drifting slowly around the roots
  const sheetMat = new THREE.SpriteMaterial({
    map: mistTex,
    color: c.clone().multiplyScalar(1.6),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  fadeIn(sheetMat, 0.55, 0, 0.35, null);
  for (let i = 0; i < (LITE ? 18 : 32); i++) {
    const a = rand() * Math.PI * 2;
    const d = 0.8 + rand() * 7.5;
    const s = new THREE.Sprite(sheetMat);
    s.position.set(Math.cos(a) * d, -2.7 - rand() * 1.5, Math.sin(a) * d);
    const w = 4 + rand() * 4.5;
    s.scale.set(w, w * 0.375, 1);
    G.mist.add(s);
    mistSheets.push({ s, x: s.position.x, phase: rand() * Math.PI * 2 });
  }
}

/** Inner heart glow behind the braided trunk, gently breathing. */
function buildHeart(cloudTex) {
  const coreMat = new THREE.SpriteMaterial({
    map: cloudTex,
    color: hex(0x059669).lerp(hex(0x10b981), GREEN_MIX),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  heart.core = new THREE.Sprite(coreMat);
  heart.core.position.set(0, -0.1, -0.65);
  const haloMat = coreMat.clone();
  haloMat.color = hex(0x064e3b).lerp(hex(0x047857), GREEN_MIX);
  heart.halo = new THREE.Sprite(haloMat);
  heart.halo.position.set(0, 0.2, -0.9);
  G.strands.add(heart.core, heart.halo);
  fadeIn(coreMat, Math.min(0.32, 0.22 * CORE_RADIANCE), 0.12, 0.25, null);
  fadeIn(haloMat, Math.min(0.26, 0.18 * CORE_RADIANCE), 0.12, 0.25, null);
}

/** A title as a white-gold star caught in the branches, with a soft aura in its phase colour. */
function addNode(x, pos, phase, start, starTex, cloudTex) {
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: starTex,
      color: 0xfff7cc,
      transparent: true,
      opacity: x.upcoming ? 0.6 : 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const aura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: cloudTex,
      color: PHASES[phase - 1].colour,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.position.copy(pos);
  aura.position.copy(pos);
  const core = new THREE.Object3D(); // kept for growth scaling
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.copy(pos);
  G.lights.add(aura, glow, hit);
  const node = { x, pos, core, glow, aura, hit, start, phase, glowBase: x.upcoming ? 0.55 : 0.72, boost: 0 };
  hit.userData.node = node;
  nodes.push(node);
  nodeByIndex.set(x.i, node);
  phaseObj[phase].mats.push({ mat: glow.material, base: glow.material.opacity });
  phaseObj[phase].mats.push({ mat: aura.material, base: aura.material.opacity });
}

const BOUGH = {
  4: { start: 0.34 },
  5: { start: 0.38 },
  6: { start: 0.42 },
};

function buildTree() {
  tree = new THREE.Group();
  scene.add(tree);
  for (const k of ['strands', 'roots', 'clouds', 'mist', 'lights']) tree.add((G[k] = new THREE.Group()));

  const cloudTex = radialTexture([
    [0, 'rgba(255,255,255,.95)'],
    [0.25, 'rgba(255,255,255,.55)'],
    [0.6, 'rgba(255,255,255,.14)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const starTex = makeStarTexture();
  const thread = makeThreadTextures();

  PHASES.forEach((P) => {
    phaseObj[P.phase] = { mats: [], colour: new THREE.Color(P.colour), meta: P };
  });

  buildRoots(thread);
  buildStrands(thread);
  buildHeart(cloudTex);
  const smokeTex = [0, 1, 2].map((i) => blenderTexture(`smoke_${i}.webp`));
  buildCanopy(smokeTex, starTex);
  buildMist(cloudTex, blenderTexture('mist.webp'));

  // extra ambient stars scattered through the branches
  const n = 36;
  const sp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = BOUGH_CENTRES[i % 3];
    sp.set([c.x * (0.35 + rand() * 0.7) + (rand() - 0.5) * 2.2, 0.6 + rand() * 4.4, (rand() - 0.5) * 2.4], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sm = new THREE.PointsMaterial({
    size: 0.65,
    map: starTex,
    color: 0xfff3b0,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  G.lights.add(new THREE.Points(sg, sm));
  fadeIn(sm, 0.92, 0.6, 0.25, null);

  // titles: Infinity Saga stars around the braided trunk
  for (const p of [1, 2, 3]) {
    const [y0, y1] = TRUNK_BANDS[p];
    const list = byPhase(p);
    list.forEach((x, k) => {
      const f = list.length > 1 ? k / (list.length - 1) : 0.5;
      const y = y0 + (y1 - y0) * f;
      const a = k * 2.39996 + p * 1.3;
      const r = 0.9 + rand() * 0.4;
      addNode(
        x,
        new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
        p,
        0.08 + ((y + 1.7) / 3.1) * 0.24,
        starTex,
        cloudTex,
      );
    });
    const side = p === 2 ? 1 : -1;
    phaseObj[p].anchor = new THREE.Vector3(side * 2, (y0 + y1) / 2, 0.3);
  }

  // titles: Multiverse Saga stars inside the bough clouds
  BOUGH_CENTRES.forEach((centre, b) => {
    const p = BOUGH_PHASE[b];
    const list = byPhase(p);
    list.forEach((x, k) => {
      const t = 0.3 + (0.75 * k) / Math.max(1, list.length - 1);
      const along = TRUNK_TOP.clone().lerp(centre, Math.min(1, t));
      const spread = 0.4 + t * 1.3;
      const off = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5)
        .normalize()
        .multiplyScalar(spread * (0.4 + rand() * 0.6));
      addNode(x, along.add(off), p, BOUGH[p].start + t * 0.25, starTex, cloudTex);
    });
    phaseObj[p].anchor = centre.clone().add(new THREE.Vector3(0, 2.3, 0));
  });

  pathGroup = new THREE.Group();
  scene.add(pathGroup);
  incursionTex = {
    home: blenderTexture('planet_home.webp'),
    other: blenderTexture('planet_other.webp'),
    clouds: blenderTexture('clouds.webp'),
    glow: cloudTex,
    star: starTex,
  };
  buildEmblems();
}

// ---------- phase emblems (plan 1: each phase's own 3D motif) ----------

const PULL = 1.4; // how far in front of the branch the Phase 1 and 4 scenes stand
const phaseDistance = () => (stage.clientWidth < 700 ? 11 : 6);

/** How much of the scene is visible beside the panel at the distance of the Phase 1 and 4 scenes, in scene units. */
function phaseView() {
  const W = stage.clientWidth;
  const phone = W <= 700;
  const height = 2 * (phaseDistance() - PULL) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const free = phone ? W : W - ($('tl-panel').offsetWidth || 0) - 32;
  return { width: (height * free) / stage.clientHeight, phone };
}

/** The direction a phase is viewed from, and the turn that makes something face it. */
function towardsCamera(p) {
  const out = new THREE.Vector3(phaseObj[p].anchor.x, 0, phaseObj[p].anchor.z);
  if (out.lengthSq() < 0.01) out.set(0, 0, 1);
  out.normalize();
  return { out, facing: Math.atan2(out.x, out.z) };
}

function buildEmblems() {
  const make = {
    // Assembling: the word HEROES, built from metal pieces, one letter per film
    1: (c) => {
      const { out, facing } = towardsCamera(1);
      const e = buildAssembling(
        { glow: incursionTex.glow, star: incursionTex.star, env: crystalEnv },
        { colour: c, films: byPhase(1).map((x) => x.title), view: phaseView, facing, calm },
      );
      // in front of the trunk, on the camera's side; lower on phones, where the header covers the top
      e.children[0].position
        .copy(out)
        .multiplyScalar(PULL)
        .setY(innerWidth < 700 ? -0.55 : 0.2);
      return e;
    },
    // Expanding: a ringed world
    2: (c) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 20), glowMat(c, 0.85)));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.02, 8, 80), glowMat('#ffffff', 0.9));
      ring.rotation.x = 1.2;
      g.add(ring);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), glowMat('#ffffff', 1));
      g.add(moon);
      g.userData.spin = (t) => {
        ring.rotation.z = t * 0.4;
        moon.position.set(Math.cos(t * 1.5) * 0.9, Math.sin(t * 1.5) * 0.25, Math.sin(t * 1.5) * 0.9);
      };
      return g;
    },
    // The gathering: six faceted gems float, then are drawn together
    3: () => buildGathering({ glow: incursionTex.glow, star: incursionTex.star, env: crystalEnv }),
    // Fracture: a mirror breaks, and every shard looks into a different world
    4: (c) => {
      const { out, facing } = towardsCamera(4);
      const tex = { glow: incursionTex.glow, star: incursionTex.star };
      const e = buildFracture(tex, { colour: c, view: phaseView, facing, calm });
      e.children[0].position
        .copy(out)
        .multiplyScalar(PULL)
        .setY(innerWidth < 700 ? -1.05 : -0.3);
      return e;
    },
    // Quantum: nested orbits around a bright core
    5: (c) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), glowMat('#ffffff', 1)));
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42 + i * 0.13, 0.012, 6, 90), glowMat(c, 0.9));
        ring.rotation.set(i * 1.1, i * 0.7, 0);
        g.add(ring);
      }
      g.userData.spin = (t) =>
        g.children.slice(1).forEach((r, i) => {
          r.rotation.x += 0.01 * (i + 1);
          r.rotation.y += 0.007 * (3 - i);
        });
      return g;
    },
    // Incursions: an incursion, two Earths from different universes drifting into each other
    6: () => buildIncursion(incursionTex),
  };
  for (const P of PHASES) {
    const o = phaseObj[P.phase];
    const e = make[P.phase](P.colour);
    e.position.copy(o.anchor).add(new THREE.Vector3(0, 0.9, 0));
    e.scale.setScalar(0.001);
    e.visible = false;
    scene.add(e);
    o.emblem = e;
  }
}

// ---------- light threads for the opening ----------

function buildStreaks() {
  const n = innerWidth < 700 ? 110 : 190;
  const pos = new Float32Array(n * 6);
  const col = new Float32Array(n * 6);
  const data = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.6 + Math.random() * 7;
    const c = new THREE.Color(PHASES[i % 6].colour).lerp(new THREE.Color('#ffffff'), Math.random() * 0.4);
    data.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      y: -12 + Math.random() * 24,
      len: 0.6 + Math.random() * 2.4,
      sp: 2 + Math.random() * 4,
    });
    col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  streaks = new THREE.LineSegments(
    g,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  streaks.userData.data = data;
  streaks.visible = false;
  scene.add(streaks);
}

function updateStreaks(dt) {
  const p = streaks.geometry.attributes.position;
  streaks.userData.data.forEach((s, i) => {
    s.y += s.sp * dt * (1 + streakBoost * 7);
    if (s.y > 12) s.y = -12;
    const len = s.len * (1 + streakBoost * 2.5);
    p.setXYZ(i * 2, s.x, s.y, s.z);
    p.setXYZ(i * 2 + 1, s.x, s.y - len, s.z);
  });
  p.needsUpdate = true;
}

// ---------- growth ----------

function applyGrowth() {
  const g = growth.g;
  for (const t of growables) {
    const p = clamp01((g - t.start) / t.dur);
    t.mesh.geometry.setDrawRange(0, p >= 1 ? Infinity : Math.floor((t.count * p) / t.step) * t.step);
  }
  for (const f of fades) f.mat.opacity = f.base * clamp01((g - f.start) / f.dur);
  for (const n of nodes) {
    const p = clamp01((g - n.start) / 0.06);
    const s = p > 0 ? Math.max(0.001, easeOutBack(p)) : 0.001;
    n.grow = s;
  }
  if (g >= 1) growing = false;
}

// ---------- camera ----------

function overviewDistance() {
  const fov = THREE.MathUtils.degToRad(camera.fov / 2);
  // on narrow screens let the outer roots and cloud edges crop so the tree fills the frame
  const halfWidth = camera.aspect < 0.9 ? 4.6 : 7.4;
  return Math.max(6.45 / Math.tan(fov), halfWidth / (Math.tan(fov) * camera.aspect));
}

function fitOverview(keepDirection = true) {
  const dir = keepDirection ? camera.position.clone().sub(TARGET) : new THREE.Vector3(0, 0.05, 1);
  dir.y = Math.max(-0.2, Math.min(0.25, dir.normalize().y));
  dir.normalize();
  camera.position.copy(TARGET).addScaledVector(dir, overviewDistance());
  controls.target.copy(TARGET);
}

function flyTo(pos, target, duration = 1200) {
  if (calm) {
    // reduced motion: cut straight to the new view
    camera.position.copy(pos);
    controls.target.copy(target);
    return Promise.resolve();
  }
  const p0 = camera.position.clone();
  const t0 = controls.target.clone();
  const o = { t: 0 };
  anime.remove(o);
  return anime({
    targets: o,
    t: 1,
    duration,
    easing: 'easeInOutCubic',
    update: () => {
      camera.position.lerpVectors(p0, pos, o.t);
      controls.target.lerpVectors(t0, target, o.t);
    },
  }).finished;
}

function applyViewOffset() {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const panel = $('tl-panel');
  if (!focusPhase || panel.hidden) return camera.clearViewOffset();
  if (W > 700) camera.setViewOffset(W, H, (panel.offsetWidth + 16) / 2, 0, W, H);
  else camera.setViewOffset(W, H, 0, (panel.offsetHeight + 10) / 2, W, H);
}

// ---------- hover / watch threads ----------

function clearPaths() {
  for (const m of [...pathGroup.children]) {
    anime.remove(m.userData.anim);
    m.geometry.dispose();
    m.material.dispose();
    pathGroup.remove(m);
  }
  nodes.forEach((n) => (n.boost = 0));
}

function showPaths(node) {
  clearPaths();
  if (!node) return;
  node.boost = 1;
  node.x.before.forEach((y, k) => {
    const from = nodeByIndex.get(y.i);
    if (!from) return;
    from.boost = 0.7;
    const mid = from.pos.clone().lerp(node.pos, 0.5);
    mid.x *= 0.25;
    mid.z *= 0.25;
    const curve = new THREE.CatmullRomCurve3([from.pos, mid, node.pos]);
    const geo = new THREE.TubeGeometry(curve, 60, 0.026, 6, false);
    const mesh = new THREE.Mesh(geo, glowMat('#fff6c2', 0.95));
    const count = geo.index.count;
    geo.setDrawRange(0, 0);
    const a = { p: 0 };
    mesh.userData.anim = a;
    anime({
      targets: a,
      p: 1,
      delay: k * 70,
      duration: calm ? 1 : 650,
      easing: 'easeOutCubic',
      update: () => geo.setDrawRange(0, Math.floor((count * a.p) / 36) * 36),
    });
    pathGroup.add(mesh);
  });
}

function setHover(node) {
  if (node === hovered) return;
  hovered = node;
  canvas.classList.toggle('over-node', !!node);
  showPaths(node);
  const tip = $('tl-tip');
  if (!node) {
    tip.hidden = true;
    return;
  }
  const x = node.x;
  const n = x.before.length;
  tip.innerHTML = `<b>${esc(x.title)}</b><small>${x.year} · ${typeLabel(x)} · Phase ${x.phase}${
    n ? ` · ${n} to watch before` : ''
  }</small>`;
  tip.hidden = false;
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function pick(e) {
  const r = canvas.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(
    nodes.filter((n) => n.grow > 0.5).map((n) => n.hit),
    false,
  )[0];
  return hit ? hit.object.userData.node : null;
}

// ---------- phase focus ----------

function panelHTML(p) {
  const P = PHASES[p - 1];
  const list = byPhase(p);
  const films = list.filter((x) => x.type === 'film').length;
  const series = list.length - films;
  const y0 = list[0].year;
  const y1 = list[list.length - 1].year;
  return `
    <p class="tlp-saga">${P.saga} · Phase ${p}</p>
    <h3 class="tlp-name">${esc(P.name)}</h3>
    <p class="tlp-tag">${esc(P.tagline)}</p>
    ${p === 1 ? '<p class="tlp-note">Above the branch: six letters for six films. The word is only complete when the last one lands.</p>' : ''}
    ${p === 3 ? '<p class="tlp-note">Above the branch: six stones of light, drawn together as the saga reaches its end.</p>' : ''}
    ${p === 4 ? '<p class="tlp-note">Above the branch: a mirror breaks, and every shard looks into a different world.</p>' : ''}
    ${p === 6 ? '<p class="tlp-note">Above the branch: an incursion, as two Earths from different universes drift into each other.</p>' : ''}
    <div class="tlp-stats">
      <span>${films} film${films === 1 ? '' : 's'}</span>
      <span>${series} series</span>
      <span>${y0 === y1 ? y0 : `${y0}–${y1}`}</span>
    </div>
    <div class="tlp-rail">${list.map((x) => cardHTML(x)).join('')}</div>
    <div class="tlp-nav">
      ${p > 1 ? `<button type="button" data-ph="${p - 1}">← Phase ${p - 1}</button>` : ''}
      ${p < 6 ? `<button type="button" data-ph="${p + 1}">Phase ${p + 1} →</button>` : ''}
    </div>`;
}

function setDim(p) {
  for (const [k, o] of Object.entries(phaseObj)) {
    const on = !p || +k === p;
    o.mats.forEach(({ mat, base }) =>
      anime({ targets: mat, opacity: on ? base : base * 0.15, duration: 600, easing: 'easeOutQuad' }),
    );
  }
}

function showEmblem(p, on) {
  const e = phaseObj[p].emblem;
  anime.remove(e.scale);
  if (on) {
    e.visible = true;
    e.userData.reset?.();
  }
  anime({
    targets: e.scale,
    x: on ? 1 : 0.001,
    y: on ? 1 : 0.001,
    z: on ? 1 : 0.001,
    duration: calm ? 1 : on ? 1100 : 400,
    easing: on ? 'easeOutElastic(1, .6)' : 'easeInQuad',
    complete: () => {
      if (!on) e.visible = false;
    },
  });
}

export function focusOn(p) {
  if (!ready) return;
  if (focusPhase === p) return;
  if (focusPhase) showEmblem(focusPhase, false);
  focusPhase = p;
  const o = phaseObj[p];
  section.classList.add('focused');
  section.style.setProperty('--pc', o.meta.colour);
  document.querySelectorAll('.tl-chip').forEach((c) => c.setAttribute('aria-pressed', +c.dataset.ph === p));
  controls.autoRotate = false;
  setHover(null);
  setDim(p);
  showEmblem(p, true);

  const panel = $('tl-panel');
  $('tl-panel-body').innerHTML = panelHTML(p);
  panel.hidden = false;
  applyViewOffset();

  const target = o.anchor.clone().add(new THREE.Vector3(0, 0.3, 0));
  const out = new THREE.Vector3(o.anchor.x, 0, o.anchor.z);
  if (out.lengthSq() < 0.01) out.set(0, 0, 1);
  out.normalize();
  const dist = phaseDistance();
  flyTo(
    target
      .clone()
      .addScaledVector(out, dist)
      .add(new THREE.Vector3(0, 0.8, 0)),
    target,
  );
}

export function unfocus() {
  if (!focusPhase) return;
  showEmblem(focusPhase, false);
  focusPhase = null;
  section.classList.remove('focused');
  section.style.removeProperty('--pc');
  document.querySelectorAll('.tl-chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
  $('tl-panel').hidden = true;
  camera.clearViewOffset();
  setDim(null);
  const dir = camera.position.clone().sub(TARGET).setY(0.6).normalize();
  flyTo(TARGET.clone().addScaledVector(dir, overviewDistance()), TARGET.clone()).then(() => {
    if (!focusPhase && !calm) controls.autoRotate = true;
  });
}

// ---------- labels & tip follow the 3D scene ----------

const v = new THREE.Vector3();
function toScreen(pos) {
  v.copy(pos).project(camera);
  return { x: (v.x * 0.5 + 0.5) * stage.clientWidth, y: (-v.y * 0.5 + 0.5) * stage.clientHeight, behind: v.z > 1 };
}

function updateOverlay() {
  for (const o of Object.values(phaseObj)) {
    const s = toScreen(o.anchor);
    o.label.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%)`;
    o.label.classList.toggle('behind', s.behind);
  }
  const node = hovered || selected;
  if (node) {
    const s = toScreen(node.pos);
    $('tl-tip').style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, calc(-100% - 16px))`;
  }
}

// ---------- render loop ----------

let frameCount = 0;
function loop() {
  raf = requestAnimationFrame(loop);
  frameCount++;
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  charge.uTime.value = t;
  updateCharge(t);
  if (streaks.visible) updateStreaks(dt);
  if (growing) applyGrowth();

  for (const n of nodes) {
    const twinkle = 1 + Math.sin(t * 3 + n.x.i * 1.7) * 0.16;
    const s = (n.grow ?? 1) * n.glowBase * twinkle * (1 + n.boost * 0.9);
    n.glow.scale.setScalar(s);
    n.aura.scale.setScalar(s * 1.45);
  }
  if (focusPhase) phaseObj[focusPhase].emblem.userData.spin(t);

  // the heart breathes
  const beat = 1 + Math.sin(t * 2.2) * 0.12;
  heart.core.scale.set(2.9 * beat, 4.4 * beat, 1);
  heart.halo.scale.set(6.8 * (1 + Math.sin(t * 1.4) * 0.08), 7.2, 1);
  // pollen bobs, mist drifts (throttled on mobile to avoid per-frame GPU buffer uploads)
  if (!mobile || frameCount % 3 === 0) {
    for (const cloud of pollenClouds) {
      const pa = cloud.geometry.attributes.position;
      const { baseY, phase } = cloud.userData;
      for (let i = 0; i < pa.count; i++) pa.setY(i, baseY[i] + Math.sin(t * 1.3 + phase[i]) * 0.14);
      pa.needsUpdate = true;
    }
    const ma = mist.geometry.attributes.position;
    const { baseX, phase: mp } = mist.userData;
    for (let i = 0; i < ma.count; i++) ma.setX(i, baseX[i] + Math.sin(t * 0.35 + mp[i]) * 0.45);
    ma.needsUpdate = true;
  }
  for (const m of mistSheets) m.s.position.x = m.x + Math.sin(t * 0.3 + m.phase) * 0.6;

  controls.update();
  if (composer) composer.render();
  else renderer.render(scene, camera);
  updateOverlay();
}

function setRunning(on) {
  if (on && !raf) {
    clock.getDelta();
    raf = requestAnimationFrame(loop);
  } else if (!on && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}

// ---------- the opening sequence ----------

async function play(full) {
  const id = ++seq;
  const stillMe = () => id === seq;
  ready = false;
  unfocus();
  section.classList.remove('ready');
  $('tl-replay').hidden = true;
  clearPaths();
  setHover(null);
  controls.autoRotate = false;
  stopCharge();

  if (calm) {
    tree.visible = true;
    growth.g = 1;
    applyGrowth();
    fitOverview(false);
    return done();
  }

  if (full) {
    tree.visible = false;
    streaks.visible = true;
    streakBoost = 0;
    controls.enabled = false;
    camera.position.set(0, -0.5, 18);
    controls.target.set(0, 0, 0);
    const o = { z: 18, b: 0 };
    await anime({
      targets: o,
      z: 3,
      b: 1,
      duration: 2100,
      easing: 'easeInCubic',
      update: () => {
        camera.position.z = o.z;
        streakBoost = o.b;
      },
    }).finished;
    if (!stillMe()) return;
    anime({ targets: '#tl-flash', opacity: [0, 1, 0], duration: 750, easing: 'easeOutQuad' });
    await new Promise((r) => setTimeout(r, 160));
    if (!stillMe()) return;
    streaks.visible = false;
  }

  tree.visible = true;
  fitOverview(false);
  controls.enabled = true;
  growth.g = 0;
  growing = true;
  applyGrowth();
  await anime({ targets: growth, g: 1, duration: full ? 2900 : 1400, easing: 'easeInOutSine' }).finished;
  if (stillMe()) done();
}

function done() {
  growing = false;
  ready = true;
  section.classList.add('ready');
  $('tl-replay').hidden = false;
  if (!calm) controls.autoRotate = true;
  runCharge(calm);
}

// ---------- setup ----------

function onResize() {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  if (!W || !H) return;
  renderer.setSize(W, H, false);
  composer?.setSize(W, H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  if (focusPhase) applyViewOffset();
  else if (ready) fitOverview(true);
}

export function initTimeline() {
  section = $('timeline');
  stage = $('tl-stage');
  canvas = $('tl-canvas');

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  } catch {
    stage.innerHTML =
      '<p class="tl-nogl">Your browser can’t show the 3D timeline. You can still search any title above.</p>';
    return;
  }
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.15 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  scene = new THREE.Scene();
  scene.background = makeBackground();
  blenderTexture('backdrop.webp', (t) => (scene.background = t));
  // exponential green-black fog (density scaled for this camera's distance)
  scene.fog = new THREE.FogExp2(0x020b07, 0.028);
  // lighting for the matte, fibrous threads (intensities scaled for physically based lights)
  scene.add(new THREE.AmbientLight(0x0d3b2a, 1.35 * Math.PI));
  const key = new THREE.DirectionalLight(0x6ee7b7, 1.45 * Math.PI);
  key.position.set(4.5, 6, 5.5);
  const rim = new THREE.DirectionalLight(0x059669, 1.1 * Math.PI);
  rim.position.set(-5, 3, -4);
  const heartLight = new THREE.PointLight(0x10b981, 1.9 * Math.PI, 12, 1);
  heartLight.position.set(0, 0.3, 1.4);
  scene.add(key, rim, heartLight);
  camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
  if (!mobile) {
    composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.35, 0.4, 0.6));
    composer.addPass(new OutputPass());
  }

  controls = new OrbitControls(camera, canvas);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotateSpeed = 0.35;
  controls.minPolarAngle = 0.95;
  controls.maxPolarAngle = 1.95;
  canvas.style.touchAction = 'pan-y'; // let the page scroll vertically over the tree on touch screens

  // a soft studio environment for the crystals' reflections (used only by their materials)
  crystalEnv = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  buildTree();
  buildStreaks();
  tree.visible = false;

  // phase labels and chips
  const labels = $('tl-labels');
  const chips = $('tl-chips');
  for (const P of PHASES) {
    const b = document.createElement('button');
    b.className = 'tl-label';
    b.type = 'button';
    b.style.setProperty('--c', P.colour);
    b.innerHTML = `<small>Phase ${P.phase}</small><b>${esc(P.name)}</b>`;
    b.addEventListener('click', () => focusOn(P.phase));
    labels.append(b);
    phaseObj[P.phase].label = b;

    const c = document.createElement('button');
    c.className = 'tl-chip';
    c.type = 'button';
    c.dataset.ph = P.phase;
    c.style.setProperty('--c', P.colour);
    c.setAttribute('aria-pressed', 'false');
    c.textContent = `${P.phase} · ${P.name}`;
    c.addEventListener('click', () => {
      if (!ready) return;
      const r = stage.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      focusPhase === P.phase ? unfocus() : focusOn(P.phase);
    });
    chips.append(c);
  }

  $('tl-close').addEventListener('click', unfocus);
  $('tl-panel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ph]');
    if (b) focusOn(+b.dataset.ph);
  });
  $('tl-replay').addEventListener('click', () => play(true));

  // pointer: hover on mouse, tap-to-select then tap-again-to-open on touch
  let down = null;
  canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !ready || (down && e.buttons)) return;
    setHover(pick(e));
  });
  canvas.addEventListener('pointerleave', () => {
    if (!selected) setHover(null);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || !ready) return (down = null);
    down = null;
    const n = pick(e);
    if (e.pointerType === 'mouse') {
      if (n) openDetail(n.x.i);
      return;
    }
    if (n && selected === n) return openDetail(n.x.i);
    selected = n;
    setHover(n);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && focusPhase && !$('dlg').open && !document.body.classList.contains('pathing')) unfocus();
  });

  new ResizeObserver(onResize).observe(stage);
  onResize();
  $('tl-status').remove();

  // render only while on screen and tab is visible; play the opening the first time the tree is mostly in view
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    setRunning(visible && !document.hidden);
  }).observe(stage);
  document.addEventListener('visibilitychange', () => setRunning(visible && !document.hidden));

  let started = false;
  const starter = new IntersectionObserver(
    ([en]) => {
      if (!en.isIntersecting || started) return;
      started = true;
      starter.disconnect();
      let seen = false;
      try {
        seen = !!sessionStorage.getItem(SEEN_KEY);
        sessionStorage.setItem(SEEN_KEY, '1');
      } catch {
        /* no storage */
      }
      play(!seen);
    },
    { threshold: 0.45 },
  );
  starter.observe(stage);
}
