import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import anime from 'animejs/lib/anime.es.js';
import { $, esc, calm } from '../lib/utils.js';
import { DATA, typeLabel } from '../lib/data.js';
import PHASES from '../data/phases.js';
import { cardHTML } from './card.js';
import { openDetail } from './detail.js';

/*
  The timeline tree.
  - Trunk: Phases 1–3 (Infinity Saga), dozens of light strands twisting into a rope, tangled roots below.
  - Canopy: Phases 4–6 (Multiverse Saga), strand boughs splitting into branches inside soft clouds of colour,
    the whole tree floating in green mist with drifting golden motes.
  - Every title is a light on a twig. Hover a light: threads grow to everything you should watch before it.
  - Click a phase label or chip: the camera flies to that branch, its 3D emblem appears and a themed panel opens.
  - First view in a session: light threads rush past, camera zooms, flash, the tree grows. Later views: quick growth.
*/

const SEEN_KEY = 'mcu-reel-tree-seen';
const UP = new THREE.Vector3(0, 1, 0);
const TARGET = new THREE.Vector3(0, 0.9, 0);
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

let section, stage, canvas, renderer, scene, camera, composer, controls, tree, streaks, fireflies, pathGroup;
const clock = new THREE.Clock();
const growables = []; // tubes that grow with drawRange: { mesh, start, dur, count, step }
const fades = []; // materials that fade in during growth: { mat, base, start, dur }
const drifters = []; // soft sprites that slowly turn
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
let glowTex;

const byPhase = (p) => DATA.filter((x) => x.phase === p).sort((a, b) => a.date - b.date);

// ---------- building blocks ----------

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,255,255,.85)');
  grd.addColorStop(0.45, 'rgba(255,255,255,.22)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const glowMat = (colour, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

/** A glowing tube along points; grows from start to start+dur of the growth timeline. */
function tube(points, radius, colour, opacity, start, dur, phase, segments = 64, radial = RADIAL) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const mat = glowMat(colour, opacity);
  const mesh = new THREE.Mesh(geo, mat);
  tree.add(mesh);
  growables.push({ mesh, start, dur, count: geo.index.count, step: radial * 6 });
  if (phase) phaseObj[phase].mats.push({ mat, base: opacity });
  return curve;
}

/** A soft sprite (glow, cloud or mist) that fades in during growth. */
function softSprite(map, colour, pos, scale, base, start, dur, phase, parent = tree, additive = false) {
  const mat = new THREE.SpriteMaterial({
    map,
    color: colour,
    transparent: true,
    opacity: 0,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
    rotation: rand() * Math.PI * 2,
  });
  const sp = new THREE.Sprite(mat);
  sp.position.copy(pos);
  sp.scale.set(scale, scale, 1);
  parent.add(sp);
  fades.push({ mat, base, start, dur });
  if (phase) phaseObj[phase].mats.push({ mat, base });
  drifters.push({ mat, spin: (rand() - 0.5) * 0.12 });
  return sp;
}

/** Deep emerald radial gradient behind the tree. */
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

/** Irregular cloud puffs drawn from overlapping soft blobs. */
function makeCloudTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2;
    const d = rand() * 62;
    const x = 128 + Math.cos(a) * d;
    const y = 128 + Math.sin(a) * d;
    const r = 26 + rand() * 46;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,.32)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
  }
  g.globalCompositeOperation = 'destination-in';
  const mask = g.createRadialGradient(128, 128, 40, 128, 128, 128);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = mask;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Trunk centre line at height y: a gentle sway. */
const trunkAt = (y) => new THREE.Vector3(Math.sin(y * 0.7) * 0.25, y, Math.cos(y * 0.5) * 0.2);

/** Trunk radius at height y: flared into the roots and at the split, rope-thin in between. */
function trunkRadius(y) {
  if (y < -4.4) return 0.5 + (-4.4 - y) * 0.85;
  if (y > 0.5) return 0.4 + (y - 0.5) * 0.3;
  return 0.4 + Math.max(0, -2.2 - y) * 0.05;
}

/** A point on one of the twisting trunk strands. */
function strandPoint(y, a0, k) {
  const r = trunkRadius(y) * k;
  const a = a0 + (y + 5.5) * 0.6;
  return trunkAt(y).add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
}

