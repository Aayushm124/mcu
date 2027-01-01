# The Deadlands (k=38): Marvel Zombies wasteland south of The Shield
# Mix of low-density shambling zombie hordes (instanced ZOMBIE mesh) surging toward
# the golden Shield wall, a shattered leaning Corpse City, glowing toxic craters,
# one colossal undead brute towering amid the ruins, and 4 flying caped zombies
# hovering near the northern border.

DEAD_SKIN = ['#7d9468', '#6a7f58', '#8c997a', '#606e54', '#797d6b']
DEAD_BRUTE = '#5a784f'
DEAD_BRUTE_DARK = '#42593b'
DEAD_RAGS = '#3a2c22'
DEAD_CAPE = '#2b2430'
DEAD_TOXIC = '#8ce642'
DEAD_TRAIL = '#72d894'
DEAD_RUIN = ['#464843', '#383a36', '#565850', '#2e302c']


def _in_land(L, x, y, edge=.014):
    """Return (True, vertex_index, surface_point) if local (x, y) lies safely inside L."""
    q = unit(L.a + x * L.e1 + y * L.e2)
    d, idx = L.tree.query(q)
    return (d < .025 and L.d[idx] > edge), int(idx), q


def _yaw_toward_e2(L, extra=0.0):
    """Return yaw so local +Y (the direction ZOMBIE faces) points along L.e2 (north toward The Shield)."""
    up = L.a
    q = np.array([-up[1], up[0], 0.0, 1.0 + up[2]]) if up[2] > -.9999 else np.array([1.0, 0.0, 0.0, 0.0])
    q = q / np.linalg.norm(q)
    qx, qy, qz, qw = q
    ux = np.array([1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qz * qw), 2 * (qx * qz - qy * qw)])
    uy = np.cross(up, ux)
    # Local +X aligns with L.e1 when yaw = atan2(L.e1 @ uy, L.e1 @ ux); then local +Y aligns with L.e2.
    return float(np.arctan2(L.e1 @ uy, L.e1 @ ux)) + extra


def _colossal_zombie_brute(L, x, y, yaw, scale=1.0):
    """One giant Hulk-like undead brute standing amid the Corpse City ruins (~14 instances)."""
    ok, idx, _ = _in_land(L, x, y, edge=.02)
    if not ok:
        return
    s = scale * .058  # towering height roughly matching the shattered skyscrapers
    b = L.lvl + L.h[idx] - .002
    c, sn = np.cos(yaw), np.sin(yaw)

    def bput(t, lx, ly, lz, sz, col, gl=0, yw=None):
        # Local +X right, +Y forward (matches ZOMBIE facing)
        wx = x + (lx * c - ly * sn) * s
        wy = y + (lx * sn + ly * c) * s
        put(L, t, wx, wy, lz * s, (sz[0] * s, sz[1] * s, sz[2] * s), col, yaw if yw is None else yw, gl, base=b)

    # Thick legs & tattered shorts
    bput(BOX, -.17, .03, 0, (.18, .20, .34), DEAD_BRUTE_DARK)
    bput(BOX, .17, -.03, 0, (.18, .20, .34), DEAD_BRUTE_DARK)
    bput(BOX, 0, 0, .28, (.52, .30, .18), DEAD_RAGS)
    # Massive hunched torso & broad shoulders
    bput(TAPER, 0, .04, .42, (.64, .38, .40), DEAD_BRUTE)
    bput(BALL, -.28, .04, .68, (.24, .24, .22), DEAD_BRUTE)
    bput(BALL, .28, .04, .68, (.24, .24, .22), DEAD_BRUTE)
    # Hulking reaching arms
    bput(BOX, -.36, .16, .42, (.18, .36, .20), DEAD_BRUTE_DARK)
    bput(BOX, .36, .14, .45, (.18, .36, .20), DEAD_BRUTE_DARK)
    bput(BALL, -.38, .34, .44, (.16, .16, .16), DEAD_BRUTE)
    bput(BALL, .38, .32, .47, (.16, .16, .16), DEAD_BRUTE)
    # Jutting undead head + two eerie glowing eyes
    bput(BALL, 0, .15, .84, (.24, .24, .24), DEAD_BRUTE)
    bput(BALL, -.055, .26, .95, (.042, .042, .042), DEAD_TOXIC, gl=2.0)
    bput(BALL, .055, .26, .95, (.042, .042, .042), DEAD_TOXIC, gl=2.0)


def _flying_zombie(L, x, y, z, yaw, scale=1.0):
    """Superpowered flying zombie with tattered dark cape & eerie glowing trail (~4 instances)."""
    ok, idx, _ = _in_land(L, x, y, edge=.014)
    if not ok:
        return
    s = scale * .017
    b = L.lvl + L.h[idx] + z
    c, sn = np.cos(yaw), np.sin(yaw)

    def fput(t, lx, ly, lz, sz, col, gl=0):
        wx = x + (lx * c - ly * sn) * s
        wy = y + (lx * sn + ly * c) * s
        put(L, t, wx, wy, lz * s, (sz[0] * s, sz[1] * s, sz[2] * s), col, yaw, gl, base=b)

    # Hovering zombie body (instanced ZOMBIE mesh!)
    fput(ZOMBIE, 0, 0, 0, (.85, .85, 1.0), '#829a70')
    # Tattered dark cape streaming backward along -Y
    fput(BOX, 0, -.52, .36, (.56, .95, .08), DEAD_CAPE)
    # Faint glowing energy wake trailing behind
    fput(BALL, 0, -1.05, .32, (.28, .65, .22), DEAD_TRAIL, gl=1.45)
    fput(BALL, 0, .16, .84, (.18, .18, .14), DEAD_TOXIC, gl=1.8)


