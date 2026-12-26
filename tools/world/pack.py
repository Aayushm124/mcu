"""Write the planet as small as it can be without looking different. Read back by src/components/globeFile.js.

  shape    where a point is on the ball (octahedral, `dir` bits) and how high it is (`up` bits). Height is what shading
           depends on, so it gets the finer steps. Normals are not stored: the reader works them out from the triangles.
  things   which way up is kept as a lean away from straight up, plus one turn, instead of four numbers
  rows     every kind of number is written in a row of its own, as steps from the one before, low bytes first
"""
import gzip, io, json, struct
import numpy as np

UP = (.7, .6) # lowest height, and the range above it
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-12)

def octa(p):
    d = p / np.abs(p).sum(1, keepdims=True); xy = d[:, :2].copy(); low = d[:, 2] < 0
    xy[low] = ((1 - np.abs(xy[:, ::-1])) * np.where(xy >= 0, 1, -1))[low]; return xy
def zigzag(d): d = d.astype(np.int64); return (d << 1) ^ (d >> 63)
def planes(x, n=2): assert 0 <= x.min() and x.max() < 256 ** n; return b''.join((x >> (8 * s) & 255).astype(np.uint8).tobytes() for s in range(n))
def steps(a): return planes(zigzag(np.diff(np.round(a).astype(np.int64), axis=0, prepend=0).T.ravel()))

def squeeze(raw):
    try:
        import zopfli.gzip
        return zopfli.gzip.compress(raw, numiterations=8) # slow, a few percent smaller
    except ImportError: return gzip.compress(raw, 9, mtime=0)