const phaseAtY = (y) => (y < -2.9 ? 1 : y < -1 ? 2 : 3);

// ---------- the tree ----------

const LITE = innerWidth < 700; // fewer strands, puffs and particles on small screens
const WHITE = new THREE.Color('#ffffff');
const GOLD = new THREE.Color('#ffe58a');

const TRUNK = {
  1: { y0: -5, y1: -2.9, start: 0.03, dur: 0.14 },
  2: { y0: -2.9, y1: -1, start: 0.16, dur: 0.12 },
  3: { y0: -1, y1: 1.5, start: 0.27, dur: 0.14 },
};
const BOUGH = {
  4: { dir: new THREE.Vector3(-1, 0, 0.35).normalize(), start: 0.42, dur: 0.2 },
  5: { dir: new THREE.Vector3(1, 0, 0.25).normalize(), start: 0.48, dur: 0.2 },
  6: { dir: new THREE.Vector3(0.12, 0, -0.6).normalize(), start: 0.54, dur: 0.2, leader: true },
};

function addNode(x, base, out, colour, start, phase) {
  const r = 0.55 + rand() * 0.5;
  const pos = base
    .clone()
    .addScaledVector(out, r)
    .add(new THREE.Vector3(0, 0.22, 0));
  const mid = base
    .clone()
    .addScaledVector(out, r * 0.5)
    .add(new THREE.Vector3(0, 0.14, 0));
  tube([base, mid, pos], 0.016, colour, 0.5, start, 0.05, phase, 12, 5);

  const white = new THREE.Color(colour).lerp(WHITE, 0.6);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: white }));
  core.position.copy(pos);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(colour).lerp(GOLD, 0.35),
      transparent: true,
      opacity: x.upcoming ? 0.45 : 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.position.copy(pos);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.copy(pos);
  tree.add(core, glow, hit);

  const node = { x, pos, core, glow, hit, start: start + 0.04, phase, glowBase: x.upcoming ? 0.42 : 0.55, boost: 0 };
  hit.userData.node = node;
  nodes.push(node);
  nodeByIndex.set(x.i, node);
  phaseObj[phase].mats.push({ mat: glow.material, base: glow.material.opacity });
}

/** A bundle of fine strands following a curve, twisting and splaying apart near the tip. */
function bundle(curve, count, width, colour, start, dur, phase, opacity = 0.55, splay = 0.8) {
  const N = 28;
  const frames = curve.computeFrenetFrames(N, false);
  for (let s = 0; s < count; s++) {
    const phi0 = (s / count) * Math.PI * 2 + rand() * 0.5;
    const k = 0.45 + rand() * 0.65;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const phi = phi0 + t * 2.6;
      const w = width * (1 - t * 0.55) * k + Math.max(0, t - 0.62) * splay * k;
      pts.push(
        curve
          .getPointAt(t)
          .addScaledVector(frames.normals[i], Math.cos(phi) * w)
          .addScaledVector(frames.binormals[i], Math.sin(phi) * w),
      );
    }
    tube(pts, 0.011 + rand() * 0.017, colour, opacity * (0.7 + rand() * 0.5), start + rand() * 0.03, dur, phase, 48, 5);
  }
}

