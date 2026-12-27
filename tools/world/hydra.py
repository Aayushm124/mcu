# Hydra Empire (k=26): comic-accurate fascist Art-Deco New York from Hail Hydra (2015)
# Features Hydra Square with a crimson-and-basalt Hydra Avengers Citadel, glowing mint-green
# propaganda screens, towering crimson banners, perimeter searchlight pylons, dense Art-Deco
# skyscrapers, and armored Hydra zeppelins patrolling above the skyline.

HYDRA_DARK = '#252c26'
HYDRA_IRON = '#364038'
HYDRA_SLATE = '#4a544b'
HYDRA_STONE = '#5d665c'
HYDRA_CRIMSON = '#b51e26'
HYDRA_RED_GLOW = '#ff362b'
HYDRA_SCREEN = '#6de8b8'
HYDRA_GOLD = '#d6b45a'
HYDRA_BEAM = '#fff0bf'


def _zeppelin(L, x, y, z, yaw, scale=1.0):
    """Armored Hydra dirigible patrolling above the skyline."""
    s = scale
    c, sn = np.cos(yaw), np.sin(yaw)
    # Main armored cigar hull (BALL sits on z=0..sz, length along local y)
    put(L, BALL, x, y, z, (.0105 * s, .029 * s, .0095 * s), HYDRA_IRON, yaw)
    # Crimson Hydra dorsal stripe flush along the top of the hull
    put(L, BOX, x, y, z + .0086 * s, (.0026 * s, .016 * s, .0014 * s), HYDRA_CRIMSON, yaw)
    # Tail fins (vertical & horizontal) centered on hull midpoint
    tx, ty = x + sn * .0115 * s, y - c * .0115 * s
    put(L, BOX, tx, ty, z, (.0014 * s, .0065 * s, .0095 * s), HYDRA_DARK, yaw)
    put(L, BOX, tx, ty, z + .0040 * s, (.0115 * s, .0060 * s, .0014 * s), HYDRA_DARK, yaw)
    # Underslung armored gondola + searchlight lamp flush beneath the hull
    put(L, BOX, x, y, z - .0026 * s, (.0038 * s, .011 * s, .0030 * s), HYDRA_DARK, yaw)
    gx, gy = x - sn * .0035 * s, y + c * .0035 * s
    put(L, BALL, gx, gy, z - .0046 * s, (.0028 * s, .0028 * s, .0028 * s), HYDRA_BEAM, yaw, 1.8)


def _hydra_emblem_ground(L, x, y, z, yaw, s, base=None):
    """3D Hydra skull-and-6-tentacles insignia lying flat on a plaza or rooftop."""
    c, sn = np.cos(yaw), np.sin(yaw)
    def pt(lx, ly):
        return x + lx * c - ly * sn, y + lx * sn + ly * c
    # Crimson medallion disc + glowing gold border ring
    put(L, CYL, x, y, z, (s * 1.05, s * 1.05, .0016), HYDRA_CRIMSON, yaw, 0, base=base)
    put(L, RING, x, y, z + .0016, (s * 1.06, s * 1.06, s * .6), HYDRA_GOLD, yaw, .7, base=base)
    # Skull cranium & jaw
    sx, sy = pt(0, s * .18)
    put(L, BALL, sx, sy, z + .0014, (s * .30, s * .32, .0030), HYDRA_GOLD, yaw, .85, base=base)
    jx, jy = pt(0, s * .03)
    put(L, BOX, jx, jy, z + .0014, (s * .17, s * .14, .0024), HYDRA_GOLD, yaw, .85, base=base)
    # Two dark eye sockets
    for side in (-1, 1):
        ex, ey = pt(side * s * .075, s * .18)
        put(L, BOX, ex, ey, z + .0034, (s * .06, s * .06, .0015), HYDRA_DARK, yaw, 0, base=base)
    # 6 radiating tentacles (3 left, 3 right) fanning outward and curving down
    for side in (-1, 1):
        for ang_deg, r1, r2, l1, l2 in (
            (-18, .18, .34, .22, .16),
            (-48, .18, .35, .24, .18),
            (-76, .16, .32, .22, .16),
        ):
            a = np.radians(ang_deg)
            tx1, ty1 = pt(side * np.cos(a) * s * r1, np.sin(a) * s * r1 - s * .02)
            put(L, BOX, tx1, ty1, z + .0014, (s * l1, s * .055, .0022), HYDRA_GOLD, yaw + side * a, .85, base=base)
            a2 = a - np.radians(24)
            tx2, ty2 = pt(side * np.cos(a) * s * r2, np.sin(a) * s * r2 - s * .06)
            put(L, BOX, tx2, ty2, z + .0014, (s * l2, s * .045, .0020), HYDRA_GOLD, yaw + side * a2, .85, base=base)


