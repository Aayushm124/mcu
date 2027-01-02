# The Warzone: one country torn in two. East of the Divide is the Iron, bright, tidy and watched.
# West is the Blue, bigger, greener and poor. Between them: a canyon, dead ground, and a great arch that no longer meets.
def warzone(L):
    L.look = unit(L.a - .078 * L.e1 - .050 * L.e2); R = L.rng; ux, uy = .848, .530                       # across the canyon, from the Blue to the Iron
    cx, cy = -.105, -.045; X, Y = L.x - cx, L.y - cy
    t = -X * uy + Y * ux                                 # along the canyon
    s = X * ux + Y * uy + .014 * np.sin(t * 31) + .020 * fbm(L.p + 5, 11, 3)
    dead = 1 - step(.050, .085, np.abs(s)); iron = step(.05, .085, s); blue = step(.05, .085, -s)
    pit = craters(L, .03, 30)
    h = .020 + flat(L, .006) * iron + (hills(L, .034, 6) + .002) * blue + (pit * .8 + .004) * dead
    h = h - .150 * (1 - step(.010, .027, np.abs(s)))     # the Divide
    prep(L, .0, h, ['#4b443b', '#5f564a', '#756a5a'], '#3c342c', '#2b241e')
    # ground: clean stone in the east, fields and dry grass in the west, soot in between
    tone = lambda c, v=.10: hexc(c) * (1 + v * fbm(L.p + 2, 30, 3))[:, None]
    mix = lambda c, k: L.col * (1 - k[:, None]) + c * k[:, None]
    L.col = mix(tone('#8c9296'), iron * .92)
    a = np.floor(L.x / .036 + fbm(L.p, 4, 2)).astype(int) * 7 + np.floor(L.y / .030 + fbm(L.p + 3, 4, 2)).astype(int) * 13
    field = np.array([hexc(c) for c in ('#5d7a3a', '#6f8a42', '#a99a52', '#4f6c34', '#87753f')])[a % 5]
    L.col = mix(field * (1 + .25 * fbm(L.p + 7, 40, 3))[:, None], blue * .9)
    paint(L, np.abs(s) < .052, '#2e2824', .62); paint(L, np.abs(s) < .016, '#0c0b0b', .94)
    HALL = (-.188, -.168); near = np.hypot(L.x - HALL[0], L.y - HALL[1]); paint(L, near < .046, '#8f7a52', .8); south = lambda i: (s[i] < -.080) & (near[i] > .050)
    # ---- the Iron: straight streets, steel and glass, a lit wall along the canyon
    c0 = len(L.inst); city(L, .0195, .014, .085, ['#c3cbd2', '#9fabb6', '#8593a1', '#d6d6ce', '#b0a894'], rot=.56, win=-.5, core=.16, fill=.97, jit=.03, mask=lambda i: (s[i] > .088) & (np.hypot(L.x[i] - .075, L.y[i] + .005) > .040), kinds=(BOX, BOX, TAPER))
    tops = [k for k in L.inst[c0:] if k[0] == BOX]
    for k in tops:
        r = R.random(); w, d, h = k[4]
        if r < .62: L.inst.append((BOX, k[1] + k[2] * h, k[2], k[3], (w * 1.06, d * 1.06, .0026), hexc(['#d9a02f', '#b5301f', '#3b4652', '#d9a02f', '#8d2a20'][int(r * 97) % 5]), 0))
        if r < .10 and h > .03: L.inst.append((CONE, k[1] + k[2] * (h + .002), k[2], 0, (.0035, .0035, .022), hexc('#e8ecef'), 0))
    scatter(L, TREE, .0125, .0125, ['#4f7d3c', '#5e8f45'], .95, mask=lambda i: (s[i] > .088) & (np.abs(np.hypot(L.x[i] - .075, L.y[i] + .005) - .038) < .006)); scatter(L, TREE, .030, .0125, ['#4f7d3c', '#5e8f45'], .9, mask=lambda i: s[i] > .088)
    z = L.lvl + np.median(L.h[iron > .9]); tx, ty = .075, -.005; p = lambda ty_, zz, sz, c, g=0, yw=.56: put(L, ty_, tx, ty, zz, sz, c, yw, g, base=z)
    p(BOX, -.004, (.062, .062, .012), '#b9c2ca'); p(TAPER, .006, (.044, .044, .120), '#dfe3e6', -.62); p(BOX, .124, (.022, .022, .040), '#ccd3d9', -.62)
    for q, w in ((.046, .046), (.088, .037), (.126, .030)): p(BOX, q, (w, w, .0042), '#ffb33a', 1.25)
    p(CYL, .164, (.040, .040, .005), '#e6eaed'); p(BALL, .176, (.014, .014, .014), '#ff4a2e', 2.2); p(CONE, .176, (.005, .005, .045), '#f4f6f7')
    # ---- the line between: a wall with red eyes in the east, bonfires and blue lamps in the west
    edge = lambda d, k: [(cx + ux * d - uy * k, cy + uy * d + ux * k) for _ in (0,)][0]
    def onland(x, y, want, tol=.008):                    # follow the bends of the canyon
        for _ in range(6):
            d, i = L.tree.query(unit(L.a + x * L.e1 + y * L.e2)); x += ux * (want - s[i]); y += uy * (want - s[i])
        d, i = L.tree.query(unit(L.a + x * L.e1 + y * L.e2)); return (x, y, i) if d < .012 and L.d[i] > .012 and abs(s[i] - want) < tol else None
    yaw = np.arctan2(uy, ux)
    for n, k in enumerate(np.arange(-.34, .34, .0115)):
        e = onland(*edge(.078, k), .078)
        if e: put(L, BOX, e[0], e[1], -.006, (.0055, .0135, .020), '#aeb6bd', yaw); put(L, BOX, e[0], e[1], .0135, (.006, .0135, .0016), '#ff5436', yaw, 1.3)
        if e and n % 5 == 0: put(L, TAPER, e[0], e[1], -.004, (.012, .012, .036), '#d5dbe0', yaw); put(L, BALL, e[0], e[1], .035, .0065, '#ff3a22', 0, 2)
        w = onland(*edge(-.080, k), -.080, .012)
        if w and n % 4 == 1: put(L, BOX, w[0], w[1], -.004, (.0045, .0045, .026), '#6b5238', .3); put(L, BALL, w[0], w[1], .022, .0065, '#4aa8ff', 0, 2)
    # ---- the Blue: farms, small towns, tents, woods
    houses(L, .0165, .0092, ['#a98a66', '#c2a47c', '#8a6e52', '#b7b0a0'], ['#3f5f8c', '#5a4636', '#4c6f9e', '#6b4a38'], fill=.50, mask=south)
    scatter(L, TREE, .0165, .019, GRN, .95, clump=-.02, mask=south); scatter(L, CONIFER, .024, .026, PINE, .5, clump=.02, mask=south)
    scatter(L, PYR, .034, .009, ['#d8d0ba', '#5f86b8', '#c9bfa4'], 1.25, mask=lambda i: (s[i] < -.082) & (s[i] > -.16)); scatter(L, BALL, .036, .0042, ['#5ab2ff'], 1, mask=south, glow=1.7, sink=-.006)
    # the General's hall: a wooden fort with a tall plain blue banner
    hx, hy = HALL; f = lambda ty_, dx, dy, zz, sz, c, yw=.56, g=0: put(L, ty_, hx + dx, hy + dy, zz, sz, c, yw, g)
    for b, c_, g in ring(12, .034): f(BOX, b, c_, -.010, (.006, .0185, .024), '#6e5439', g)
    f(BOX, 0, 0, -.006, (.034, .022, .026), '#8a6b49', .56, -.5); f(GABLE, 0, 0, .020, (.039, .026, .018), '#2f548a')
    for d in (-.019, .019): f(CYL, d * .85, d * .53, -.004, (.0036, .0036, .088), '#4a3826'); f(BOX, d * .85, d * .53, .046, (.0022, .0150, .036), '#3d86e0', .56, .55)
    # ---- what is left of the city in the middle
    mid = lambda i: (np.abs(s[i]) > .034) & (np.abs(s[i]) < .070); n0 = len(L.inst)
    scatter(L, BOX, .0150, .0085, ['#6a6058', '#564e47', '#7a6f63', '#4a433d'], .8, mask=mid, slope=2); scatter(L, BOX, .0215, .021, ['#6e645b', '#5a5149', '#80756a'], .42, mask=mid, slope=2)
    for i in range(n0, len(L.inst)): k = L.inst[i]; L.inst[i] = (k[0], k[1], unit(k[2] + R.normal(0, .20, 3)), *k[3:])
    scatter(L, DEAD, .026, .020, ['#2b231d'], .7, mask=mid, slope=2); scatter(L, BALL, .044, .0045, ['#ff7a2a'], 1, mask=mid, glow=1.6, sink=-.002, slope=2)
    # ---- the arch: both halves still stand, each on its own side, and they do not touch
    o = unit(L.a + cx * L.e1 + cy * L.e2); U = ux * L.e1 + uy * L.e2; U = unit(U - o * (U @ o)); foot = L.lvl + .016
    span, top = .098, .205; cat = lambda v: top * (1 - (np.cosh(2.9 * v) - 1) / (np.cosh(2.9) - 1))
    for side, cut, lean in ((-1, .30, -.006), (1, .40, .004)):
        N = 46; v = np.linspace(1, cut, N + 1); P = [o * (foot + cat(a) - .012 * (a == 1)) + U * side * (span * a + lean * (1 - a)) for a in v]
        for j in range(N):
            d = P[j + 1] - P[j]; n = np.linalg.norm(d); w = .0185 - .0080 * j / N; soot = 1 - .62 * max(0, (j - N + 9) / 9)
            L.inst.append((CYL, P[j] - d / n * .002, d / n, 0, (w, w, n + .004), hexc('#dfe6ec') * soot, 0))
        for g, e in ((.009, 0), (.004, .5)): L.inst.append((BOX, P[-1] - d / n * .004, unit(d / n + U * side * (e - .25)), e * 3, (w * .42, w * .42, .010 + g), hexc('#4b4a48'), 0))
        L.inst.append((BALL, P[-1] + d / n * .013, d / n, 0, (.0115, .0115, .0115), hexc('#4aa8ff' if side < 0 else '#ff4a2e'), 2.4))
