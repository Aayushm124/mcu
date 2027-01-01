import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
  The small shapes everything on the globe is made of. Each stands on z = 0 and is 1 wide and 1 high.
  Their order is the numbering in tools/world/build.py. Every shape comes twice: close up, and simpler for far away.
*/

const upright = (g) => g.rotateX(Math.PI / 2);
const loose = (g) => (g.index ? g.toNonIndexed() : g);
const faceted = (g) => ((g = loose(g)), g.computeVertexNormals(), g);
const painted = (g, r, gr, b) => {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return loose(g);
};
const plain = (g) => painted(g, 1, 1, 1);
const bark = (g) => painted(g, 0.35, 0.22, 0.14);
const cone = (r, h, z, sides = 6) => upright(new THREE.ConeGeometry(r, h, sides)).translate(0, 0, z + h / 2);
const tube = (top, r, h, z, sides = 8) =>
  upright(new THREE.CylinderGeometry(top, r, h, sides, 1)).translate(0, 0, z + h / 2);
const ball = (r, x, y, z, detail = 1) => new THREE.IcosahedronGeometry(r, detail).translate(x, y, z);

function bend(g, move) {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    move(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
const lumpy = (g, k, s) =>
  bend(g, (v) => v.multiplyScalar(1 + k * Math.sin(v.x * s * 7.1 + v.y * s * 5.3 + v.z * s * 9.7)));

const box = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
const gable = () =>
  new THREE.ExtrudeGeometry(
    new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]),
    { depth: 1, bevelEnabled: false },
  )
    .rotateX(Math.PI / 2)
    .translate(0, 0.5, 0);
/** Thin blades leaving one point: palms, ferns. */
const blades = (n, { wide, long, thin, tilt, high }) =>
  Array.from({ length: n }, (_, i) =>
    plain(
      new THREE.ConeGeometry(wide, long, 3, 1, true)
        .scale(1, 1, thin)
        .translate(0, long * 0.48, 0)
        .rotateX(tilt(i))
        .rotateZ((i * Math.PI * 2) / n)
        .translate(0, 0, high),
    ),
  );

function shapes(near) {
  const round = near ? 14 : 7;
  return [
    faceted(box()),
    tube(0.5, 0.5, 1, 0, round),
    cone(0.5, 1, 0, round),
    upright(new THREE.SphereGeometry(0.5, near ? 18 : 9, near ? 8 : 4, 0, Math.PI * 2, 0, Math.PI / 2)).scale(1, 1, 2),
    faceted(gable()),
    faceted(
      new THREE.ConeGeometry(Math.SQRT1_2, 1, 4)
        .rotateY(Math.PI / 4)
        .rotateX(Math.PI / 2)
        .translate(0, 0, 0.5),
    ),
    new THREE.TorusGeometry(0.5, 0.014, near ? 5 : 3, near ? 30 : 18),
    faceted(
      bend(box(), (v) => {
        if (v.z > 0.5) v.set(v.x * 0.68, v.y * 0.68, v.z);
      }),
    ),
    // pine
    faceted(
      mergeGeometries(
        near
          ? [
              bark(tube(0.05, 0.07, 0.25, 0, 5)),
              plain(cone(0.5, 0.45, 0.14)),
              plain(cone(0.38, 0.4, 0.4)),
              plain(cone(0.25, 0.36, 0.64)),
            ]
          : [plain(cone(0.47, 0.6, 0.08, 5)), plain(cone(0.3, 0.55, 0.45, 5))],
      ),
    ),
    // round tree
    faceted(
      mergeGeometries(
        near
          ? [
              bark(tube(0.05, 0.08, 0.45, 0, 5)),
              plain(lumpy(ball(0.34, 0, 0, 0.66), 0.09, 3)),
              plain(ball(0.23, 0.24, 0.08, 0.52, 0)),
              plain(ball(0.22, -0.2, 0.16, 0.55, 0)),
              plain(ball(0.2, 0.02, -0.25, 0.5, 0)),
            ]
          : [bark(tube(0.05, 0.08, 0.45, 0, 3)), plain(ball(0.42, 0, 0, 0.62, 0))],
      ),
    ),
    // palm
    faceted(
      mergeGeometries([
        bark(tube(0.03, 0.05, 0.75, 0, near ? 5 : 3)),
        ...blades(near ? 7 : 5, { wide: 0.09, long: 0.55, thin: 0.25, tilt: () => -0.35, high: 0.78 }),
      ]),
    ),
    // dead tree
    faceted(
      mergeGeometries([
        plain(tube(0.02, 0.06, 0.7, 0, near ? 5 : 3)),
        ...Array.from({ length: near ? 5 : 3 }, (_, i) =>
          plain(
            cone(0.025, 0.42, 0, 3)
              .rotateX(0.8)
              .rotateZ(i * 1.3)
              .translate(0, 0, 0.35 + i * 0.08),
          ),
        ),
      ]),
    ),
    // fern
    faceted(
      mergeGeometries(
        blades(near ? 8 : 5, { wide: 0.1, long: 0.62, thin: 0.2, tilt: (i) => 0.75 + 0.2 * (i % 2), high: 0 }),
      ),
    ),
    faceted(lumpy(ball(0.5, 0, 0, 0.3, near ? 1 : 0), 0.13, 1.4)),
    faceted(bend(loose(cone(0.5, 1, 0, near ? 6 : 4)), (v) => (v.x += v.z * v.z * 0.45))),
    tube(0.32, 0.5, 1, 0, round),
    upright(new THREE.SphereGeometry(0.5, near ? 14 : 8, near ? 10 : 6)).translate(0, 0, 0.5),
    // zombie: hunched shambling figure facing +y, tattered dark clothes + pale rotting head & reaching arms
    (() => {
      const rags = (g) => painted(g, 0.42, 0.38, 0.35);
      const skin = (g) => plain(g);
      return faceted(
        mergeGeometries(
          near
            ? [
                // Shambling legs (one stepping forward along +y)
                rags(new THREE.BoxGeometry(0.14, 0.16, 0.38).rotateX(0.14).translate(-0.11, 0.04, 0.19)),
                rags(new THREE.BoxGeometry(0.14, 0.16, 0.38).rotateX(-0.16).translate(0.11, -0.05, 0.19)),
                // Hunched torso leaning forward toward +y
                rags(new THREE.BoxGeometry(0.34, 0.2, 0.36).rotateX(-0.22).translate(0, 0.05, 0.54)),
                // Tilted rotting head
                skin(ball(0.135, 0.02, 0.14, 0.85, 0)),
                // Two outstretched reaching zombie arms (asymmetric for organic silhouette)
                skin(new THREE.BoxGeometry(0.1, 0.42, 0.1).rotateX(0.18).translate(-0.22, 0.26, 0.67)),
                skin(new THREE.BoxGeometry(0.1, 0.4, 0.1).rotateX(0.06).translate(0.22, 0.24, 0.62)),
              ]
            : [
                rags(new THREE.BoxGeometry(0.34, 0.24, 0.68).rotateX(-0.15).translate(0, 0.03, 0.34)),
                skin(ball(0.14, 0, 0.12, 0.84, 0)),
                skin(new THREE.BoxGeometry(0.46, 0.36, 0.11).translate(0, 0.24, 0.64)),
              ],
        ),
      );
    })(),
  ].map((g) => (g.attributes.color ? g : plain(g)));
}

export const closeShapes = () => shapes(true);
export const farShapes = () => shapes(false);