function buildTrunk() {
  // dozens of strands twisting into a rope
  const n = LITE ? 14 : 28;
  for (let s = 0; s < n; s++) {
    const a0 = (s / n) * Math.PI * 2 + rand() * 0.3;
    const k = 0.5 + rand() * 0.55;
    const rad = 0.016 + rand() * 0.022;
    for (const p of [1, 2, 3]) {
      const T = TRUNK[p];
      const y0 = p === 1 ? -5.4 : T.y0;
      const pts = Array.from({ length: 10 }, (_, i) => strandPoint(y0 + ((T.y1 - y0) * i) / 9, a0, k));
      tube(pts, rad, PHASES[p - 1].colour, 0.45 + rand() * 0.3, T.start + rand() * 0.03, T.dur, p, 28, 5);
    }
  }
  // bright inner core, warming to yellow-green at the heart
  for (let s = 0; s < 5; s++) {
    const a0 = (s * Math.PI * 2) / 5;
    for (const p of [1, 2, 3]) {
      const T = TRUNK[p];
      const y0 = p === 1 ? -5.2 : T.y0;
      const pts = Array.from({ length: 10 }, (_, i) => strandPoint(y0 + ((T.y1 - y0) * i) / 9, a0, 0.22));
      tube(pts, 0.024, new THREE.Color(PHASES[p - 1].colour).lerp(GOLD, 0.35), 0.5, T.start, T.dur, p, 28, 6);
    }
  }
  // inner glow along the trunk
  for (let y = -5; y <= 1.6; y += 0.55) {
    const p = phaseAtY(y);
    const heart = 1 - Math.min(1, Math.abs(y + 2) / 3.5); // brightest in the middle of the trunk
    softSprite(
      glowTex,
      new THREE.Color(PHASES[p - 1].colour).lerp(GOLD, 0.5),
      trunkAt(y),
      1.3 + heart * 1,
      0.05 + heart * 0.09,
      TRUNK[p].start + 0.05,
      0.15,
      p,
      tree,
      true,
    );
  }
}

function buildRoots() {
  const n = LITE ? 16 : 32;
  const colour = new THREE.Color(PHASES[0].colour).lerp(new THREE.Color('#14b8a6'), 0.4); // deep cyan-green roots
  for (let k = 0; k < n; k++) {
    let a = (k / n) * Math.PI * 2 + rand() * 0.4;
    const pts = [strandPoint(-5.1, a, 0.8)];
    let r = 1.05;
    let y = -5.6;
    const steps = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < steps; i++) {
      r += 0.55 + rand() * 0.7;
      y -= 0.12 + rand() * 0.22;
      a += (rand() - 0.5) * 0.7;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y + (rand() - 0.5) * 0.25, Math.sin(a) * r));
    }
    tube(pts, 0.01 + rand() * 0.02, colour, 0.3 + rand() * 0.3, rand() * 0.04, 0.11, 1, 36, 4);
    if (rand() < 0.6) {
      const b = pts[1 + Math.floor(rand() * (pts.length - 2))];
      const a2 = a + (rand() - 0.5) * 1.4;
      tube(
        [
          b,
          b.clone().add(new THREE.Vector3(Math.cos(a2) * 0.8, -0.15, Math.sin(a2) * 0.8)),
          b.clone().add(new THREE.Vector3(Math.cos(a2) * 1.6, -0.3, Math.sin(a2) * 1.6)),
        ],
        0.008,
        colour,
        0.28,
        0.06,
        0.08,
        1,
        14,
        4,
      );
    }
  }
}

