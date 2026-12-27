# Hydra Empire (k=26): comic-accurate fascist Art-Deco New York from Hail Hydra (2015)
# Features Hydra Square with a monumental red-edged Hydra Avengers Citadel, bold Hydra wall
# crests on all four facades, glowing mint-green propaganda screens, crimson banners,
# perimeter searchlight pylons, lower Art-Deco skyscrapers around the square, and armored
# Hydra zeppelins patrolling above the skyline.

HYDRA_DARK = '#252c26'
HYDRA_IRON = '#364038'
HYDRA_SLATE = '#4a544b'
HYDRA_STONE = '#5d665c'
HYDRA_CRIMSON = '#b51e26'
HYDRA_RED_GLOW = '#ff362b'
HYDRA_SCREEN = '#6de8b8'
HYDRA_GOLD = '#e6c25a'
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


def _yaw_for_e1(L):
    """Return yaw such that quat(L.a, yaw) maps local +X to L.e1 and local +Y to L.e2."""
    up = L.a
    q = np.array([-up[1], up[0], 0.0, 1.0 + up[2]]) if up[2] > -.9999 else np.array([1.0, 0.0, 0.0, 0.0])
    q = q / np.linalg.norm(q)
    qx, qy, qz, qw = q
    # Rotate (1, 0, 0) by q: local +X when yaw=0
    ux = np.array([1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qz * qw), 2 * (qx * qz - qy * qw)])
    uy = np.cross(up, ux)
    return float(np.arctan2(L.e1 @ uy, L.e1 @ ux))


def _hydra_emblem_wall(L, dx, dy, wall_half, z, s, yw, base=None):
    """Bold, simple 3D Hydra skull-and-tentacles crest mounted strictly outside a vertical wall."""
    # Wall normal is (dx, dy); tangent along wall is (-dy, dx)
    tx, ty = -dy, dx

    def wput(t, u, dz, w_u, w_n, h_z, col, gl=0, offset=0.0):
        d = wall_half + offset
        px = dx * d + tx * u
        py = dy * d + ty * u
        sz = (w_n, w_u, h_z) if dx else (w_u, w_n, h_z)
        put(L, t, px, py, z + dz, sz, col, yw, gl, base=base)

    # Solid crimson heraldic plate fully outside the vertical wall (inner face > wall_half)
    wput(BOX, 0, -s * .52, s * .94, .0022, s * 1.06, HYDRA_CRIMSON, .35, offset=.0016)
    # Bold gold skull head + jaw strictly in front of the crimson plate
    wput(BALL, 0, s * .08, s * .36, .0026, s * .36, HYDRA_GOLD, 1.15, offset=.0036)
    wput(BOX, 0, -s * .05, s * .22, .0022, s * .15, HYDRA_GOLD, 1.15, offset=.0036)
    # Two dark eye sockets strictly in front of the skull
    for side in (-1, 1):
        wput(BOX, side * s * .085, s * .20, s * .075, .0016, s * .075, HYDRA_DARK, 0, offset=.0050)
    # 6 bold, simple descending tentacles (3 left, 3 right) strictly in front of the crimson plate
    for side in (-1, 1):
        # Outer sweeping tentacle
        wput(BOX, side * s * .24, -s * .13, s * .24, .0022, s * .08, HYDRA_GOLD, 1.1, offset=.0036)
        wput(BOX, side * s * .34, -s * .33, s * .085, .0022, s * .22, HYDRA_GOLD, 1.1, offset=.0036)
        # Middle tentacle
        wput(BOX, side * s * .19, -s * .39, s * .085, .0022, s * .32, HYDRA_GOLD, 1.1, offset=.0036)
        # Inner lower tentacle
        wput(BOX, side * s * .075, -s * .44, s * .08, .0022, s * .37, HYDRA_GOLD, 1.1, offset=.0036)