def pack(out, head, V, colour, aux, F, inst, dir=13, up=14, tint=6):
    """V: points. colour, aux: 0..1. F: triangles. inst: place 3, turn 4 (x y z w), size 3, colour 3, glow"""
    r = np.linalg.norm(V, axis=1); assert r.min() > UP[0] and r.max() < sum(UP)
    # triangles: smallest corner first, sorted within the top and the sides of each land
    m = F.argmin(1); R = np.stack([np.take_along_axis(F, ((m + k) % 3)[:, None], 1)[:, 0] for k in range(3)], 1).astype(np.int64)
    for p in head['parts']:
        for a, n in (p['t'], p['s']): R[a:a + n] = R[a:a + n][np.lexsort((R[a:a + n, 1], R[a:a + n, 0]))]
    # things: q = (z to up) * (turn around z), so the turn and the up can be read back from it
    at, q = inst[:, :3], inst[:, 3:7]; rad = np.linalg.norm(at, axis=1); n = unit(at)
    y = np.c_[2 * (q[:, 0] * q[:, 2] + q[:, 3] * q[:, 1]), 2 * (q[:, 1] * q[:, 2] - q[:, 3] * q[:, 0]), 1 - 2 * (q[:, 0] ** 2 + q[:, 1] ** 2)]
    lean = y - n * (y * n).sum(1, keepdims=True) # across the ground
    ex, ey = frame(n); lean = np.c_[(lean * ex).sum(1), (lean * ey).sum(1)]; assert np.abs(lean).max() < 1
    turn = np.arctan2(q[:, 2], q[:, 3]) / np.pi # half turns
    full = lambda b: 2 ** b - 1
    raw = [
        steps(octa(V) * full(dir - 1)), steps((r - UP[0]) / UP[1] * full(up)),
        steps(colour * full(tint)), np.round(aux * 255).astype(np.uint8).T.tobytes(),
        planes(zigzag(np.diff(R[:, 0], prepend=0))), planes(R[:, 1] - R[:, 0]), planes(R[:, 2] - R[:, 0]),
        steps(octa(at) * full(13)), steps(rad / 1.6 * full(14)),
        (np.round(lean * 127).astype(int) & 255).astype(np.uint8).T.tobytes(), (np.round(turn * 128).astype(int) & 255).astype(np.uint8).tobytes(),
        steps(inst[:, 7:10] / .4 * full(13)), steps(inst[:, 10:13] * 255), planes(np.round(inst[:, 13] / 4 * 32767).astype(int) & 65535),
    ]
    head = json.dumps(dict(head, verts=len(V), tris=len(F), inst=len(inst), bits=[dir, up, tint]), separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    raw = struct.pack('<I', len(head)) + head + b''.join(raw)
    file = squeeze(raw); open(out, 'wb').write(file)
    print(out, len(V), 'points', len(F), 'triangles', len(inst), 'things', round(len(raw) / 1e6, 1), '->', round(len(file) / 1e6, 2), 'MB')

def frame(n):
    """Two directions along the ground. The reader makes the same two."""
    ex = np.c_[1 - n[:, 0] ** 2 / (1 + np.abs(n[:, 2])), -n[:, 0] * n[:, 1] / (1 + np.abs(n[:, 2])), -n[:, 0] * np.where(n[:, 2] < 0, -1, 1)]
    return ex, np.cross(n, ex)

TOP = [1, 1, 0, .5, .3, 0, None, .68, 0, .6, None, None, None, .5, 0, 1, .6] # how wide each shape in build.py is at its top. None: too thin to see
def shards(out, parts, V, colour, F, things, cell=.08, most=48):
    """The lands made simple, for the wait in the opening (shards.js): points of the ground that share a cell become one,
    and of all that stands on it only the biggest and a handful of the rest. things: land, shape, place 3, turn, size 3, colour 3"""
    raw = []; tris = blocks = 0; rng = np.random.default_rng(3); H = lambda a, step=32: (np.round(a / step) * step).astype('<i2').tobytes()
    for p in parts:
        n = p['t'][1] + p['s'][1]
        if not n: continue # the Shield is not one of them: it was built later, and is made of things only
        f = F[p['t'][0]:p['t'][0] + n]; use, f = np.unique(f, return_inverse=True); f = f.reshape(-1, 3); v = V[use]; c = colour[use]
        _, where = np.unique(np.floor(v / cell).astype(int), axis=0, return_inverse=True); where = where.ravel(); m = where.max() + 1
        mean = lambda a: np.stack([np.bincount(where, a[:, i], m) / np.bincount(where, minlength=m) for i in range(3)], 1)
        v, c, f = mean(v), mean(c), where[f]
        f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
        _, one = np.unique(np.sort(f, 1), axis=0, return_index=True); f = f[one]
        t = things[(things[:, 0] == p['k']) & np.isin(things[:, 1], [i for i, w in enumerate(TOP) if w is not None])]
        t = t[np.argsort(-t[:, 6:9].prod(1))]; big, rest = t[:most // 2], t[most // 2:]; rest = rest[:len(rest) // 2 + 1]
        t = np.vstack([big, rest[rng.permutation(len(rest))[:most // 2]]]); mid = unit(np.array([p['c']]))[0]; tris += len(f); blocks += len(t); assert m < 65536 and np.abs(t[:, 2:5] - mid).max() < 2
        raw.append(struct.pack('<HHHH', p['k'], m, len(f), len(t)) + H(mid * 16000, 1) + H((v - mid) * 16000) + H((t[:, 2:5] - mid) * 16000) + H(t[:, 6:9] * 16000, 16) + f.astype('<u2').tobytes()
                   + b''.join(np.round(x).astype(np.uint8).tobytes() for x in (np.round(c * 31) * 8, np.round(t[:, 9:12] * 31) * 8, t[:, 5] / 2 / np.pi % 1 * 255, np.array([TOP[int(k)] for k in t[:, 1]]) * 255)))
        raw[-1] += b'\0' * (len(raw[-1]) % 2)
    raw = struct.pack('<H', len(raw)) + b''.join(raw); file = squeeze(raw); open(out, 'wb').write(file); print(out, tris, 'triangles', blocks, 'buildings', len(file), 'bytes')