def deadlands(L):
    R = L.rng
    yw_north = _yaw_toward_e2(L)

    # 1. Charred ash-olive wasteland terrain with 3 sunken toxic craters
    h = hills(L, .028, 6)
    crater_specs = [
        (-.042, -.018, .026),
        (.048, .016, .024),
        (.008, -.044, .021),
    ]
    crater_mask = np.zeros(L.n, dtype=bool)
    crater_rim = np.zeros(L.n, dtype=bool)
    valid_craters = []
    for cx, cy, cr in crater_specs:
        ok, idx, _ = _in_land(L, cx, cy, edge=.018)
        if not ok:
            continue
        valid_craters.append((cx, cy, cr))
        dist = at(L, cx, cy) / cr
        # Depress bowl + raise jagged rim
        h = h - .015 * (1 - step(0, .88, dist)) + .006 * np.exp(-((dist - 1.0) / .24) ** 2)
        crater_mask |= dist < .68
        crater_rim |= (dist >= .68) & (dist < 1.05)

    prep(L, -.014, h, ['#2c2f29', '#3c4135', '#4f5443', '#5c5e4e'], '#353630', '#24241e')

    # Paint glowing toxic-green crater basins & narrow cracked toxic fissures across the ash
    paint(L, crater_mask, '#6cb832', .92)
    paint(L, crater_rim, '#23251f', .65)
    fissure = (np.abs(fbm(L.p + 19, 14, 3)) < .014) & (L.d > .016) & (~crater_mask)
    paint(L, fissure, '#76c438', .65)

    # Keep crater interiors clear of buildings
    L.keep[crater_mask] = 1

    # Add subtle emissive toxic pools inside each crater (3 instances total)
    for cx, cy, cr in valid_craters:
        ok, idx, _ = _in_land(L, cx, cy, edge=.018)
        if ok:
            put(L, CYL, cx, cy, -.001, (cr * 1.12, cr * 1.12, .003), DEAD_TOXIC, 0, glow=1.35)

    # 2. The Corpse City: compact cluster of leaning, shattered dark skyscrapers
    n0 = len(L.inst)
    city(
        L,
        sp=.026,
        lo=.014,
        hi=.062,
        cols=DEAD_RUIN,
        r0=.0,
        r1=.135,
        rot=.25,
        win=-.06,
        core=.11,
        fill=.46,
        street=4,
        kinds=(BOX, BOX, TAPER),
        jit=.28,
        edge=.018,
    )
    # Tilt ~45% of the ruins so they read as collapsed/shattered skyscrapers
    for i in range(n0, len(L.inst)):
        t, p, u, yw, sc, c, g = L.inst[i]
        if R.random() < .45:
            L.inst[i] = (t, p, unit(u + R.normal(0, .14, 3)), yw, (sc[0], sc[1], sc[2] * .82), c * .88, g)

    # Sparse twisted dead trees & bone-grey rubble (capped low for lightweight perf)
    scatter(L, DEAD, .024, .025, ['#2e2822', '#3c342b', '#24201c'], .78, edge=.014, cap=24)
    scatter(L, ROCK, .036, .011, ['#4f4e45', '#5d5b50'], 1.5, edge=.014, cap=20)
    scatter(L, BOX, .034, .0045, ['#7a786b', '#5e5c52'], 1.3, edge=.014, cap=18)

    # 3. Colossal Undead Brute standing amid the Corpse City ruins (Concept B landmark)
    _colossal_zombie_brute(L, .012, -.004, yw_north + .25, scale=1.0)

    # 4. 4 Flying Caped Zombies hovering near the northern Shield border (Concept B aerial threat)
    flyers = [
        (-.052, .036, .048, yw_north + .18, 1.05),
        (-.006, .046, .062, yw_north - .12, 1.15),
        (.042, .038, .052, yw_north - .22, 1.0),
        (.078, .022, .042, yw_north + .30, .95),
    ]
    for fx, fy, fz, fyw, fsc in flyers:
        _flying_zombie(L, fx, fy, fz, fyw, scale=fsc)

    # 5. Low-density instanced ZOMBIE hordes in 3 strategic storytelling packs (~60-70 total)
    #    Each zombie is 1 single GPU instance (~28 bytes)!
    def place_pack(cx, cy, radius, count, base_yaw, spread_yaw=.55):
        placed = 0
        attempts = 0
        while placed < count and attempts < count * 6:
            attempts += 1
            ang = R.uniform(0, 6.283)
            rad = radius * np.sqrt(R.uniform(0, 1))
            zx = cx + np.cos(ang) * rad
            zy = cy + np.sin(ang) * rad
            ok, idx, q = _in_land(L, zx, zy, edge=.012)
            if not ok or L.sl[idx] > 1.1 or crater_mask[idx]:
                continue
            sc = R.uniform(.0105, .0155)
            yw = base_yaw + R.normal(0, spread_yaw)
            col = var(L, DEAD_SKIN, .14)
            # Slight random lean for organic shambling feel
            up = unit(q + R.normal(0, .06, 3))
            L.inst.append((ZOMBIE, q * (L.lvl + L.h[idx] - .001), up, yw, (sc, sc, sc), col, 0))
            placed += 1

    # Pack 1: Surging north toward The Shield wall (west & east fronts)
    place_pack(-.032, .036, .034, 16, yw_north, .38)
    place_pack(.044, .032, .036, 16, yw_north, .38)
    # Pack 2: Spilling out of the leaning Corpse City ruins
    place_pack(-.004, .004, .042, 18, yw_north + .3, 1.4)
    # Pack 3: Stragglers circling the southern glowing craters
    place_pack(-.036, -.026, .032, 10, yw_north - .5, 2.2)
    place_pack(.042, -.018, .030, 8, yw_north + .6, 2.2)