/** Soft cloud and glowing pollen around a bough's upper branches. */
function buildCanopy(p, curves, cloudTex, count, centre = null) {
  const colour = new THREE.Color(PHASES[p - 1].colour);
  const B = BOUGH[p] || TRUNK[p];
  const t0 = B.start + B.dur * 0.55;
  for (let i = 0; i < count; i++) {
    const c = curves[Math.floor(rand() * curves.length)];
    const pos = centre
      ? centre.clone().add(new THREE.Vector3((rand() - 0.5) * 2.6, rand() * 1.8, (rand() - 0.5) * 2.6))
      : c
          .getPointAt(0.35 + rand() * 0.65)
          .add(new THREE.Vector3((rand() - 0.5) * 3, (rand() - 0.3) * 2, (rand() - 0.5) * 3));
    const tint = colour
      .clone()
      .lerp(new THREE.Color('#10b981'), rand() * 0.35)
      .multiplyScalar(0.55 + rand() * 0.2);
    softSprite(
      cloudTex[i % cloudTex.length],
      tint,
      pos,
      1.6 + rand() * 2.4,
      0.18 + rand() * 0.14,
      t0 + rand() * 0.12,
      0.2,
      p,
    );
  }
  // pollen
  const n = Math.round(count * 4.5);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = curves[Math.floor(rand() * curves.length)];
    const q = centre
      ? centre.clone().add(new THREE.Vector3((rand() - 0.5) * 3, rand() * 2.2, (rand() - 0.5) * 3))
      : c
          .getPointAt(0.35 + rand() * 0.65)
          .add(new THREE.Vector3((rand() - 0.5) * 2.8, (rand() - 0.3) * 2, (rand() - 0.5) * 2.8));
    pos.set([q.x, q.y, q.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.07,
    map: glowTex,
    color: colour.clone().lerp(GOLD, 0.3),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  tree.add(new THREE.Points(g, mat));
  fades.push({ mat, base: 0.35, start: t0, dur: 0.25 });
  phaseObj[p].mats.push({ mat, base: 0.35 });
}

function buildMist(cloudTex) {
  const greens = ['#0b5b3e', '#0f6b4a', '#0a4f45', '#11603a']; // emerald mist with icy-cyan depth
  // low mist around the roots
  for (let i = 0; i < (LITE ? 10 : 18); i++) {
    const a = rand() * Math.PI * 2;
    const r = rand() * 5;
    const c = new THREE.Color(greens[i % 4]);
    softSprite(
      cloudTex[i % cloudTex.length],
      c,
      new THREE.Vector3(Math.cos(a) * r, -6.2 + rand() * 1.4, Math.sin(a) * r),
      5 + rand() * 4,
      0.14 + rand() * 0.08,
      0,
      0.25,
      null,
      scene,
    );
  }
  // distant haze all around, so the tree floats in a green nebula
  for (let i = 0; i < (LITE ? 12 : 22); i++) {
    const a = rand() * Math.PI * 2;
    const r = 9 + rand() * 4;
    const c = new THREE.Color(greens[i % 4]).lerp(new THREE.Color(rand() < 0.15 ? '#6b2f5a' : '#072218'), 0.3);
    softSprite(
      cloudTex[i % cloudTex.length],
      c,
      new THREE.Vector3(Math.cos(a) * r, -4 + rand() * 11, Math.sin(a) * r),
      9 + rand() * 6,
      0.1 + rand() * 0.06,
      0.05,
      0.4,
      null,
      scene,
    );
  }
}

function buildTree() {
  tree = new THREE.Group();
  scene.add(tree);
  const cloudTex = [makeCloudTexture(), makeCloudTexture(), makeCloudTexture()];

  PHASES.forEach((P) => {
    phaseObj[P.phase] = { mats: [], colour: new THREE.Color(P.colour), meta: P };
  });

  buildRoots();
  buildTrunk();

  // titles along the trunk (Infinity Saga)
  for (const p of [1, 2, 3]) {
    const T = TRUNK[p];
    const list = byPhase(p);
    list.forEach((x, k) => {
      const f = list.length > 1 ? k / (list.length - 1) : 0.5;
      const y = T.y0 + 0.2 + (T.y1 - T.y0 - 0.4) * f;
      const a = k * 2.39996 + p * 1.3;
      const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      addNode(
        x,
        trunkAt(y).addScaledVector(out, trunkRadius(y) * 0.8),
        out.multiplyScalar(1.7),
        PHASES[p - 1].colour,
        T.start + T.dur * f * 0.9,
        p,
      );
    });
    const side = p === 2 ? 1 : -1;
    phaseObj[p].anchor = trunkAt((T.y0 + T.y1) / 2).add(new THREE.Vector3(side * 2.6, 0, 0.4));
  }

  // canopy: Multiverse Saga boughs, each splitting into smaller branches inside a cloud of colour
  const split = trunkAt(1.5);
  const crown = [];
  for (const p of [4, 5, 6]) {
    const B = BOUGH[p];
    const colour = PHASES[p - 1].colour;
    const at = (d, u) => split.clone().addScaledVector(B.dir, d).addScaledVector(UP, u);
    const pts = B.leader
      ? [split, at(0.4, 1.2), at(0.8, 2.6), at(0.9, 4), at(0.7, 5.3)]
      : [split, at(1, 0.9), at(2.3, 2), at(3.3, 3.4), at(3.9, 4.9)];
    const curve = new THREE.CatmullRomCurve3(pts);
    bundle(curve, LITE ? 5 : 9, 0.34, colour, B.start, B.dur, p, 0.32, 0.9);
    const curves = [curve];
    for (const [i, t0] of [0.3, 0.48, 0.64, 0.8].entries()) {
      const base = curve.getPointAt(t0);
      const tan = curve.getTangentAt(t0);
      const side = new THREE.Vector3()
        .crossVectors(tan, UP)
        .normalize()
        .multiplyScalar(i % 2 ? 1 : -1);
      if (side.lengthSq() < 0.01) side.set(i % 2 ? 1 : -1, 0, 0);
      const sub = new THREE.CatmullRomCurve3([
        base,
        base.clone().addScaledVector(side, 0.8).addScaledVector(UP, 0.6).addScaledVector(tan, 0.3),
        base.clone().addScaledVector(side, 1.5).addScaledVector(UP, 1.4).addScaledVector(tan, 0.5),
        base.clone().addScaledVector(side, 2).addScaledVector(UP, 2.2).addScaledVector(tan, 0.6),
      ]);
      bundle(sub, LITE ? 2 : 3, 0.13, colour, B.start + B.dur * t0, B.dur * 0.7, p, 0.28, 0.55);
      curves.push(sub);
    }
    crown.push([p, curves]);

    const list = byPhase(p);
    list.forEach((x, k) => {
      const t = 0.1 + (0.86 * k) / Math.max(1, list.length - 1);
      const base = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const rnd = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5);
      const out = new THREE.Vector3().crossVectors(tan, rnd).normalize();
      addNode(x, base, out.multiplyScalar(1.4), colour, B.start + B.dur * t, p);
    });
    phaseObj[p].anchor = curve
      .getPointAt(1)
      .clone()
      .add(new THREE.Vector3(0, 0.6, 0));
  }
  for (const [p, curves] of crown) buildCanopy(p, curves, cloudTex, LITE ? 26 : 58);
  // a warm cloud where the trunk opens into the crown
  buildCanopy(
    3,
    [new THREE.CatmullRomCurve3([split, split.clone().add(UP)])],
    cloudTex,
    LITE ? 8 : 16,
    split.clone().add(new THREE.Vector3(0, 0.6, 0)),
  );

  buildMist(cloudTex);

  // drifting golden motes
  const n = LITE ? 180 : 340;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 7;
    pos.set([Math.cos(a) * r, -7 + rand() * 15, Math.sin(a) * r], i * 3);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  fireflies = new THREE.Points(
    fg,
    new THREE.PointsMaterial({
      size: 0.08,
      map: glowTex,
      color: '#ffe3a0',
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(fireflies);

  pathGroup = new THREE.Group();
  scene.add(pathGroup);
  buildEmblems();
}

// ---------- phase emblems (plan 1: each phase's own 3D motif) ----------

function buildEmblems() {
  const make = {
    // Assembling: a blueprint frame being built
    1: (c) => {
      const g = new THREE.Group();
      g.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.6, 1)),
          new THREE.LineBasicMaterial({ color: c }),
        ),
      );
      g.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.3, 0)),
          new THREE.LineBasicMaterial({ color: '#ffffff' }),
        ),
      );
      g.userData.spin = (t) => {
        g.rotation.y = t * 0.6;
        g.children[1].rotation.x = -t;
      };
      return g;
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
    // The gathering: six crystals closing in
    3: () => {
      const g = new THREE.Group();
      ['#ff3b4a', '#ff9a1f', '#ffe14a', '#3bff86', '#3b8cff', '#b54bff'].forEach((col) => {
        g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.13), glowMat(col, 1)));
      });
      g.userData.spin = (t) =>
        g.children.forEach((m, i) => {
          const a = t * 0.8 + (i * Math.PI) / 3;
          const r = 0.45 + Math.sin(t * 1.2) * 0.12;
          m.position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.12, Math.sin(a) * r);
          m.rotation.y = t * 2;
        });
      return g;
    },
    // Fracture: shards splintering apart
    4: (c) => {
      const g = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(
          new THREE.TetrahedronGeometry(0.1 + rand() * 0.12),
          glowMat(i % 3 ? c : '#ffffff', 0.9),
        );
        m.userData.dir = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
        g.add(m);
      }
      g.userData.spin = (t) =>
        g.children.forEach((m, i) => {
          const d = 0.25 + ((Math.sin(t * 0.9 + i) + 1) / 2) * 0.45;
          m.position.copy(m.userData.dir).multiplyScalar(d);
          m.rotation.set(t + i, t * 1.3, 0);
        });
      return g;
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
    // Collision: two worlds circling each other
    6: (c) => {
      const g = new THREE.Group();
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), glowMat(c, 0.95));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), glowMat('#ffd27a', 0.95));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.01, 6, 90), glowMat('#ffffff', 0.5));
      halo.rotation.x = Math.PI / 2;
      g.add(a, b, halo);
      g.userData.spin = (t) => {
        const r = 0.32 + Math.sin(t * 0.7) * 0.06;
        a.position.set(Math.cos(t * 1.4) * r, 0, Math.sin(t * 1.4) * r);
        b.position.set(-Math.cos(t * 1.4) * r, 0, -Math.sin(t * 1.4) * r);
      };
      return g;
    },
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
    n.core.scale.setScalar(s);
    n.grow = s;
  }
  if (g >= 1) growing = false;
}