def _hydra_emblem_wall(L, dx, dy, dist, z, s, base=None):
    """3D Hydra skull-and-tentacles crest mounted vertically on a Citadel facade."""
    # Wall normal is (dx, dy); tangent along wall is (-dy, dx)
    tx, ty = -dy, dx
    def wput(t, u, dz, w_u, w_n, h_z, col, gl=0, proud=0.0):
        d = dist + proud
        px = dx * d + tx * u
        py = dy * d + ty * u
        sz = (w_n, w_u, h_z) if dx else (w_u, w_n, h_z)
        put(L, t, px, py, z + dz, sz, col, 0, gl, base=base)

    # Crimson heraldic backing plaque
    wput(BOX, 0, -s * .52, s * .96, .0020, s * 1.08, HYDRA_CRIMSON, .25, proud=0.0)
    # Gold skull head + jaw + dark eye sockets (proud of plaque so zero clipping)
    wput(BALL, 0, s * .06, s * .34, .0030, s * .34, HYDRA_GOLD, 1.05, proud=.0014)
    wput(BOX, 0, -s * .05, s * .20, .0024, s * .14, HYDRA_GOLD, 1.05, proud=.0014)
    for side in (-1, 1):
        wput(BOX, side * s * .08, s * .17, s * .065, .0022, s * .065, HYDRA_DARK, 0, proud=.0026)
    # 6 cascading Hydra tentacles (3 pairs descending left & right)
    for side in (-1, 1):
        # Upper outer tentacles
        wput(BOX, side * s * .24, -s * .14, s * .26, .0022, s * .075, HYDRA_GOLD, 1.0, proud=.0014)
        wput(BOX, side * s * .36, -s * .30, s * .085, .0022, s * .20, HYDRA_GOLD, 1.0, proud=.0014)
        # Middle tentacles
        wput(BOX, side * s * .17, -s * .32, s * .08, .0022, s * .28, HYDRA_GOLD, 1.0, proud=.0014)
        wput(BOX, side * s * .25, -s * .40, s * .14, .0022, s * .065, HYDRA_GOLD, 1.0, proud=.0014)
        # Inner lower tentacles
        wput(BOX, side * s * .07, -s * .44, s * .07, .0022, s * .36, HYDRA_GOLD, 1.0, proud=.0014)