def hydra_empire(L):
    R = L.rng
    yw0 = _yaw_for_e1(L)
    # Rain-soaked dark olive-slate urban terrain with a flat central plaza (Hydra Square)
    prep(L, .0, flat(L, .012), ['#242c25', '#313b32', '#414b41'], '#2a312b', '#1e241f', flatr=.072)

    # Grand ceremonial boulevards crossing Hydra Square + crimson parade medians
    ave_x = np.abs(L.x) < .014
    ave_y = np.abs(L.y) < .014
    avenues = (ave_x | ave_y) & (L.r < .24)
    medians = ((np.abs(L.x) < .0034) | (np.abs(L.y) < .0034)) & (L.r > .072) & (L.r < .22)
    paint(L, avenues, '#1c211d', .92)
    paint(L, medians, '#7a1c22', .85)

    # Hydra Square paved basalt floor + bold crimson ceremonial ring
    ang = np.arctan2(L.y, L.x)
    plaza = L.r < .072
    paint(L, plaza, '#202621', .95)
    ring_band = (np.abs(L.r - .060) < .005) | (np.abs(L.r - .038) < .004)
    spokes = (np.abs(np.sin(ang * 3.0)) < .15) & (L.r > .034) & (L.r < .065)
    paint(L, plaza & (ring_band | spokes), '#6e1d22', .82)
    paint(L, L.r < .034, '#363d35', .88)

    # Keep avenues clear for clean sightlines into Hydra Square
    L.keep[(ave_x | ave_y) & (L.r < .20)] = 1

    # ---- Centerpiece: Monumental Red-Edged Brutalist Hydra Avengers Citadel ----
    # Clearly wider and >2x taller than any surrounding building so it dominates from orbital view
    b = L.lvl + L.fl
    p = lambda t, x, y, z, s, col, yw=yw0, gl=0: put(L, t, x, y, z, s, col, yw, gl, base=b)

    # Wide stepped basalt plinth
    p(BOX, 0, 0, -.004, (.074, .074, .014), HYDRA_DARK)
    p(BOX, 0, 0, .010, (.066, .066, .003), HYDRA_STONE)

    # Tier 1: Wide vertical base monolith (w = 0.058, z = 0.012..0.072)
    p(BOX, 0, 0, .012, (.058, .058, .060), HYDRA_IRON, yw0, -.55)
    p(BOX, 0, 0, .071, (.061, .061, .0030), HYDRA_RED_GLOW, yw0, 1.35)

    # Tier 2: Vertical middle monolith for the 4 Hydra wall crests (w = 0.044, z = 0.074..0.134)
    p(BOX, 0, 0, .074, (.044, .044, .060), HYDRA_SLATE, yw0, -.60)
    p(BOX, 0, 0, .133, (.047, .047, .0030), HYDRA_RED_GLOW, yw0, 1.45)

    # Tier 3: Upper command keep (w = 0.030, z = 0.136..0.180)
    p(BOX, 0, 0, .136, (.030, .030, .044), HYDRA_DARK, yw0, -.45)
    p(BOX, 0, 0, .179, (.032, .032, .0026), HYDRA_RED_GLOW, yw0, 1.55)

    # Red glowing vertical edge lighting along all 4 corners of every tier
    for sx in (-1, 1):
        for sy in (-1, 1):
            p(BOX, sx * .0294, sy * .0294, .012, (.0028, .0028, .061), HYDRA_RED_GLOW, yw0, 1.45)
            p(BOX, sx * .0224, sy * .0224, .074, (.0026, .0026, .060), HYDRA_RED_GLOW, yw0, 1.55)
            p(BOX, sx * .0154, sy * .0154, .136, (.0024, .0024, .044), HYDRA_RED_GLOW, yw0, 1.65)
            # Four heavy corner buttress pylons framing the base
            p(TAPER, sx * .031, sy * .031, .010, (.014, .014, .092), HYDRA_DARK, yw0, -2.35)
            p(BOX, sx * .031, sy * .031, .102, (.008, .008, .005), HYDRA_RED_GLOW, yw0, 1.55)

    # Bold 3D Hydra crests on all 4 vertical Tier-2 facades (strictly outside wall_half = 0.022)
    # Plus plain crimson banners & glowing mint-green screens on Tier 1 (wall_half = 0.029)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        _hydra_emblem_wall(L, dx, dy, .022, .104, .034, yw0, base=b)
        w_b = (.0022, .013, .048) if dx else (.013, .0022, .048)
        p(BOX, dx * .0302, dy * .0302, .016, w_b, HYDRA_CRIMSON, yw0)
        # Flanking mint-green propaganda screens on Tier 1
        tx, ty = -dy, dx
        for side in (-1, 1):
            w_s = (.0020, .010, .012) if dx else (.010, .0020, .012)
            p(BOX, dx * .0302 + tx * side * .016, dy * .0302 + ty * side * .016, .028, w_s, HYDRA_SCREEN, yw0, 1.15)

    # Crown: twin dark iron horns, glowing crimson Hydra core, and tall needle spire
    p(BOX, -.011, 0, .180, (.005, .008, .022), HYDRA_IRON, yw0)
    p(BOX, .011, 0, .180, (.005, .008, .022), HYDRA_IRON, yw0)
    p(BALL, 0, 0, .186, (.015, .015, .015), HYDRA_RED_GLOW, yw0, 1.85)
    p(CONE, 0, 0, .196, (.009, .009, .046), HYDRA_DARK, yw0)

    # ---- Hydra Square Perimeter: 8 Monumental Searchlight Pylons with Plain Crimson Banners ----
    for a, c_y, g in ring(8, .066, np.pi / 8):
        p(TAPER, a, c_y, -.003, (.010, .010, .034), HYDRA_IRON, g)
        p(BOX, a * .92, c_y * .92, .008, (.0024, .0055, .018), HYDRA_CRIMSON, g)
        p(BALL, a, c_y, .034, (.0045, .0045, .0045), HYDRA_BEAM, g, 1.7)

    # ---- Fascist Art-Deco New York Skyline (kept lower near Hydra Square so Citadel dominates) ----
    n0 = len(L.inst)
    city(
        L,
        .019,
        .016,
        .076,
        [HYDRA_IRON, HYDRA_SLATE, HYDRA_DARK, HYDRA_STONE, '#3c463d'],
        r0=.076,
        r1=.21,
        win=-.55,
        core=.16,
        rot=0,
        jit=.025,
        asp=.84,
        street=4,
        kinds=(BOX, BOX, TAPER),
    )

    # Cap buildings closest to Hydra Square so the Citadel is >= 1.5x taller than anything near it
    for i in range(n0, len(L.inst)):
        t, pos, up, yw, sc, col, gl = L.inst[i]
        r_pos = np.linalg.norm(pos)
        u_pos = pos / r_pos
        rr = np.hypot((u_pos - L.a) @ L.e1, (u_pos - L.a) @ L.e2)
        if rr < .125 and sc[2] > .056:
            L.inst[i] = (t, pos, up, yw, (sc[0], sc[1], .056), col, gl)

    # Mount glowing mint-green propaganda screens & plain crimson banners onto downtown skyscrapers
    n1 = len(L.inst)
    for i in range(n0, n1):
        t, pos, up, yw, sc, col, gl = L.inst[i]
        if t != BOX or sc[2] < .030:
            continue
        roll = R.random()
        if roll < .24:
            # Glowing mint-green "JOIN HYDRA" billboard screen on facade
            side = R.choice([-1, 1])
            dx = side * (sc[0] * .52)
            q_pos = unit(pos + dx * L.e1) * (np.linalg.norm(pos) + sc[2] * R.uniform(.35, .65))
            L.inst.append((BOX, q_pos, up, yw, (.0018, sc[1] * .72, sc[2] * .26), hexc(HYDRA_SCREEN), 1.15))
        elif roll < .40:
            # Plain crimson Hydra banner
            side = R.choice([-1, 1])
            dy = side * (sc[1] * .52)
            q_pos = unit(pos + dy * L.e2) * (np.linalg.norm(pos) + sc[2] * .18)
            L.inst.append((BOX, q_pos, up, yw, (sc[0] * .38, .0018, sc[2] * .58), hexc(HYDRA_CRIMSON), 0))

    # Outer barracks / industrial suburbs (Hank Johnson's Hydra neighborhoods)
    city(
        L,
        .022,
        .009,
        .028,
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
        (.096, .062, .140, .45, 1.05),
        (-.098, .050, .155, -.65, .95),
        (.058, -.108, .135, 1.20, 1.00),
        (-.074, -.092, .160, 2.15, .92),
    ]
    for zx, zy, zz, zyaw, zs in zeppelins:
        q = unit(L.a + zx * L.e1 + zy * L.e2)
        d, idx = L.tree.query(q)
        if d < .018 and L.d[idx] > .025:
            _zeppelin(L, zx, zy, zz, zyaw, zs)