// ---------- camera ----------

function overviewDistance() {
  const fov = THREE.MathUtils.degToRad(camera.fov / 2);
  return Math.max(8.9 / Math.tan(fov), 5.8 / (Math.tan(fov) * camera.aspect));
}

function fitOverview(keepDirection = true) {
  const dir = keepDirection ? camera.position.clone().sub(TARGET) : new THREE.Vector3(0, 0.05, 1);
  dir.y = Math.max(-0.2, Math.min(0.25, dir.normalize().y));
  dir.normalize();
  camera.position.copy(TARGET).addScaledVector(dir, overviewDistance());
  controls.target.copy(TARGET);
}

function flyTo(pos, target, duration = 1200) {
  const p0 = camera.position.clone();
  const t0 = controls.target.clone();
  const o = { t: 0 };
  anime.remove(o);
  return anime({
    targets: o,
    t: 1,
    duration: calm ? 1 : duration,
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
  if (on) e.visible = true;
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
  const dist = stage.clientWidth < 700 ? 11 : 6.5;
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

function loop() {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  if (streaks.visible) updateStreaks(dt);
  if (growing) applyGrowth();

  for (const n of nodes) {
    const pulse = n.x.upcoming ? 0.75 + Math.sin(t * 3 + n.x.i) * 0.25 : 1;
    const s = (n.grow ?? 1) * n.glowBase * pulse * (1 + n.boost * 0.9);
    n.glow.scale.setScalar(s);
  }
  if (focusPhase) phaseObj[focusPhase].emblem.userData.spin(t);
  for (const d of drifters) d.mat.rotation += d.spin * dt;

  const fp = fireflies.geometry.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    let y = fp.getY(i) + dt * 0.25;
    if (y > 8) y = -7;
    fp.setY(i, y);
  }
  fp.needsUpdate = true;

  controls.update();
  composer.render();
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
}

// ---------- setup ----------

function onResize() {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  if (!W || !H) return;
  renderer.setSize(W, H, false);
  composer.setSize(W, H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  if (focusPhase) applyViewOffset();
  else if (ready) fitOverview(true);
}

export function initTimeline() {
  section = $('timeline');
  stage = $('tl-stage');
  canvas = $('tl-canvas');
  glowTex = makeGlowTexture();

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    stage.innerHTML = '<p class="tl-nogl">Your browser can’t show the 3D timeline. The full archive is just below.</p>';
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  scene = new THREE.Scene();
  scene.background = makeBackground();
  // exponential green-black fog (density scaled for this camera's distance)
  scene.fog = new THREE.FogExp2(0x020b07, 0.02);
  camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.55, 0.32));
  composer.addPass(new OutputPass());

  controls = new OrbitControls(camera, canvas);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotateSpeed = 0.35;
  controls.minPolarAngle = 0.95;
  controls.maxPolarAngle = 1.95;
  canvas.style.touchAction = 'pan-y'; // let the page scroll vertically over the tree on touch screens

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

  // render only while on screen; play the opening the first time the tree is mostly in view
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    setRunning(visible);
  }).observe(stage);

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