def hydra_empire(L):
    R = L.rng
    # Rain-soaked dark olive-slate urban terrain with a flat central plaza (Hydra Square)
    prep(L, .0, flat(L, .012), ['#242c25', '#313b32', '#414b41'], '#2a312b', '#1e241f', flatr=.064)

    # Grand ceremonial boulevards crossing Hydra Square + crimson parade medians
    ave_x = np.abs(L.x) < .014
    ave_y = np.abs(L.y) < .014
    avenues = (ave_x | ave_y) & (L.r < .24)
    medians = ((np.abs(L.x) < .0032) | (np.abs(L.y) < .0032)) & (L.r > .066) & (L.r < .22)
    paint(L, avenues, '#1c211d', .92)
    paint(L, medians, '#7a1c22', .85)

    # Hydra Square paved basalt floor + radial 6-tentacle Hydra insignia pattern
    ang = np.arctan2(L.y, L.x)
    plaza = L.r < .064
    paint(L, plaza, '#202621', .95)
    ring_band = (np.abs(L.r - .052) < .0045) | (np.abs(L.r - .030) < .0035)
    spokes = (np.abs(np.sin(ang * 3.0)) < .16) & (L.r > .024) & (L.r < .058)
    paint(L, plaza & (ring_band | spokes), '#6e1d22', .82)
    paint(L, L.r < .024, '#363d35', .88)

    # Keep avenues clear for clean sightlines into Hydra Square
    L.keep[(ave_x | ave_y) & (L.r < .20)] = 1

    # ---- Centerpiece: Brutalist Art-Deco Hydra Avengers Citadel ----
    b = L.lvl + L.fl
    p = lambda t, x, y, z, s, col, yw=0, gl=0: put(L, t, x, y, z, s, col, yw, gl, base=b)

    # Stepped granite & iron-basalt plinth
    p(BOX, 0, 0, -.004, (.054, .054, .012), HYDRA_DARK)
    p(BOX, 0, 0, .008, (.048, .048, .003), HYDRA_STONE)

    # Main Art-Deco stepped monolith tiers (recessed lit windows)
    p(TAPER, 0, 0, .010, (.044, .044, .052), HYDRA_IRON, 0, -.55)
    p(BOX, 0, 0, .060, (.034, .034, .0035), HYDRA_STONE)
    p(TAPER, 0, 0, .062, (.032, .032, .052), HYDRA_SLATE, 0, -.65)
    p(BOX, 0, 0, .112, (.024, .024, .003), HYDRA_STONE)
    p(BOX, 0, 0, .114, (.020, .020, .032), HYDRA_DARK, 0, -.45)

    # Four corner Art-Deco buttress pylons
    for sx in (-1, 1):
        for sy in (-1, 1):
            p(TAPER, sx * .020, sy * .020, .008, (.011, .011, .078), HYDRA_DARK, 0, -2.35)
            p(BOX, sx * .020, sy * .020, .086, (.0065, .0065, .004), HYDRA_RED_GLOW, 0, 1.3)

    # Colossal 3D Hydra skull-and-tentacle emblems on all 4 facades of the Citadel
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        _hydra_emblem_wall(L, dx, dy, .0145, .089, .020, base=b)
        # Lower vertical crimson Hydra banner flanked by glowing mint-green propaganda screens
        w_b = (.0022, .010, .044) if dx else (.010, .0022, .044)
        p(BOX, dx * .021, dy * .021, .014, w_b, HYDRA_CRIMSON)
        w_s = (.0020, .013, .010) if dx else (.013, .0020, .010)
        p(BOX, dx * .0228, dy * .0228, .025, w_s, HYDRA_SCREEN, 0, 1.1)

    # Crown: twin dark iron horns, glowing crimson Hydra core, and tall needle spire
    p(BOX, -.009, 0, .145, (.004, .006, .016), HYDRA_IRON)
    p(BOX, .009, 0, .145, (.004, .006, .016), HYDRA_IRON)
    p(BALL, 0, 0, .152, (.011, .011, .011), HYDRA_RED_GLOW, 0, 1.75)
    p(CONE, 0, 0, .158, (.007, .007, .034), HYDRA_DARK)

    # ---- Monumental Ground-Level Hydra Emblems on the Ceremonial Plaza Approaches ----
    for ex, ey, eyaw in ((0, .044, 0), (0, -.044, np.pi), (.044, 0, -np.pi / 2), (-.044, 0, np.pi / 2)):
        _hydra_emblem_ground(L, ex, ey, .001, eyaw, .018, base=b)

    # ---- Hydra Square Perimeter: 8 Monumental Searchlight Pylons with Crimson Banners ----
    for a, c_y, g in ring(8, .058, np.pi / 8):
        p(TAPER, a, c_y, -.003, (.010, .010, .036), HYDRA_IRON, g)
        p(BOX, a * .92, c_y * .92, .008, (.0024, .0055, .020), HYDRA_CRIMSON, g)
        p(BALL, a, c_y, .036, (.0045, .0045, .0045), HYDRA_BEAM, g, 1.7)

    # ---- Dense Fascist Art-Deco New York Skyline ----
    # Inner downtown skyscrapers (tall, imposing, crisp Manhattan grid)
    n0 = len(L.inst)
    city(
        L,
        .0185,
        .020,
        .112,
        [HYDRA_IRON, HYDRA_SLATE, HYDRA_DARK, HYDRA_STONE, '#3c463d'],
        r0=.068,
        r1=.21,
        win=-.55,
        core=.15,
        rot=0,
        jit=.025,
        asp=.84,
        street=4,
        kinds=(BOX, BOX, TAPER),
    )

    # Mount glowing mint-green propaganda screens, crimson banners & rooftop Hydra emblems
    rooftop_emblems = 0
    for i in range(n0, len(L.inst)):
        t, pos, up, yw, sc, col, gl = L.inst[i]
        if t != BOX or sc[2] < .036:
            continue
        roll = R.random()
        if roll < .22:
            # Glowing mint-green "JOIN HYDRA" billboard screen on facade
            side = R.choice([-1, 1])
            dx = side * (sc[0] * .52)
            q_pos = unit(pos + dx * L.e1) * (np.linalg.norm(pos) + sc[2] * R.uniform(.35, .68))
            L.inst.append((BOX, q_pos, up, yw, (.0018, sc[1] * .72, sc[2] * .24), hexc(HYDRA_SCREEN), 1.15))
        elif roll < .38:
            # Draped crimson Hydra banner
            side = R.choice([-1, 1])
            dy = side * (sc[1] * .52)
            q_pos = unit(pos + dy * L.e2) * (np.linalg.norm(pos) + sc[2] * .18)
            L.inst.append((BOX, q_pos, up, yw, (sc[0] * .38, .0018, sc[2] * .58), hexc(HYDRA_CRIMSON), 0))
        # Place crisp rooftop Hydra emblems on up to 4 prominent flat-topped towers
        if rooftop_emblems < 4 and sc[0] > .013 and sc[1] > .013 and sc[2] > .052:
            r_pos = np.linalg.norm(pos)
            u_pos = pos / r_pos
            rx = (u_pos - L.a) @ L.e1
            ry = (u_pos - L.a) @ L.e2
            _hydra_emblem_ground(L, rx, ry, sc[2] + .0006, yw, min(sc[0], sc[1]) * .82, base=r_pos)
            rooftop_emblems += 1

    # Outer barracks / industrial suburbs (Hank Johnson's Hydra neighborhoods)
    city(
        L,
        .022,
        .009,
        .030,
        ['#4a5348', '#3c453c', '#586055', '#424940'],
        r0=.21,
        r1=.42,
        win=-.25,
        core=.28,
        rot=0,
        jit=.04,
        asp=.82,
        street=3,
        fill=.82,
        kinds=(BOX, TAPER),
    )

    # ---- Patrolling Armored Hydra Zeppelins Above the Skyline ----
    zeppelins = [
        (.088, .058, .135, .45, 1.05),
        (-.092, .045, .148, -.65, .95),
        (.052, -.105, .130, 1.20, 1.00),
        (-.070, -.088, .155, 2.15, .90),
    ]
    for zx, zy, zz, zyaw, zs in zeppelins:
        q = unit(L.a + zx * L.e1 + zy * L.e2)
        d, idx = L.tree.query(q)
        if d < .018 and L.d[idx] > .025:
            _zeppelin(L, zx, zy, zz, zyaw, zs)
