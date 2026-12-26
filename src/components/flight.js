/*
  Where every land floats before the globe is put together, and how it falls into its place.
  Used by the film (assembly.js) and by the wait before it (shards.js), so that the lands which come out of the dark while
  the globe downloads are in exactly the spots from which the film catches them.
*/

// When each land hits, in seconds. If these change, the sound has to be made again (tools/audio/make_assembly.py).
// (There is a stone at 5.865 for the Shield, from when it flew in too. Among the others nobody hears it.)
// prettier-ignore
const LANDS_AT = { S34: 2.3, S35: 2.58, S33: 2.839, S31: 3.072, S13: 3.408, S37: 3.645, S29: 3.822, S39: 3.995, S40: 4.185, S24: 4.33, S30: 4.487, S36: 4.662, S26: 4.739, S06: 4.86, S38: 5.033, S08: 5.138, S28: 5.206, S27: 5.32, S32: 5.404, S23: 5.496, S03: 5.527, S25: 5.638, S11: 5.686, S15: 5.746, S01: 5.814, S04: 5.91, S22: 5.953, S07: 6.017, S14: 6.055, S09: 6.075, S20: 6.12, S21: 6.163, S05: 6.198, S12: 6.23, S10: 6.245, S17: 6.284, S18: 6.306, S02: 6.32, S16: 6.35, S19: 7.35 };
export const LAST = 19; // Doomstadt
export const HIT = 7.35; // it lands
export const FAR = 11; // how far away the camera is when the film goes on from the wait

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const unit = (v) => v.map((x) => x / (Math.hypot(...v) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const around = (axis, angle) => [...axis.map((x) => x * Math.sin(angle / 2)), Math.cos(angle / 2)];
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];

/** The way of land n, the i-th in the file. middle: its middle on the globe, [x, y, z] */
export function flightOf(n, i, middle) {
  const last = n === LAST;
  const axis = unit([hash(i) - 0.5, hash(i + 9) - 0.5, hash(i + 5) - 0.5]);
  return {
    middle,
    last,
    axis, // it tumbles around this
    orbit: unit(cross(middle, axis)), // and circles around this
    at: LANDS_AT[`S${String(n).padStart(2, '0')}`] ?? 5,
    fall: last ? 2.3 : 1.35 + hash(i + 3) * 0.7,
    far: last ? 4.6 : 1.5 + hash(i + 1) * 2.5,
    swirl: last ? 0 : 1.1 + hash(i + 2) * 1.1,
    tumble: (hash(i + 4) < 0.5 ? -1 : 1) * (last ? 0.55 : 1.6 + hash(i + 6) * 2.6),
  };
}

/** Drifts in the dark, is caught, falls faster and faster, hits. t: seconds into the film, below 0 before it. */
export function poseOf(l, t) {
  const start = l.at - l.fall;
  const caught = clamp((t - start) / l.fall);
  const wait = Math.max(0, start - t);
  const left = 1 - Math.pow(caught, l.last ? 2.1 : 2.6);
  const since = t - l.at;
  const bounce = since > 0 ? -0.02 * Math.exp(-since * 13) * Math.cos(since * 34) : 0;
  const angle = l.swirl * Math.pow(left, 1.35) + wait * 0.035;
  const reach = 1 + l.far * left + wait * 0.05 + bounce;
  // the middle and the axis it circles stand at right angles
  const beside = cross(l.orbit, l.middle);
  const place = l.middle.map((x, k) => (x * Math.cos(angle) + beside[k] * Math.sin(angle)) * reach);
  const upright = smooth(0, l.last ? 0.72 : 0.86, caught);
  const roll = l.tumble * (1 - upright) * (1 + 0.25 * Math.sin(t * 0.5 + l.at)) + wait * 0.12 * Math.sign(l.tumble);
  return { caught, since, place, turn: times(around(l.orbit, angle), around(l.axis, roll)) };
}

/** Where the camera is before Doomstadt lands: { phi, theta }, for a camera that looks at the middle. */
export function lookFrom(doom, t) {
  return {
    phi: Math.acos(Math.min(1, Math.max(-1, doom[1]))) + 0.2 - (1 - smooth(1, HIT, t)) * 0.06,
    theta: Math.atan2(doom[0], doom[2]) - 0.1 - 0.75 * (1 - smooth(0.5, HIT - 0.3, t)),
  };
}

/** Upright phones stand further back. */
export const standBack = (aspect) => Math.max(1, 0.68 / aspect);
