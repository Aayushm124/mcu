# The Deadlands: a few zombies wandering through the dead city. The city itself is in lands.py (k==38).
# Every building stays. Trees and rocks make way where they walk, or nobody would see them.
def zombies(L, count=26):
    R = np.random.default_rng(3838)
    walls = [i for i in L.inst if i[0] == BOX and i[4][2] > .009]
    wall = cKDTree(np.array([unit(i[1]) for i in walls])); half = np.array([max(i[4][0], i[4][1]) * .72 for i in walls])
    done = []
    def room(q):  # is there a free spot on the ground here?
        d, i = L.tree.query(q)
        if d > .02 or L.d[i] < .016 or L.sl[i] > .8: return None
        near = wall.query_ball_point(q, .04)
        if any(np.linalg.norm(q - unit(walls[n][1])) < half[n] + .004 for n in near): return None
        if any(np.linalg.norm(q - p) < .0115 for p in done): return None
        return i
    for _ in range(9000):
        if len(done) >= count: break
        # most walk in loose groups of two to four, all the same way
        a, r = R.uniform(0, 6.283), .15 * np.sqrt(R.random()); x, y = np.cos(a) * r, np.sin(a) * r; way = R.uniform(0, 6.283)
        for _ in range(R.integers(1, 5)):
            q = unit(L.a + (x + R.normal(0, .011)) * L.e1 + (y + R.normal(0, .011)) * L.e2); i = room(q)
            if i is None or len(done) >= count: continue
            s = R.uniform(.021, .0258); done.append(q)
            L.inst.append((ZOMBIE, q * (L.lvl + L.h[i] - .0008), unit(q + R.normal(0, .07, 3)), way + R.normal(0, .45), (s, s, s), hexc(['#96b571', '#84a05f', '#abc586', '#8eac72'][R.integers(4)]), 0))
            face = way_out(L, q, L.inst[-1][3]) * s * .245 + q * s * .80 # a green glow where the eyes are
            L.inst.append((BALL, q * (L.lvl + L.h[i] - .0008) + face, q, 0, (s * .13, s * .13, s * .1), hexc('#a8ff4a'), 1.7))
    people = cKDTree(np.array(done)); low = lambda i: i[0] in (ROCK, DEAD) or (i[0] == BOX and i[4][2] <= .009)
    L.inst = [i for i in L.inst if not low(i) or people.query(unit(i[1]))[0] > (.021 if i[0] == DEAD else .015)]
def way_out(L, up, yaw):
    """Which way something faces that is turned by yaw (its own +y), as quat() in base.py turns it."""
    q = np.array([-up[1], up[0], 0, 1 + up[2]]); q /= np.linalg.norm(q); x, y, z, w = q
    ex = np.array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)]); return -np.sin(yaw) * ex + np.cos(yaw) * np.cross(up, ex)
