# 由 garden.py 载入执行。每个 @job 建一个部件，锚点是世界原点。
FARM, JIANG, SPACE = THEME == 'farm', THEME == 'jiang', THEME == 'space'
wood1, wood2 = M('木', T['wood'], .7), M('浅木', T['wood2'], .7)
white = M('白漆', {'farm': 'fff6e2', 'jiang': 'f5efe2', 'space': 'eef3ff'}[THEME], .5)
bamboo = shades('竹', {'farm': 'c9c35a b5b548 d8cf74', 'jiang': '9dba57 87a848 b6c96c', 'space': '7f8fd0 98a6e6 6a7bc0'}[THEME], .55)
rope = M('绳', 'c9a26a', .9)
glow = M('灯', T['light'], .3, 2.6)
redl = M('灯笼', 'ff5638', .4, 1.1)
beam = M('光束', '66f0ff', .3, 2.4)
grassM = shades('草', {'farm': '78b234 8ac43f 9dd04c 6aa62f aad95a', 'jiang': '5f9440 74a94c 8bbd5b 52843a 9cc66a', 'space': '2f7f9a 3c9db4 57c0c9 3a6bb0 7be0d8'}[THEME], .75)
dryM = shades('枯草', 'c9ab5c b8954a d8bd72 a5854a c2a968', .85)
soilM, soilD, mudM = M('泥土', 'b98d5c', .95), M('深土', '8d633e', .95), M('泥浆', '6f4c31', .55)
puddle = M('水洼', '7c8a86', .08)
leafM = leaves
stonesM = shades('石', {'farm': 'b9bcb4 cfcfc4 a3a9a4 dcd9cc', 'jiang': '8fa0a3 a5b3b3 7c8f94 b9c3c0', 'space': 'a9b6dd c3cdee 8f9dca dbe3fb'}[THEME], .8)
def B(name, p, d, m, r=.02, g=None): return box(name, p, d, m, g or G, r)
def C(x, y, z, r, h, m, r2=None, step=20, be=.01, g=None): return pillar(g or G, '柱', x, y, z, r, h, m, r2, step, be)
def rot(o, x=0, y=0, z=0): o.rotation_euler = (rad(x), rad(y), rad(z)); return o

# ===== ① 篱笆：每件 0.5 米，沿 x 或沿 y =====
def picket(g, x, h=.74, w=.16, m=None, t=.055):
    pts = [(-w / 2, 0), (w / 2, 0), (w / 2, h - .1), (0, h), (-w / 2, h - .1)]
    o = extrude('栅条', pts, t, m or white, g, .014); o.location.x = x; return o
def fence_piece(opt, L=.5, g=None):
    f = pt(g or G, '篱笆段', 0, 0)
    n = round(L / .5)
    if THEME == 'farm':
        if opt == 0:
            for z in (.2, .5): B('横木', (L / 2, .05, z), (L, .05, .075), wood2, 0, f)
            for i in range(2 * n): picket(f, .125 + .25 * i)
        elif opt == 1:
            for z in (.2, .52): B('竹横', (L / 2, .045, z), (L, .05, .05), bamboo[1], 0, f)
            for i in range(5 * n):
                C(.05 + .1 * i, 0, 0, .037, .66 + .05 * (i % 3), bamboo[i % 3], None, 12, .006, f)
                for z in (.27, .5): C(.05 + .1 * i, 0, z, .04, .018, bamboo[(i + 1) % 3], None, 12, 0, f)
        else:
            for i in range(n):
                C(.25 + .5 * i, 0, 0, .055, .62, wood1, .05, 14, .01, f)
                C(.25 + .5 * i, 0, .62, .085, .03, wood1, None, 14, .006, f)
                bead(f, .25 + .5 * i, 0, .73, .095, glow, 16)
            for z in (.24, .47): B('横木', (L / 2, 0, z), (L, .045, .055), wood2, 0, f)
    elif THEME == 'jiang':
        if opt == 0:
            for z in (.09, .37, .62): B('横枋', (L / 2, 0, z), (L, .06, .06), wood1, 0, f)
            for i in range(n):
                B('立枋', (.5 * i + .04, 0, .35), (.055, .055, .6), wood1, .008, f)
                B('格', (.5 * i + .27, 0, .5), (.03, .035, .24), wood2, 0, f); B('格', (.5 * i + .27, 0, .23), (.2, .035, .03), wood2, 0, f)
                B('格', (.5 * i + .27, 0, .23), (.03, .035, .28), wood2, 0, f)
        elif opt == 1:
            for i in range(n * 2):
                for a in (-1, 1):
                    o = C(.25 * i + .125, .02 * a, 0, .022, .72, bamboo[i % 3], None, 10, 0, f); o.location = (.25 * i + .125 - a * .125, .02 * a, .02); o.rotation_euler.y = a * .345
            B('竹横', (L / 2, 0, .6), (L, .07, .045), bamboo[1], 0, f); B('竹横', (L / 2, 0, .1), (L, .07, .045), bamboo[1], 0, f)
        else:
            B('横枋', (L / 2, 0, .60), (L, .05, .05), wood1, 0, f); B('横枋', (L / 2, 0, .14), (L, .05, .05), wood1, 0, f)
            for i in range(n):
                B('立柱', (.5 * i + .04, 0, .35), (.07, .07, .7), wood1, .012, f)
                egg('灯笼', (.5 * i + .28, -.02, .4), (.1, .1, .115), redl, f, n=16); C(.5 * i + .28, -.02, .51, .04, .03, gold, None, 12, 0, f); C(.5 * i + .28, -.02, .24, .015, .06, gold, None, 8, 0, f)
    else:
        if opt == 0:
            B('面板', (L / 2, 0, .36), (L, .05, .34), white, 0, f); B('饰条', (L / 2, -.03, .44), (L, .02, .05), beam, 0, f); B('扶手', (L / 2, 0, .58), (L, .1, .07), wood1, 0, f)
            for i in range(n): B('脚', (.5 * i + .1, 0, .1), (.1, .09, .2), wood1, .01, f)
        elif opt == 1:
            for i in range(n): C(.5 * i + .06, 0, 0, .055, .72, white, .045, 14, .01, f)
            for z in (.2, .38, .56): B('光', (L / 2, 0, z), (L, .035, .035), beam, 0, f)
        else:
            for z in (.2, .42): B('杆', (L / 2, 0, z), (L, .05, .05), wood2, 0, f)
            for i in range(n):
                C(.5 * i + .25, 0, 0, .06, .6, white, .045, 14, .01, f); bead(f, .5 * i + .25, 0, .7, .11, glow, 16)
    return f
def fence_job(opt, d):
    f = fence_piece(opt); f.rotation_euler.z = 0 if d == 'x' else -pi / 2
for o_ in range(3):
    for d_ in 'xy': jobs.append((f'fence{o_}{d_}', (lambda o=o_, d=d_: fence_job(o, d)), dict(pad=.06)))
@job('post', pad=.08)
def _():
    B('角柱', (0, 0, .44), (.17, .17, .88), wood1 if not FARM else white, .025); B('柱帽', (0, 0, .9), (.23, .23, .06), wood2, .02)
    if SPACE: bead(G, 0, 0, 1.0, .1, glow, 16)
def gate(g, open_=70):
    """沿 y 放：门洞从原点到平面图 y=+2"""
    f = pt(g, '门', 0, 0); f.rotation_euler.z = -pi / 2
    if FARM:
        for x in (.06, 1.94):
            B('门柱', (x, 0, .85), (.2, .24, 1.7), white, .04, f)
        arc = [(1 - .94 * cos(i * pi / 14), 0, 1.7 + .62 * sin(i * pi / 14)) for i in range(15)]
        curve(f, arc, .1, white)
        for i, p in enumerate(arc):
            for j in range(3):
                bead(f, p[0] + R(-.1, .1), R(-.16, .16), p[2] + R(-.05, .14), R(.1, .17), leaves[(i + j) % 6], 10)
            flower(f, p[0], -.18, p[2] + .05, .13, berries[i % 4] if i % 2 else flowers[2]); flower(f, p[0], .2, p[2] + .08, .12, flowers[i % 5])
        for s in (.06, 1.94):
            for k in range(5):
                bead(f, s + R(-.06, .06), R(-.1, .1), .25 + k * .3, R(.1, .15), leaves[k % 6], 10); flower(f, s, -.16, .3 + k * .3, .1, berries[k % 4])
    elif JIANG:
        for x in (.0, 2.0): B('墙垛', (x, 0, .8), (.36, .3, 1.6), white, .03, f)
        B('门额', (1, 0, 1.72), (2.5, .3, .3), white, .03, f)
        tile = M('黛瓦', '46525a', .8)
        for a in (-1, 1):
            q = pt(f, '坡', 1, a * .2, 1.98); q.rotation_euler.x = -a * .55
            for i in range(14): curve(q, [(-1.45 + i * .223, -.24, 0), (-1.45 + i * .223, .24, 0)], .06, tile)
            B('瓦底', (0, 0, -.02), (3.0, .5, .05), tile, .01, q)
        curve(f, [(-.62, 0, 2.3), (-.35, 0, 2.14), (1, 0, 2.12), (2.35, 0, 2.14), (2.62, 0, 2.3)], .07, tile)
        for x in (.35, 1.65): egg('灯笼', (x, -.05, 1.33), (.14, .14, .16), redl, f, n=16)
    else:
        ring = [(1 - 1.06 * cos(i * pi / 16), 0, .75 + 1.15 * sin(i * pi / 16)) for i in range(17)]
        for a in (-1, 1): curve(f, [(x, a * .1, z) for x, _, z in ring], .1, white)
        curve(f, [(1 - .95 * cos(i * pi / 16), 0, .75 + 1.03 * sin(i * pi / 16)) for i in range(17)], .05, beam)
        for x in (-.05, 2.05): B('基座', (x, 0, .38), (.36, .42, .78), wood1, .06, f)
        bead(f, 1, 0, 2.06, .14, glow, 16)
    for s, a in ((.14, -open_), (1.86, 180 + open_)):
        d = pt(f, '门扇', s, 0, .08, a)
        if SPACE: B('扇', (.4, 0, .4), (.78, .05, .7), M('玻璃', '9fe8ff', .1), .03, d); B('扇边', (.4, 0, .76), (.8, .08, .06), white, .02, d)
        else:
            m = wood2 if FARM else M('朱漆', 'a63a2b', .5)
            for i in range(5): B('板', (.09 + .155 * i, 0, .42 + (.05 * sin(i * pi / 4) if FARM else 0)), (.14, .05, .76), m, .015, d)
            for z in (.2, .62): B('横', (.4, -.035, z), (.78, .03, .09), wood1, .01, d)
@job('gate', samples=64)
def _(): gate(G)
@job('gate_broken', samples=64)
def _():
    old, old2 = M('旧木', 'a08a6d', .9), M('旧木2', '8a745a', .9)
    a = B('柱', (.0, -.05, .55), (.17, .17, 1.1), old, .02); a.rotation_euler = (.1, .16, 0)
    c = B('柱', (.35, -1.9, .1), (1.3, .16, .16), old2, .02); c.rotation_euler.z = -.5
    d = pt(G, '倒门', .75, -.95, .1, -28); d.rotation_euler.x = .1; d.rotation_euler.y = -.08
    for i in range(5): B('板', (-.32 + .17 * i, 0, 0), (.145, .95 - (.3 if i == 3 else 0), .05), old if i % 2 else old2, .012, d)
    for y in (-.3, .3): B('横', (0, y, .05), (.9, .09, .04), old2, .01, d)
@job('fence_broken', samples=64)
def _():
    old, old2 = M('旧木', 'a08a6d', .9), M('旧木2', '8a745a', .9)
    for i in range(5):
        o = picket(G, i * .27, .62 if i != 2 else .34, .15, old if i % 2 else old2); o.rotation_euler = (R(-.12, .35), R(-.3, .3), R(-.1, .1))
    r_ = B('横', (.5, .05, .24), (1.3, .05, .07), old2, .01); r_.rotation_euler.y = .16
    for i in range(3):
        o = picket(G, 0, .6, .15, old); o.location = (.2 + .5 * i, -.45 - .1 * i, .05); o.rotation_euler = (-pi / 2, 0, R(-1.2, 1.2))
@job('fence_down', samples=64)
def _():
    old, old2 = M('旧木', 'a08a6d', .9), M('旧木2', '8a745a', .9)
    for i in range(5):
        o = picket(G, 0, .62, .15, old if i % 2 else old2); o.location = (.25 * i, R(-.08, .08), .06); o.rotation_euler = (-pi / 2 + R(0, .1), 0, R(-.2, .25))
    r_ = B('横', (.5, -.2, .1), (1.3, .07, .05), old2, .01); r_.rotation_euler.z = .1
@job('pile_fence', samples=64)
def _():
    m = [white, wood2, bamboo[0]][0] if FARM else wood2
    for k in range(3):
        for i in range(4 - k):
            o = picket(G, 0, .95, .17, m if (i + k) % 3 else wood2, .07); o.location = (-.32 + .21 * i + .1 * k, .45, .05 + .085 * k); o.rotation_euler = (pi / 2, 0, R(-.05, .05))
    for y in (-.22, .22):
        curve(G, [(-.45, y, .02), (-.4, y, .16), (-.12, y, .33), (.2, y, .31), (.42, y, .13), (.45, y, .02)], .026, rope)

# ===== ② 小路 6 × 1，30 列 5 行，每块 0.2 米 =====
def tiles_rect(opt, nx, ny, s=.2, ox=0, oy=0, g=None):
    pal = {'farm': [shades('青石', '8fa7ab a3b7b8 7f979d b4c4c2 98aeb0'), shades('彩砖', 'f59c79 f7c667 8ccfb4 f2a7ae 9db9e6'), shades('圆石', 'd9cfbd c7bda9 e8dfcf b7b0a2 cfc0a4')],
           'jiang': [shades('青石', '71858d 859aa0 64777f 95a7aa 7b9096'), shades('黛砖', 'a9b1ad c9c6ba 8d9998 d8d1bf 9aa39c'), shades('卵石', 'c9c4b8 8f9a9b e2ddd0 aab0ac 7d8a8d')],
           'space': [shades('合金', 'b9c6ee a2b1e0 cfd9fb 93a3d6 c4cff4', .35), shades('彩光', 'ff9bd2 8ef0ff b79bff ffe08a 8effc2', .35), shades('月石', 'c8c4dc aeaacb dedaf0 9d99bd d1cbe6')]}[THEME][opt]
    for j in range(ny):
        for i in range(nx):
            x, y = ox + (i + .5) * s, oy + (j + .5) * s; m = pal[(i * 3 + j * 7 + (i * j) % 3) % 5]
            if opt == 2:
                B('底', (x, -y, .012), (s, s, .024), M('缝', 'a8977c' if FARM else ('8b8d84' if JIANG else '6f6a94'), .9), 0, g)
                egg('石', (x, -y, .035), (s * .46, s * .46, .034), m, g or G, .8, n=14)
            else:
                B('砖', (x, -y, .025), (s * .94, s * .94, .05), m, .012, g)
                if SPACE and opt == 0 and (i + j) % 5 == 0: B('光', (x, -y, .052), (s * .5, s * .5, .006), beam, 0, g)
for o_ in range(3): jobs.append((f'path{o_}', (lambda o=o_: tiles_rect(o, 30, 5)), dict(samples=64, box2=None, pad=.1)))
def ragged(poly_, amp=.09, step=.16, seed=2):
    r = random.Random(seed); out = []
    for i, a in enumerate(poly_):
        c = poly_[(i + 1) % len(poly_)]; n = max(1, int(math.dist(a, c) / step))
        for k in range(n):
            t = k / n; out.append((a[0] + (c[0] - a[0]) * t + r.uniform(-amp, amp), a[1] + (c[1] - a[1]) * t + r.uniform(-amp, amp)))
    return out
def blob(x, y, rx, ry, seed=1, n=26):
    r = random.Random(seed); ph = [r.uniform(0, 6) for _ in range(3)]
    return [(x + rx * cos(t) * (1 + .1 * sin(2 * t + ph[0]) + .07 * sin(3 * t + ph[1])), y + ry * sin(t) * (1 + .1 * sin(2 * t + ph[2]))) for t in [i * 2 * pi / n for i in range(n)]]
@job('mud', samples=64)
def _():
    flat('泥', ragged([(0, 0), (6, 0), (6, 1), (0, 1)], .07), .006, mudM)
    for i, (x, y, rx, ry) in enumerate([(.7, .55, .5, .28), (2.1, .4, .62, .27), (3.5, .62, .5, .26), (4.7, .36, .42, .22), (5.5, .66, .36, .2)]):
        flat('坑边', blob(x, y, rx * 1.16, ry * 1.22, i), .010, M('湿泥', '59391f', .4)); flat('水', blob(x, y, rx, ry, i), .014, puddle)
    for i in range(60):
        x, y = R(0, 6), R(.02, .98); egg('泥块', (x, -y, .01), (R(.03, .1), R(.03, .08), R(.02, .06)), [mudM, soilD][i % 2], G, n=8)
    for i in range(9):
        x = .35 + i * .62; egg('脚印', (x, -(.42 + .18 * (i % 2)), .012), (.1, .06, .012), M('湿泥', '59391f', .4), G, n=12)
    blades('杂草', [(R(0, 6), [R(-.05, .08), R(.92, 1.05)][i % 2]) for i in range(260)], dryM, (.08, .2), .02, .05)
def tile_stack(opt=0):
    for k, (x, y) in enumerate([(0, 0), (.27, .04), (.1, .3)]):
        g = pt(G, '摞', x - .15, -y + .1, 0, R(-9, 9))
        for z in range([5, 4, 3][k]):
            q = pt(g, '层', 0, 0, z * .055, R(-4, 4)); tiles_rect(opt if opt < 2 else 0, 1, 1, .22, 0, 0, q)
@job('pile_path', samples=64)
def _(): tile_stack(0)

# ===== ③ 草坪 =====
def lawn(opt, poly_=LAWN, n=52000, frame_=True, k=1):
    base = M('草底', {'farm': '6d9f33', 'jiang': '5a8a42', 'space': '2c6f95'}[THEME], .9)
    slab('底', poly_, 0, .05, base, 0)
    p = scatter(poly_, n)
    if opt == 0:  # 修剪出一道深一道浅
        u = (p[:, 0] + .75 * p[:, 1]) - 3
        band = ((u // 1).astype(int) % 2).astype(bool)
        blades('深', p[band], grassM[:2] + [grassM[3]], (.09, .15), .02, .025); blades('浅', p[~band], [grassM[2], grassM[4], grassM[1]], (.09, .15), .02, .025, 2)
    elif opt == 1:
        blades('草', p, grassM, (.1, .22), .02, .05)
        for i, (x, y) in enumerate(scatter(poly_, int(95 * k), 9)):
            c = ([flowers[0], flowers[1], flowers[2], flowers[3], palette[1]] if not SPACE else [M('亮花', v, .4, .8) for v in ('ff9bd2', '8ef0ff', 'ffe08a', 'd0b0ff', 'ffffff')])[i % 5]
            C(x, -y, .03, .012, .16, grassM[0], None, 6, 0); bloom(G, x, -y, .22, .085, c)
    else:
        blades('草', p[:int(n * .45)], grassM[:4], (.06, .12), .018, .03)
        cl = shades('三叶', {'farm': '58a03a 6fb548 4c9133 83c559', 'jiang': '4f8c4a 63a055 437c42 78b365', 'space': '37a6b0 53c4c0 2f8fae 82e6d6'}[THEME], .6)
        for i, (x, y) in enumerate(scatter(poly_, int(1500 * k), 5)):
            a0 = R(0, 6.3); s = R(.045, .07); z = R(.1, .16)
            for j in range(3): egg('叶', (x + s * .8 * cos(a0 + j * 2.094), -y + s * .8 * sin(a0 + j * 2.094), z), (s * .78, s * .78, .012), cl[(i + j) % 4], G, n=8)
        for i, (x, y) in enumerate(scatter(poly_, int(36 * k), 8)): egg('白球花', (x, -y, .21), (.055, .055, .055), flowers[2] if i % 3 else flowers[1], G, n=10)
    if frame_:
        for i, a in enumerate(poly_):
            c = poly_[(i + 1) % len(poly_)]; d = math.dist(a, c)
            o = B('沿条', ((a[0] + c[0]) / 2, -(a[1] + c[1]) / 2, .05), (d + .08, .07, .13), white if not JIANG else stonesM[1], .02); o.rotation_euler.z = math.atan2(-(c[1] - a[1]), c[0] - a[0])
for o_ in range(3): jobs.append((f'lawn{o_}', (lambda o=o_: lawn(o)), dict(samples=72, pad=.12)))
@job('lawn_dry', samples=64)
def _():
    flat('干土', ragged(LAWN, .05), .006, M('干草底', 'c3a263', .95))
    p = scatter(LAWN, 6500); k = np.sin(p[:, 0] * 2.1) * np.cos(p[:, 1] * 1.7) + np.random.normal(0, .35, len(p)); blades('枯', p[k > -.15], dryM, (.05, .16), .02, .07)
    for i, (x, y) in enumerate(scatter(LAWN, 9, 4)): flat('秃', blob(x, y, R(.2, .42), R(.12, .26), i), .009, soilM)
    old = M('旧木', 'a08a6d', .9)
    for i, a in enumerate(LAWN):
        c = LAWN[(i + 1) % 4]; d = math.dist(a, c); q = math.atan2(-(c[1] - a[1]), c[0] - a[0]); n = 3
        for j in range(n):
            if (i, j) in ((0, 1), (3, 2)): continue
            t = (j + .5) / n; o = B('歪边', (a[0] + (c[0] - a[0]) * t + R(-.05, .05), -(a[1] + (c[1] - a[1]) * t) + R(-.05, .05), .06), (d / n * .92, .07, .12), old, .015); o.rotation_euler = (R(-.12, .12), R(-.05, .05), q + R(-.07, .07))
@job('pile_lawn', samples=72)
def _():  # 一卷草皮
    N = 40; sp = [(.055 + .2 * t / N * 1.0, t * 2 * pi * 2.6 / N) for t in range(N + 1)]
    pts = [(r * cos(a), r * sin(a)) for r, a in sp]
    for w, m, off in ((.9, soilD, 0), (.9, grassM[1], .024)):
        vs = [(y_, (r + off) * cos(a), (r + off) * sin(a) + .29) for y_ in (-w / 2, w / 2) for r, a in sp]; n = N + 1
        mesh('卷', vs, [(i, i + 1, i + 1 + n, i + n) for i in range(N)], m, G)
    e = np.array([(R(-.45, .45), a) for a in np.random.uniform(0, 2 * pi, 2600)])
    vs, fs = [], []
    for i, (x, a) in enumerate(e):
        r0, r1 = .27, R(.32, .37); da = .06; vs += [(x - .012, r0 * cos(a), .29 + r0 * sin(a)), (x + .012, r0 * cos(a), .29 + r0 * sin(a)), (x + R(-.03, .03), r1 * cos(a + da), .29 + r1 * sin(a + da))]; fs.append((3 * i, 3 * i + 1, 3 * i + 2))
    for q in range(3):
        o = mesh('卷草', [v for i in range(q, len(e), 3) for v in vs[3 * i:3 * i + 3]], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(range(q, len(e), 3)))], grassM[q], G)

# ===== ④ 花坛 =====
@job('bed_weed', samples=64)
def _():
    flat('土', ragged(BED, .05), .006, soilD)
    blades('杂草', scatter(BED, 1500), dryM + [M('杂草', '7d8a3c', .8), M('杂草2', '95994c', .8)], (.12, .42), .026, .12)
    for i, (x, y) in enumerate(scatter(BED, 9, 6)):
        for j in range(4): bead(G, x + R(-.15, .15), -y + R(-.1, .1), R(.05, .15), R(.08, .15), [M('杂草', '7d8a3c', .8), dryM[1], dryM[3]][j % 3], 8)
@job('bed_soil', samples=64)
def _():
    slab('床', BED, 0, .07, M('花土', '7c5232', .95), 0)
    for i, (x, y) in enumerate(scatter(BED, 260, 6)): egg('土粒', (x, -y, .07), (R(.04, .1), R(.04, .08), R(.015, .05)), [soilD, M('花土', '7c5232', .95), M('花土2', '94683f', .95)][i % 3], G, n=8)
    for i, a in enumerate(BED):
        c = BED[(i + 1) % 3]; d = math.dist(a, c); n = int(d / .3)
        for k in range(n):
            t = (k + .5) / n; o = B('砖沿', (a[0] + (c[0] - a[0]) * t, -(a[1] + (c[1] - a[1]) * t), .08), (d / n * .93, .12, .17), (terracotta[k % 5] if FARM else stonesM[k % 4]), .025); o.rotation_euler.z = math.atan2(-(c[1] - a[1]), c[0] - a[0])
def plant(kind, v=0, g=None, s=1):
    g = pt(g or G, '花', 0, 0, 0, v * 47, s); st = grassM[0] if not SPACE else grassM[1]
    if kind == 0:   # 向日葵 / 牡丹 / 星星花
        h = .46 + .07 * (v % 3); C(0, 0, 0, .02, h, st, None, 8, 0, g)
        for a in (0, 2.2, 4.1): egg('叶', (.09 * cos(a), .09 * sin(a), h * .42), (.1, .055, .018), leafM[1] if not SPACE else grassM[2], g, n=8).rotation_euler.z = a
        q = pt(g, '盘', 0, -.03, h); q.rotation_euler = (rad(38), 0, -rad(v * 47) + rad(R(-8, 14)))
        if JIANG:
            c = [M('牡丹', x, .6) for x in ('f0648c', 'f9b3c6', 'e24a77')][v % 3]
            for ring_, (n, r, z) in enumerate(((7, .1, 0), (6, .065, .035), (4, .03, .06))):
                for i in range(n): egg('瓣', (r * cos(i * 2 * pi / n + ring_), r * sin(i * 2 * pi / n + ring_), z), (.055, .055, .032), c, q, n=8)
        else:
            y_ = [flowers[3], honey[1], honey[3]][v % 3] if FARM else M('星花', ['ffe08a', 'ffb7f0', '9ff5ff'][v % 3], .4, .9)
            n = 11 if FARM else 5
            for i in range(n):
                a = i * 2 * pi / n; e_ = egg('瓣', (.115 * cos(a), .115 * sin(a), 0), (.066, .034 if FARM else .05, .014), y_, q, n=8); e_.rotation_euler.z = a
            egg('芯', (0, 0, .012), (.075, .075, .03), M('葵芯', '6b3d1c', .8) if FARM else white, q, n=14)
    elif kind == 1:  # 郁金香 / 荷花苞 / 光铃
        c = [M('郁', x, .5, .7 if SPACE else 0) for x in {'farm': ('f4476b', 'ff9a3d', 'c86bd6'), 'jiang': ('f8a8c4', 'fbe3ea', 'ef7fa8'), 'space': ('ff8fd8', '8cb8ff', '9dffd9')}[THEME]][v % 3]
        h = .36 + .05 * (v % 3); C(0, 0, 0, .018, h, st, None, 8, 0, g)
        for a in (.4, 3.4): 
            e_ = egg('叶', (.06 * cos(a), .06 * sin(a), h * .45), (.035, .02, h * .42), leafM[0] if not SPACE else grassM[2], g, n=8); e_.rotation_euler = (0, .28 * cos(a), a)
        for i in range(5):
            a = i * 2 * pi / 5; e_ = egg('瓣', (.034 * cos(a), .034 * sin(a), h + .07), (.042, .03, .085), c, g, n=10); e_.rotation_euler = (0, 0, a)
    else:            # 薰衣草 / 兰草 / 水晶草
        c = [M('薰', x, .6, .8 if SPACE else 0) for x in {'farm': ('8e6fd8', 'a88bea', '7657c4'), 'jiang': ('6f8fe0', '8fabf0', 'a7a0ee'), 'space': ('7af4ff', 'b28dff', '6fffc8')}[THEME]]
        for k in range(5):
            a = k * 1.257; dx, dy = .055 * cos(a), .055 * sin(a); h = R(.3, .42)
            o = C(dx * .3, dy * .3, 0, .011, h, st, None, 6, 0, g); o.rotation_euler = (-dy * 2, dx * 2, 0)
            for j in range(6): bead(g, dx * (1 + j * .13) * 1.35, dy * (1 + j * .13) * 1.35, h * .55 + j * .042, .03 - .002 * j, c[(k + j) % 3], 8)
for k_ in range(3):
    for v_ in range(3): jobs.append((f'plant{k_}{v_}', (lambda k=k_, v=v_: plant(k, v)), dict(samples=56, pad=.05)))
@job('pile_bed', samples=64)
def _():
    for z in (.08, .22): 
        for y in (-.27, .27): B('筐板', (0, y, z), (.78, .035, .1), wood2, .01)
        for x in (-.39, .39): B('筐板', (x, 0, z), (.035, .57, .1), wood2, .01)
    B('土', (0, 0, .13), (.74, .5, .18), soilD, .01)
    for i in range(12):
        q = pt(G, '苗', -.28 + .185 * (i % 4), -.17 + .17 * (i // 4), .2, R(0, 360)); C(0, 0, 0, .012, .12, grassM[0], None, 6, 0, q)
        for a in (0, pi): egg('叶', (.055 * cos(a), 0, .13), (.055, .03, .014), leafM[2] if not SPACE else grassM[2], q, n=8)
        if i % 2: bead(q, 0, 0, .19, .045, flowers[i % 5], 8)

# ===== ⑤ 水池 =====
def inset(poly_, d):
    n = len(poly_); out = []
    area_ = sum(poly_[i][0] * poly_[(i + 1) % n][1] - poly_[(i + 1) % n][0] * poly_[i][1] for i in range(n)); sg = 1 if area_ > 0 else -1
    for i in range(n):
        p0, p1, p2 = Vector(poly_[i - 1]), Vector(poly_[i]), Vector(poly_[(i + 1) % n])
        e1, e2 = (p1 - p0).normalized(), (p2 - p1).normalized(); n1, n2 = Vector((-e1.y, e1.x)) * sg, Vector((-e2.y, e2.x)) * sg
        m = (n1 + n2); m = m / max(.2, m.dot(n1)); out.append(tuple(p1 + m * d))
    return out
def basin(poly_, z0, ma, rim_=True):
    n = len(poly_); vs = [(x, -y, .0) for x, y in poly_] + [(x, -y, z0) for x, y in inset(poly_, .16)]
    mesh('池壁', vs, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], ma, G, smooth=False)
    if rim_:
        r = random.Random(5)
        for i, a in enumerate(poly_):
            c = poly_[(i + 1) % n]; d = math.dist(a, c); k = int(d / .34)
            for j in range(k):
                t = (j + .5) / k; o = egg('池沿石', (a[0] + (c[0] - a[0]) * t, -(a[1] + (c[1] - a[1]) * t), .05), (d / k * .55, .13, r.uniform(.08, .12)), stonesM[(i + j) % 4], G, .7, n=12); o.rotation_euler.z = math.atan2(-(c[1] - a[1]), c[0] - a[0])
POND_Z = -.34
def hole():
    big = inset(POND, -6); n = 4
    o = mesh('遮罩', [(x, -y, -.004) for x, y in big + POND], [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], white, G, smooth=False); o.is_holdout = True
def pond_bottom(tiled=True):
    hole()
    q = inset(POND, .0)
    if tiled:
        pal = shades('池砖', {'farm': '58bfe0 7fd3ea 3ea7cf 9be0f0', 'jiang': '6fb7b0 8fccc3 559f9b a9ddd2', 'space': '7f8dff a4a9ff 6a6ff0 c1b6ff'}[THEME], .3); s = .25
        for j in range(12):
            for i in range(16):
                x, y = (i + .5) * s, 5 + (j + .5) * s
                if x < 1 - (y - 5) / 3 - .1 or x > 3 + (y - 5) / 3 + .1: continue
                B('池砖', (x, -y, POND_Z), (s * .94, s * .94, .03), pal[(i * 5 + j * 3 + i * j) % 4], .01)
    flat('池底', q, POND_Z - .012, M('池缝', 'eef7f5', .7) if tiled else M('裂泥', 'a98f6d', .95))
@job('pond_dry', samples=72, ground=False)
def _():
    pond_bottom(False); basin(POND, POND_Z, M('旧壁', '9b8a72', .9))
    crk = M('裂缝', '5f4730', 1)
    for i in range(16):
        x, y = scatter(POND, 40, 3)[i * 2]; a = R(0, 6.3); pts = [(x, y)]
        for k in range(5): a += R(-.8, .8); x += .17 * cos(a); y += .17 * sin(a); pts.append((x, y))
        pts = [p for p in pts if inside(inset(POND, .2), np.array([p]))[0]]
        if len(pts) > 1: strip(G, '缝', [(p[0], -p[1]) for p in pts], .035, POND_Z + .006, crk)
    for i, (x, y) in enumerate(scatter(inset(POND, .3), 14, 8)):
        o = B('碎瓷', (x, -y, POND_Z + .03), (R(.08, .2), R(.08, .16), .03), M('旧瓷', ['7fb4c4', '9cc7cf'][i % 2], .4), .006); o.rotation_euler = (R(-.2, .2), R(-.2, .2), R(0, 3))
    for i, (x, y) in enumerate(scatter(inset(POND, .3), 10, 11)): bead(G, x, -y, POND_Z + .03, R(.05, .1), stonesM[i % 4], 8)
@job('pond_tile', samples=64, ground=False)
def _(): pond_bottom(True); basin(POND, POND_Z, M('新壁', 'dfeef0', .6))
def waterM():
    m = b.data.materials.new('水面'); m.use_nodes = True; bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = rgb({'farm': '3fc3df', 'jiang': '4fae9f', 'space': '6f7cff'}[THEME]); bs.inputs['Roughness'].default_value = .12; bs.inputs['Alpha'].default_value = .62
    return m
def koi(x, y, a, c, g=None, z=-.1, s=1):
    k = pt(g or G, '鱼', x, -y, z, a, s); egg('身', (0, 0, 0), (.2, .075, .06), c, k, 1, 0, 16); egg('尾', (-.24, 0, 0), (.09, .06, .015), c, k, n=10); egg('斑', (.06, 0, .035), (.07, .05, .03), white, k, n=10)
    for q in (-1, 1): egg('鳍', (.05, .09 * q, -.01), (.05, .05, .01), c, k, n=8)
def lily(x, y, r, fl=False, z=-.08):
    m = M('荷叶', ['4f9b45', '66ae50'][int(x * 10) % 2] if not SPACE else '45d0c0', .5)
    n = 22; vs = [(x, -y, z)] + [(x + r * cos(.25 + i * 5.8 / n), -y + r * sin(.25 + i * 5.8 / n), z + .02) for i in range(n + 1)]
    mesh('荷叶', vs, [(0, i, i + 1) for i in range(1, n + 1)], m, G, smooth=False)
    if fl:
        c = M('荷花', 'f68db4' if not SPACE else 'ffb7f0', .5, .6 if SPACE else 0)
        for ring_, (k, rr, zz, tilt) in enumerate(((8, .1, .06, .9), (6, .06, .1, .45), (4, .025, .12, .15))):
            for i in range(k):
                a = i * 2 * pi / k + ring_ * .4; e_ = egg('瓣', (x + rr * cos(a), -y + rr * sin(a), z + zz), (.035, .055, .09), c, G, n=8); e_.rotation_euler = (0, tilt, a)
        bead(G, x, -y, z + .13, .035, gold, 8)
def pond_water(opt):
    pond_bottom(True); basin(POND, POND_Z, M('新壁', 'dfeef0', .6)); flat('水面', inset(POND, .06), -.1, waterM())
    if opt == 0:
        for i in range(3): lily([.75, 3.05, 1.3][i], [7.5, 7.6, 5.4][i], .2, i == 1)
        for i, (x, y) in enumerate([(.45, 7.8), (3.6, 7.75), (2.8, 5.25)]): blades('水草', [(x + R(-.1, .1), y + R(-.08, .08)) for _ in range(26)], grassM[:3], (.25, .5), .03, .06, i)
    elif opt == 1:
        for i, (x, y, r, f_) in enumerate([(1.4, 5.6, .22, 1), (2.6, 5.7, .26, 0), (.9, 6.6, .28, 0), (1.75, 6.5, .3, 1), (2.9, 6.6, .27, 1), (.7, 7.55, .3, 1), (1.6, 7.5, .33, 0), (2.5, 7.45, .3, 1), (3.3, 7.6, .26, 0)]): lily(x, y, r, f_)
    else:
        C(2, -6.6, POND_Z, .34, .42, stonesM[1], .3, 24, .03); C(2, -6.6, .08, .1, .3, stonesM[3], .08, 16, .02); C(2, -6.6, .34, .1, .1, stonesM[1], .3, 24, .02)
        spray = M('水花', 'e8fbff', .2, .5)
        for i in range(10):
            a = i * 2 * pi / 10
            for k in range(8):
                t = k / 7; bead(G, 2 + (.08 + .62 * t) * cos(a), -6.6 + (.08 + .62 * t) * sin(a), .5 + .75 * t - 1.32 * t * t, .034 - .012 * abs(t - .4), spray, 8)
        for k in range(5): bead(G, 2, -6.6, .5 + .09 * k, .045 - .005 * k, spray, 8)
for o_ in range(3): jobs.append((f'pond{o_}', (lambda o=o_: pond_water(o)), dict(samples=96, ground=False)))
@job('koi0', ground=False, samples=32, pad=.05)
def _(): koi(0, 0, 0, M('锦鲤', 'ff6a35', .4), z=0)
@job('koi1', ground=False, samples=32, pad=.05)
def _(): koi(0, 0, 180, M('锦鲤2', 'ffb02e', .4), z=0)
@job('pile_pond', samples=64)
def _():
    pal = shades('池砖', {'farm': '58bfe0 7fd3ea 3ea7cf 9be0f0', 'jiang': '6fb7b0 8fccc3 559f9b a9ddd2', 'space': '7f8dff a4a9ff 6a6ff0 c1b6ff'}[THEME], .3)
    for k, (x, y) in enumerate([(-.2, 0), (.12, -.05), (0, .25)]):
        for z in range([6, 4, 3][k]): o = B('砖', (x, y, .025 + z * .05), (.25, .25, .045), pal[(z + k) % 4], .01); o.rotation_euler.z = R(-.12, .12)

# ===== ⑥ 凉亭 =====
@job('deck_ruin', samples=64)
def _():
    slab('地基', DECK, 0, .05, M('地基', '9c8464', .95), .02)
    for i, (x, y) in enumerate(scatter(DECK, 60, 6)): egg('土', (x, -y, .05), (R(.06, .2), R(.05, .14), R(.02, .05)), [soilM, soilD, M('地基', '9c8464', .95)][i % 3], G, n=8)
    old, old2 = M('旧木', 'a08a6d', .9), M('旧木2', '8a745a', .9)
    for i, (x, y, a, l) in enumerate([(7, 5, 20, 1.5), (8.2, 5.6, -35, 1.7), (7.4, 6.7, 70, 1.3), (8.8, 6.6, 10, 1.2)]): o = B('倒柱', (x, -y, .16), (l, .15, .15), [old, old2][i % 2], .02); o.rotation_euler = (0, R(-.06, .06), rad(a))
    q = pt(G, '塌顶', 8.1, -6.1, .25, 18); q.rotation_euler.x = .5
    for i in range(6):
        for j in range(2): B('破瓦', (-.7 + .28 * i, -.3 + .5 * j, .03 * (i % 2)), (.26, .48, .05), [M('旧瓦', 'a4604a', .9), M('旧瓦2', 'b8755b', .9)][(i + j) % 2], .01, q)
    blades('杂草', scatter(DECK, 420, 12), dryM, (.1, .3), .024, .08)
@job('deck_mud', samples=64)
def _():
    slab('地基', DECK, 0, .05, M('地基', '9c8464', .95), .02)
    for i, (x, y) in enumerate(scatter(DECK, 130, 6)): egg('土', (x, -y, .05), (R(.06, .2), R(.05, .14), R(.02, .05)), [soilM, soilD, mudM][i % 3], G, n=8)
@job('deck', samples=72)
def _():
    pal = shades('地板', {'farm': 'd99a5b c98848 e6ad70 d18f50', 'jiang': '9c6240 8a5436 ae7450 7d4a30', 'space': 'dfe6fb c7d1f2 b3bfe8 eef2ff'}[THEME], .55)
    slab('垫层', DECK, 0, .1, wood1, .02); w = .25
    for j in range(16):
        y0, y1 = 4 + j * w, 4 + (j + 1) * w; ym = (y0 + y1) / 2; xr = 9 + (ym - 4 if ym < 6 else 8 - ym); x = 6 + (-.5 if j % 2 else 0)
        while x < xr:
            a, c = max(x, 6), min(x + 1, xr)
            if c - a > .02:
                k = (.5 * w if ym < 6 else -.5 * w) if c == xr else 0
                pts = [(a + .008, y0 + .008), (c - .008 - k, y0 + .008), (c - .008 + k, y1 - .008), (a + .008, y1 - .008)]; slab('板', pts, .1, .15, pal[(j * 3 + int(x * 2)) % 4], .008)
            x += 1
def pavilion(opt, g=None):
    """亭子中心在原点，六柱，网页端放在 (7.75, 6)"""
    f = pt(g or G, '亭', 0, 0, .15); rr = 1.2; H_ = 1.42; pm = wood1 if not SPACE else white
    if JIANG: pm = M('朱柱', 'a8402f', .5)
    pal = {'farm': terracotta, 'jiang': shades('黛瓦', '4a565e 56636b 414c54 5e6b72 4d5961'), 'space': shades('舱顶', '8fb4ff a7c6ff 7aa0f0 bcd4ff 97b9fb', .3)}[THEME]
    ps = [(rr * cos(rad(30 + 60 * i)), rr * sin(rad(30 + 60 * i))) for i in range(6)]
    for i, (x, y) in enumerate(ps):
        C(x, y, 0, .085, H_, pm, .075, 18, .01, f); C(x, y, 0, .13, .1, stonesM[1], None, 18, .02, f)
        x2, y2 = ps[(i + 1) % 6]; a = math.atan2(y2 - y, x2 - x); L = math.dist((x, y), (x2, y2))
        o = B('梁', ((x + x2) / 2, (y + y2) / 2, H_ - .06), (L, .1, .14), pm if not FARM else white, .015, f); o.rotation_euler.z = a
        if i not in (3, 4):
            for z in (.32, .52): o = B('栏', ((x + x2) / 2, (y + y2) / 2, z), (L, .05, .055), wood2, .01, f); o.rotation_euler.z = a
            for k in range(4): t = (k + 1) / 5; B('栏柱', (x + (x2 - x) * t, y + (y2 - y) * t, .3), (.045, .045, .44), wood2, .008, f)
    if opt == 0:
        R_ = 1.62; top = H_ + (.98 if not JIANG else .92)
        for i in range(6):
            a0, a1 = rad(60 * i), rad(60 * (i + 1)); N = 5
            for k in range(N):
                t0, t1 = k / N, (k + 1) / N + .04; c_ = (lambda t: H_ + .02 + (top - H_) * (t if not JIANG else t ** 1.5))
                r0, r1 = R_ * (1 - t0), R_ * (1 - min(t1, 1)); q = [(r0 * cos(a0), r0 * sin(a0), c_(t0)), (r0 * cos(a1), r0 * sin(a1), c_(t0)), (r1 * cos(a1), r1 * sin(a1), c_(min(t1, 1)) + .0), (r1 * cos(a0), r1 * sin(a0), c_(min(t1, 1)))]
                vs = q + [(x, y, z - .07) for x, y, z in q]; bevel(mesh('瓦', vs, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], pal[(i * 2 + k) % 5], f, smooth=False), .015)
            pts = [(R_ * 1.02 * cos(a0), R_ * 1.02 * sin(a0), H_ + (.02 if not JIANG else .22)), (R_ * .72 * cos(a0), R_ * .72 * sin(a0), H_ + .02 + (top - H_) * (.28 if not JIANG else .16)), (0, 0, top)]
            curve(f, pts, .05, pal[2])
        bead(f, 0, 0, top + .1, .13, gold if not SPACE else glow, 16)
    elif opt == 1:
        R_ = 1.46
        egg('圆顶', (0, 0, H_), (R_, R_, .92), pal[1], f, n=48)
        C(0, 0, H_ - .04, R_ + .05, .1, white, None, 40, .03, f)
        for i in range(8): curve(f, [(R_ * 1.01 * cos(i * pi / 4) * cos(t), R_ * 1.01 * sin(i * pi / 4) * cos(t), H_ + .93 * sin(t)) for t in [k * pi / 16 for k in range(9)]], .035, white)
        bead(f, 0, 0, H_ + 1.0, .13, gold if not SPACE else glow, 16)
    else:
        for i in range(9): B('花架', (-1.6 + .4 * i, 0, H_ + .1), (.08, 3.1, .1), pm if not FARM else white, .015, f)
        for y in (-1.15, 1.15): B('架梁', (0, y, H_ + .02), (3.5, .12, .12), wood1, .015, f)
        for i in range(120):
            x, y = R(-1.65, 1.65), R(-1.5, 1.5); bead(f, x, y, H_ + R(.12, .26), R(.09, .19), leaves[i % 6] if not SPACE else grassM[i % 5], 8)
        for i in range(46):
            x, y = R(-1.65, 1.65), R(-1.5, 1.5); flower(f, x, y, H_ + R(.26, .36), .1, (berries[i % 4] if FARM else M('紫藤', ['b18cec', 'cdb0f7', '9672dc'][i % 3], .6)) if not SPACE else M('亮花', ['ff9bd2', '8ef0ff', 'ffe08a'][i % 3], .4, .8))
        for i in range(26):
            a = R(pi, 2 * pi); x = R(-1.6, 1.6)
            for k in range(5): bead(f, x, -1.5, H_ + .1 - k * .07, .055 - .007 * k, (berries[i % 4] if FARM else M('紫藤', ['b18cec', 'cdb0f7', '9672dc'][i % 3], .6)) if not SPACE else glow, 8)
    t_ = C(0, 0, 0, .3, .32, stonesM[3], .34, 24, .02, f)
    for a in (30, 150, 270): C(.62 * cos(rad(a)), .62 * sin(rad(a)), 0, .14, .22, wood2, .16, 18, .02, f)
for o_ in range(3): jobs.append((f'pav{o_}', (lambda o=o_: pavilion(o)), dict(samples=72)))
@job('pile_deck', samples=64)
def _():
    pal = shades('地板', {'farm': 'd99a5b c98848 e6ad70 d18f50', 'jiang': '9c6240 8a5436 ae7450 7d4a30', 'space': 'dfe6fb c7d1f2 b3bfe8 eef2ff'}[THEME], .55)
    for k in range(4):
        for i in range(4 - k % 2): o = B('板', (0, -.35 + .24 * i + .1 * (k % 2), .04 + .075 * k), (1.15, .22, .065), pal[(i + k) % 4], .012); o.rotation_euler.z = R(-.04, .04)

# ===== ⑦ 花海与招牌 =====
SEA = [flowers[0], flowers[1], flowers[2], flowers[3], palette[1], palette[0]] if not SPACE else [M('亮花', v, .4, .8) for v in ('ff9bd2', '8ef0ff', 'ffe08a', 'd0b0ff', 'ffffff', '9dffd9')]
def clump(v):
    for i in range(5): bead(G, R(-.2, .2), R(-.13, .13), R(.03, .08), R(.07, .13), leaves[(i + v) % 6] if not SPACE else grassM[i], 10)
    for i in range(7 + v % 3):
        a = i * 2.4; r_ = .05 + .034 * i; x, y = r_ * cos(a), r_ * .7 * sin(a); h = .2 + R(0, .12); C(x, y, 0, .011, h, grassM[0], None, 6, 0); bloom(G, x, y, h, R(.085, .12), SEA[(v * 2 + (i % 2) * (1 + v)) % 6])
for v_ in range(6): jobs.append((f'sea{v_}', (lambda v=v_: clump(v)), dict(samples=56, pad=.05)))
def bush(x, y, s=1, fl=True, dead=False):
    g = pt(G, '丛', x, -y, 0, 0, s); pal = leaves if not dead else shades('枯丛', '9a8a4e ab9a5b 87763f b8a868 7a6a3a a29152')
    if SPACE and not dead: pal = grassM + [grassM[1]]
    for j in range(8):
        a = j * 2 * pi / 7 + x; r = R(.22, .4); bead(g, (cos(a) * .42) if j < 7 else 0, (.3 * sin(a)) if j < 7 else 0, .18 + (.12 if j == 7 else 0), r, pal[(j + 2) % 6], 12)
    if fl and not dead:
        for j in range(7): a = R(0, 6.3); flower(g, .45 * cos(a), .32 * sin(a) - .12, R(.36, .5), .085, SEA[j % 6])
    return g

# ===== 背景：荒废 / 焕新 =====
def noise_mat(name, cs, scale=1.2, rough=.95):
    m = b.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Roughness'].default_value = rough
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 5
    cr = nt.nodes.new('ShaderNodeValToRGB'); el_ = cr.color_ramp.elements
    el_[0].position, el_[1].position = .36, .66; el_[0].color, el_[1].color = rgb(cs[0]), rgb(cs[-1])
    if len(cs) > 2: e_ = el_.new(.5); e_.color = rgb(cs[1])
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], bs.inputs['Base Color']); return m
def bare_tree(x, y, h):
    m = M('枯干', '7a6248', .9)
    def arm(p, d, l, r, k):
        q = (p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l); curve(G, [p, tuple((p[i] + q[i]) / 2 + R(-.05, .05) for i in range(3)), q], r, m)
        if k:
            for i in range(3): a = R(0, 6.3); v = Vector((d[0] + .75 * cos(a), d[1] + .75 * sin(a), d[2] + .1)).normalized(); arm(q, v, l * .68, r * .6, k - 1)
        elif R(0, 1) < .5: bead(G, *q, R(.08, .16) * h, dryM[int(R(0, 4.9))], 8)
    arm((x, -y, 0), (R(-.1, .1), R(-.1, .1), 1), .95 * h, .11 * h, 2)
def bamboo_grove(x, y, h, n=9):
    for i in range(n):
        a, r = R(0, 6.3), R(0, .55) * h; bx, by, hh = x + r * cos(a), y + r * .7 * sin(a), R(2.0, 3.0) * h; m = bamboo[i % 3]
        lean = R(-.12, .12); q = pt(G, '竹', bx, -by); q.rotation_euler = (R(-.05, .05), lean, 0)
        for k in range(int(hh / .34)): C(0, 0, k * .34, .045 * h, .325, m, None, 10, .01, q)
        for k in range(16):
            z = hh * R(.42, 1.02); a = R(0, 6.3); L = R(.16, .3) * h
            e_ = egg('竹叶', (L * 1.1 * cos(a), L * 1.1 * sin(a), z), (L, .035, .012), leaves[k % 6], q, n=6); e_.rotation_euler = (0, R(.1, .6), a)
def glow_tree(x, y, h, i=0):
    c = [M('光冠', v, .4, .55) for v in ('6ff0ff', 'b48bff', 'ff9bdc', '7dffc4')]
    curve(G, [(x, -y, 0), (x + .1 * h, -y, .7 * h), (x - .04 * h, -y, 1.35 * h)], .1 * h, M('光干', '6b6fc4', .5)); k = c[i % 4]
    egg('伞', (x - .04 * h, -y, 1.5 * h), (.95 * h, .95 * h, .5 * h), k, G, .8, .25, 26)
    for j in range(9): a = j * .698; bead(G, x - .04 * h + .62 * h * cos(a), -y + .62 * h * sin(a), 1.72 * h + .03 * (j % 2), .09 * h, white, 10)
    for j in range(8): a = j * .785; C(x - .04 * h + .74 * h * cos(a), -y + .74 * h * sin(a), .98 * h, .022, .34 * h, c[(i + 1) % 4], None, 6, 0)
def fruit_tree(x, y, h):
    tree(x, -y, h)
    for j in range(15): a = R(0, 6.28); z = R(1.5, 2.5); r = 1.42 - .43 * (z - 1.98) ** 2; bead(G, x + h * r * cos(a), -y + h * r * sin(a), z * h, .12 * h, red, 10)
def jiang_house(x, y, w=3.2, d=2.2, h=1.5):
    q = pt(G, '白墙黛瓦', x, -y); tile = shades('黛瓦', '46525a 525f67 3d484f 5a676e 49555c'); wl = M('粉墙', 'f7f3ea', .85)
    B('墙', (0, 0, h / 2), (w, d, h), wl, .02, q); B('墙基', (0, 0, .12), (w + .06, d + .06, .24), stonesM[0], .02, q)
    extrude('山墙', [(-d / 2, h), (d / 2, h), (0, h + .72)], w - .02, wl, q, .01).rotation_euler.z = pi / 2
    for a in (-1, 1):
        s_ = pt(q, '坡', 0, a * d * .29, h + .36); s_.rotation_euler.x = -a * .58; n = int(w / .2)
        B('瓦底', (0, 0, 0), (w + .3, d * .74, .06), tile[2], .01, s_)
        for i in range(n + 1): curve(s_, [(-w / 2 - .06 + i * (w + .12) / n, -d * .37, .05), (-w / 2 - .06 + i * (w + .12) / n, d * .37, .05)], .062, tile[i % 5])
    curve(q, [(-w / 2 - .3, 0, h + 1.02), (-w / 2, 0, h + .84), (0, 0, h + .8), (w / 2, 0, h + .84), (w / 2 + .3, 0, h + 1.02)], .09, tile[0])
    dr = M('木门', '7c3f2a', .6); B('门', (0, -d / 2 - .02, .55), (.72, .07, 1.05), dr, .02, q); B('缝', (0, -d / 2 - .065, .55), (.03, .02, 1.0), wood2, 0, q); B('门檐', (0, -d / 2 - .16, 1.2), (1.1, .4, .08), tile[1], .02, q)
    for a in (-1, 1):
        o = C(a * w * .33, -d / 2 + .03, .82, .3, .06, dr, None, 28, .01, q); o.rotation_euler.x = pi / 2
        for k in (-1, 0, 1): B('窗格', (a * w * .33 + k * .15, -d / 2 - .05, .82), (.03, .02, .52), M('窗纸', 'ffe2a6', .5, .5), 0, q)
        egg('灯笼', (a * .62, -d / 2 - .25, 1.0), (.12, .12, .14), redl, q, n=14)
def space_house(x, y, r=1.35):
    q = pt(G, '圆顶舱', x, -y); C(0, 0, 0, r * 1.12, .34, wood1, r * 1.04, 40, .04, q); C(0, 0, .3, r, .5, white, None, 40, .04, q); C(0, 0, .52, r * 1.02, .1, beam, None, 40, .01, q)
    egg('穹顶', (0, 0, .8), (r, r, r * .82), M('舱体', 'e6ecff', .3), q, n=48)
    for i in range(6): a = i * pi / 3 + .3; curve(q, [(r * 1.01 * cos(a) * cos(t), r * 1.01 * sin(a) * cos(t), .8 + r * .83 * sin(t)) for t in [k * pi / 16 for k in range(9)]], .035, wood2)
    for a in (-52, 52): o = pt(q, '舷窗', 0, 0, .98, a); egg('窗', (0, -r * .97, .12), (.27, .1, .27), M('舷窗', '8df2ff', .2, 1.2), o, n=18)
    B('舱门', (0, -r - .05, .48), (.74, .3, .92), white, .1, q); B('门', (0, -r - .21, .44), (.52, .06, .74), M('舱门', '5c6ee0', .4), .06, q); B('门灯', (0, -r - .22, .94), (.4, .05, .06), beam, .01, q)
    C(.35, .2, .8 + r * .74, .03, .7, wood2, None, 8, 0, q); bead(q, .35, .2, .8 + r * .74 + .74, .1, glow, 14)
def backdrop(dead):
    global leaves, terracotta, wall, SEA
    keep = leaves, terracotta, wall, SEA
    g1, g2 = T['grass'], T['grass2']
    if dead:
        leaves = shades('枯丛', '9a8a4e ab9a5b 87763f b8a868 7a6a3a a29152'); SEA = dryM
        terracotta = shades('旧瓦', '9c6a56 a97763 8f5f4d b48470 a06f5b'); wall = M('旧墙', 'cbb999', .9)
    ground = noise_mat('地', ['94825a', 'a3906a', 'b09e76'] if dead and not SPACE else (['5f5a78', '6d6787', '7a7494'] if dead else [g1, g1, g2]), .45)
    B('大地', (6, -4, -.1), (60, 50, .2), ground, 0)
    soil = noise_mat('园土', ['a98251', 'bd9560', 'cba671'] if not SPACE else ['6f6787', '7f7797', '8e86a6'], .9)
    flat('园土', ragged([(-.18, -.18), (12.18, -.18), (12.18, 8.18), (-.18, 8.18)], .07, .2), .004, soil)
    pm = noise_mat('路', ['d8c08a', 'e8d3a0'] if FARM else (['8d9b98', 'a8b3ae'] if JIANG else ['8a8fc0', 'a6abd8']), 2.2)
    road = [(-14, 5.1), (-9, 4.7), (-5, 4.4), (-2, 4.5), (-.1, 4.5)]
    strip(G, '来路', [(x, -y) for x, y in road], 1.5, .006, pm if not dead else noise_mat('旧路', ['a8895d', 'b99a6b'], 2))
    r_ = random.Random(4)
    if not dead:
        for i in range(150):
            t = r_.uniform(0, 1); x = -13 + 13 * t; y = 4.5 + r_.uniform(-.65, .65) + (.5 * (1 - t) ** 2)
            if FARM: egg('路石', (x, -y, .02), (r_.uniform(.08, .2), r_.uniform(.07, .16), .04), stonesM[i % 4], G, .8, n=10)
            elif JIANG and i < 70: B('石板', (-13.2 + (i // 3) * .58, -(4.02 + (i % 3) * .48 + .5 * (1 - (i // 3) / 23) ** 2), .02), (.55, .45, .05), stonesM[(i * 3) % 4], .015)
            elif SPACE and i < 46: B('光砖', (-13.2 + (i // 2) * .58, -(4.2 + (i % 2) * .6 + .5 * (1 - (i // 2) / 23) ** 2), .02), (.52, .54, .05), [white, beam, wood2][(i * 2 + i // 2) % 3], .03)
    # 草地
    r = np.random.default_rng(3); p = np.c_[r.uniform(-14, 27, 200000), r.uniform(-13, 21, 200000)]
    sx = p[:, 0] * cos(th) - p[:, 1] * sin(th); sy = -(p[:, 0] * sin(th) + p[:, 1] * cos(th)) * sin(el)
    out = ~((p[:, 0] > -.25) & (p[:, 0] < 12.25) & (p[:, 1] > -.25) & (p[:, 1] < 8.25)) & (sx > -11.5) & (sx < 19.5) & (sy < 6) & (sy > -15.5) & ~((p[:, 0] < 0) & (abs(p[:, 1] - 4.5) < .8))
    wet = JIANG and not dead
    if wet: out &= ((p[:, 0] - 15.6) / 2.05) ** 2 + ((p[:, 1] - 6.8) / 1.5) ** 2 > 1
    dry_ = lambda x, y: not (wet and math.hypot(x - 15.6, (y - 6.8) * 1.2) < 2.7)
    k = np.sin(p[:, 0] * .9 + 1) * np.cos(p[:, 1] * .8) + r.normal(0, .5, len(p)); p1 = p[out & (k > (-.3 if not dead else .25))]
    blades('草', p1, grassM if not dead else dryM, (.07, .2), .026, .05)
    inn = (p[:, 0] > 0) & (p[:, 0] < 12) & (p[:, 1] > 0) & (p[:, 1] < 8) & (k > 1.05)
    blades('园内草', p[inn], dryM + ([M('杂草', '7d8a3c', .8)] if not SPACE else []), (.08, .24), .024, .08)
    q = p[out][:: 420]
    for i, (x, y) in enumerate(q):
        if abs(y - 4.5) < .9 and x < 0: continue
        if dead: (egg('石', (x, -y, .03), (R(.06, .16), R(.05, .13), R(.04, .09)), stonesM[i % 4], G, n=8) if i % 3 == 0 else None)
        else:
            for j in range(3): xx, yy = x + R(-.25, .25), y + R(-.2, .2); C(xx, -yy, 0, .01, .17, grassM[0], None, 6, 0); bloom(G, xx, -yy, .19, R(.06, .1), SEA[(i + j % 2) % 6])
    for i in range(46): x, y = r_.uniform(.3, 11.7), r_.uniform(.3, 7.7); egg('石', (x, -y, .01), (R(.04, .11), R(.04, .1), R(.02, .05)), stonesM[i % 4] if i % 2 else soilD, G, n=8)
    # 屋子
    hx, hy = 7.4, -2.9
    if FARM or dead and not (JIANG or SPACE): hut(G, hx, -hy, 0, .58, True)
    elif JIANG: jiang_house(hx, hy)
    else: space_house(hx, hy)
    trees = [(1.4, -2.0, .82), (3.4, -3.3, 1.0), (11.4, -2.2, .86), (14.0, -.9, 1.0), (15.2, 2.1, .8), (-2.4, .6, .86), (-4.6, 2.0, 1.02), (-7.6, 1.2, 1.1), (-3.3, 8.9, .72), (-6.0, 7.4, .95), (17.6, .4, 1.1), (-9, 6.8, 1.), (16.8, 5.4, .9), (.2, -4.6, 1.1), (12.8, -5, 1.1), (5.4, -6.6, 1.1), (9.8, -7, 1.1), (18.5, 9, 1.0), (-5.5, 12.2, .9)]
    for i, (x, y, h) in enumerate(trees):
        if not dry_(x, y): continue
        if dead: bare_tree(x, y, h * 1.15)
        elif FARM: fruit_tree(x, y, h) if i % 2 == 0 else tree(x, -y, h)
        elif JIANG: bamboo_grove(x, y, h) if i % 3 != 1 else tree(x, -y, h * .9)
        else: glow_tree(x, y, h, i)
    for i, (x, y, s_) in enumerate([(-1.4, 2.0, 1), (-1.2, 7.2, .9), (.4, 9.3, 1), (3.2, 9.5, .9), (6.4, 9.4, 1.05), (9.6, 9.6, 1), (12.4, 9.4, .9), (13.6, 6.4, 1), (13.4, 3.7, .9), (2.8, -1.2, .8), (5.1, -1.3, .75), (9.9, -1.2, .8), (12.6, -.6, .8), (14.8, 8.4, 1.1), (-3.4, 6.2, .8), (-1.4, 10.6, 1.1), (4.6, 11.4, 1.2), (8.2, 11.6, 1.1), (11.6, 11.8, 1.2), (15.4, 11.2, 1.1), (17.0, 7.2, 1.0)]):
        if not (dead and i % 3 == 1) and dry_(x, y): bush(x, y, s_, True, dead)
    if not dead and JIANG:
        flat('荷塘', blob(15.6, 6.8, 1.9, 1.3, 4), .01, waterM_solid())
        for i in range(9): lily(15.6 + 1.1 * cos(i * .75), 6.8 + .75 * sin(i * .75), .24, i % 2 == 0, .03)
    if FARM and not dead:
        for i in range(12):
            q = pt(G, '向日葵', 3.2 + .5 * i + R(-.1, .1), .82 + R(-.12, .12)); plant(0, i, q, 1.35)
    leaves, terracotta, wall, SEA = keep
def waterM_solid(): return M('浅塘', '5fb8a8' if JIANG else '7b8cff', .15)
BG = dict(box2=(-11.15, -14.8, 18.85, 5.2), samples=80, ground=False, ppu=90)
jobs.append(('bg_ruin', lambda: backdrop(True), BG)); jobs.append(('bg_new', lambda: backdrop(False), BG))

# ===== 合成材料图标 =====
IC = dict(fit=230, samples=64, pad=.08)
def ic(n, t):
    def deco(fn): jobs.append((f'ic{n}{t}', fn, IC)); return fn
    return deco
def heap(ms, n, rx, ry, s0, s1, box_=False, seed=2):
    r = random.Random(seed)
    for i in range(n):
        a, k = r.uniform(0, 6.3), r.uniform(0, 1) ** .6; s = r.uniform(s0, s1); z = (1 - k) * .28 + s * .5
        if box_: o = B('碎', (rx * k * cos(a), ry * k * sin(a), z), (s * 1.7, s * 1.3, .045), ms[i % len(ms)], .008); o.rotation_euler = (r.uniform(-.6, .6), r.uniform(-.6, .6), r.uniform(0, 3))
        else: egg('石', (rx * k * cos(a), ry * k * sin(a), z), (s, s * .8, s * .7), ms[i % len(ms)], G, .8, n=10)
@ic(1, 0)
def _():
    for k in range(3):
        for i in range(3 - k): o = B('木条', (-.2 + .2 * i + .1 * k, 0, .07 + .13 * k), (.15, 1.1, .11), [wood2, wood1][(i + k) % 2], .02)
    for y in (-.28, .28): curve(G, [(-.31, y, .02), (-.27, y, .2), (0, y, .43), (.27, y, .2), (.31, y, .02)], .03, rope)
@ic(1, 1)
def _(): fence_piece(0, 1.0)
@ic(1, 2)
def _():
    for x, y, a in ((0, 0, 0), (0, -1.0, 0)):
        for i in range(2): fence_piece(0).location = (x + .5 * i + (0 if y else 0), y, 0)
    for x in (0, 1.0):
        q = fence_piece(0, 1.0); q.rotation_euler.z = -pi / 2; q.location = (x, 0, 0)
    for x in (0, 1):
        for y in (0, -1): B('角柱', (x, y, .44), (.15, .15, .88), white, .02); B('帽', (x, y, .9), (.2, .2, .06), wood2, .02)
@ic(2, 0)
def _(): heap(stonesM, 26, .42, .34, .08, .16)
@ic(2, 1)
def _():
    for z in range(2):
        q = pt(G, '摞', -.44, .44, z * .13, 0); tiles_rect(0, 2, 2, .44, 0, 0, q)
        for o in q.children: o.scale.z = 2.4
@ic(2, 2)
def _():
    flat('缝', [(-.1, -.1), (1.7, -.1), (1.7, .7), (-.1, .7)], .004, soilM); tiles_rect(0, 8, 3, .2)
@ic(3, 0)
def _():
    sack = M('布袋', 'dcbf8c', .9); egg('袋', (0, 0, .3), (.34, .28, .34), sack, G, .75); C(0, 0, .56, .15, .1, sack, .23, 20, .02); curve(G, [(.15 * cos(t), .15 * sin(t), .57) for t in [i * pi / 8 for i in range(16)]], .025, red, )
    egg('标', (0, -.27, .32), (.13, .04, .13), cream, G); egg('芽', (-.045, -.31, .36), (.055, .02, .035), leafM[2], G, n=8); egg('芽', (.05, -.31, .37), (.055, .02, .035), leafM[1], G, n=8)
    for i in range(16): egg('籽', (R(-.5, .5), R(-.45, -.2), .02), (.03, .02, .018), [honey[1], wood2][i % 2], G, n=8)
@ic(3, 1)
def _():
    fn = next(f for n, f, k in jobs if n == 'pile_lawn'); fn()
@ic(3, 2)
def _(): lawn(1, [(x * .3, y * .3) for x, y in LAWN], 5200, True, .3)
@ic(4, 0)
def _():
    q = pt(G, '袋', 0, 0, 0, YAW); B('种子袋', (0, 0, .42), (.6, .12, .8), M('种袋', 'ffd98a', .7), .04, q); B('封口', (0, 0, .84), (.62, .13, .1), red, .02, q); o = pt(q, '花', 0, -.08, .42); o.rotation_euler.x = pi / 2; bloom(o, 0, 0, .02, .2, flowers[0]); 
    for i in range(12): egg('籽', (R(-.45, .45), R(-.5, -.2), .02), (.032, .02, .018), [soilD, wood1][i % 2], G, n=8)
@ic(4, 1)
def _():
    C(0, 0, 0, .2, .34, terracotta[1], .28, 24, .02); C(0, 0, .3, .31, .09, terracotta[3], None, 24, .02); C(0, 0, .36, .26, .04, soilD, None, 20, .01); C(0, 0, .38, .025, .28, grassM[0], None, 8, 0)
    for a in (0.3, 3.4): e_ = egg('叶', (.15 * cos(a), .15 * sin(a), .62), (.16, .08, .03), leafM[2], G, n=12); e_.rotation_euler = (0, -.4, a)
    egg('苞', (0, 0, .72), (.07, .07, .1), flowers[0], G, n=12)
@ic(4, 2)
def _():
    for i in range(9): a = i * 2.4; r = .1 * math.sqrt(i); q = pt(G, '株', r * cos(a) * 1.1, r * sin(a)); plant([0, 1, 2][i % 3], i, q, 1.1)
PALP = {'farm': '58bfe0 7fd3ea 3ea7cf 9be0f0', 'jiang': '6fb7b0 8fccc3 559f9b a9ddd2', 'space': '7f8dff a4a9ff 6a6ff0 c1b6ff'}[THEME]
@ic(5, 0)
def _(): heap(shades('池砖', PALP, .3), 22, .42, .34, .09, .15, True)
@ic(5, 1)
def _():
    pal = shades('池砖', PALP, .3)
    for z in range(3): 
        for i in range(4): B('砖', (-.21 + .42 * (i % 2), -.21 + .42 * (i // 2), .06 + .12 * z), (.4, .4, .1), pal[(i + z) % 4], .025)
@ic(5, 2)
def _():
    pal = shades('池砖', PALP, .3); P_ = [(x * .32, (y - 5) * .32) for x, y in POND]; slab('边', inset(P_, -.07), 0, .1, stonesM[3], .02)
    for j in range(6):
        for i in range(9):
            x, y = (i + .5) * .16 - .08, (j + .5) * .16
            if inside(inset(P_, .06), np.array([(x, y)]))[0]: B('砖', (x, -y, .11), (.15, .15, .05), pal[(i * 5 + j * 3 + i * j) % 4], .01)
@ic(6, 0)
def _():
    for k in range(3):
        for i in range(3): o = B('板', (0, -.25 + .25 * i, .05 + .09 * k), (1.1, .22, .075), [wood2, softwood, wood1][(i + k) % 3], .015); o.rotation_euler.z = R(-.05, .05)
@ic(6, 1)
def _():
    slab('垫', [(0, 0), (1.1, 0), (1.1, .9), (0, .9)], 0, .09, wood1, .02)
    for j in range(5):
        for i in range(2): x0 = 0 if i == 0 else (.62 if j % 2 else .42); x1 = 1.1 if i else (.62 if j % 2 else .42); B('板', ((x0 + x1) / 2, -(j + .5) * .18, .11), (x1 - x0 - .012, .168, .05), [wood2, softwood][(i + j) % 2], .01)
@ic(6, 2)
def _():
    C(0, 0, 0, 1.55, .15, wood1, None, 6, .03); pavilion(0)
@job('medal', fit=200, samples=64, pad=.05, ground=False)
def _():
    q = pt(G, '章', 0, 0, 0, YAW); q.rotation_euler.x = rad(90 - ELEV)
    f = pt(q, '面', 0, 0, 0)
    for s in (-1, 1): o = B('带', (.17 * s, -.42, -.03), (.2, .5, .03), [red, honey[1]][s > 0] if not SPACE else beam, .01, f); o.rotation_euler.z = .3 * s
    for i in range(14): a = i * 2 * pi / 14; egg('花边', (.44 * cos(a), .44 * sin(a), -.01), (.11, .11, .05), gold, f, n=12)
    C(0, 0, -.03, .44, .1, gold, None, 40, .02, f); C(0, 0, .05, .36, .03, cream, None, 40, .01, f)

# ===== 可自由摆放的小装饰 =====
def animal(kind):
    fur = {'rabbit': iv, 'cat': softwood, 'frog': leaves[2]}[kind]; q = pt(G, kind, 0, 0, 0, 12, .55)
    egg('身', (0, 0, .42), (.44, .44, .46), fur, q); egg('脸', (0, -.16, .95), (.55, .5, .5), fur, q)
    for a in (-1, 1):
        if kind == 'frog': bead(q, .27 * a, -.28, 1.4, .17, fur, 14); bead(q, .27 * a, -.42, 1.42, .1, iv, 12); bead(q, .27 * a, -.5, 1.42, .06, mirror, 10)
        else: bead(q, a * .22, -.6, 1.05, .08, mirror, 14); bead(q, a * .22 - .025, -.665, 1.09, .024, iv, 10)
        egg('脚', (a * .23, -.32, .15), (.18, .26, .14), cream if kind != 'frog' else fur, q, n=14); egg('腮', (a * .36, -.52, .88), (.09, .04, .06), berries[3], q, n=10)
        if kind == 'rabbit': o = egg('耳', (a * .2, -.02, 1.62), (.12, .09, .36), fur, q, n=14); o.rotation_euler.y = .16 * a; o = egg('耳里', (a * .21, -.09, 1.62), (.06, .04, .26), berries[3], q, n=12); o.rotation_euler.y = .16 * a
        if kind == 'cat': C(a * .34, -.1, 1.28, .2, .36, fur, .02, 5, 0, q)
    if kind != 'frog': bead(q, 0, -.67, .92, .055, berries[1], 10); egg('嘴边', (0, -.6, .86), (.18, .07, .11), cream, q, n=12)
    else: curve(q, [(-.2, -.62, .95), (0, -.66, .87), (.2, -.62, .95)], .02, deep)
    if kind == 'rabbit': bead(q, 0, .45, .4, .16, iv, 12)
    if kind == 'cat': curve(q, [(.2, .1, .2), (.62, .1, .42), (.66, .16, .8)], .09, fur)
@job('deco1', samples=64)
def _():
    B('柱', (0, 0, .4), (.1, .1, .8), wood1, .02); q = pt(G, '箱', 0, 0, .86, YAW - 14); B('箱', (0, 0, 0), (.52, .4, .34), red if not SPACE else white, .09, q); B('口', (0, -.21, .05), (.32, .03, .05), pane, .01, q); B('旗', (.29, 0, .16), (.03, .05, .26), gold, .01, q); B('旗', (.29, -.06, .25), (.03, .16, .1), gold, .01, q)
@job('deco2', samples=64)
def _():
    if JIANG:
        C(0, 0, 0, .2, .1, stonesM[1], None, 6, .02); C(0, 0, .1, .08, .4, stonesM[3], None, 6, .01); C(0, 0, .5, .2, .08, stonesM[1], None, 6, .02); C(0, 0, .58, .13, .2, glow, None, 6, .01); C(0, 0, .78, .3, .16, stonesM[1], .06, 6, .02); bead(G, 0, 0, .98, .06, stonesM[3])
    else:
        C(0, 0, 0, .13, .1, wood1 if FARM else white, None, 16, .02); C(0, 0, .08, .04, 1.05, wood1 if FARM else white, None, 12, 0); bead(G, 0, 0, 1.24, .17, glow, 20); C(0, 0, 1.38, .2, .1, teal if FARM else wood1, .03, 16, .01)
@job('deco3', samples=64)
def _(): animal('rabbit')
@job('deco4', samples=64)
def _():
    C(0, 0, 0, .05, .85, wood1, None, 12, 0); q = pt(G, '鸟屋', 0, 0, .85, YAW - 12); B('屋', (0, 0, .18), (.42, .36, .36), wood2 if not SPACE else white, .02, q)
    for a in (-1, 1): o = B('顶', (a * .15, 0, .46), (.4, .48, .05), teal if not JIANG else M('黛瓦', '46525a', .8), .015, q); o.rotation_euler.y = a * .72
    o = C(0, -.17, .2, .09, .03, pane, None, 20, 0, q); o.rotation_euler.x = pi / 2; bead(q, 0, -.24, .08, .025, wood1); bead(q, .02, -.3, .32, .0, gold)
    egg('鸟', (.32, -.1, .06), (.1, .09, .1), SEA[4], G, n=14).location = (.1, -.35, 1.0); 
@job('deco5', samples=64)
def _(): animal('frog')
@job('deco6', samples=64)
def _():
    q = pt(G, '椅', 0, 0, 0, YAW - 8); 
    for i in range(3): B('座', (0, -.12 + .14 * i, .3), (1.15, .12, .05), wood2, .015, q)
    for i in range(2): B('背', (0, .24, .48 + .17 * i), (1.15, .05, .13), wood2, .015, q)
    for a in (-1, 1): B('腿', (.45 * a, 0, .15), (.08, .36, .3), wood1, .015, q); B('柱', (.45 * a, .27, .4), (.07, .06, .55), wood1, .01, q)
@job('deco7', samples=64)
def _():
    C(0, 0, 0, .035, 1.0, white, None, 12, 0); q = pt(G, '风车', 0, -.05, 1.05, YAW)
    for i in range(6): a = i * pi / 3; m = [red, honey[1], teal, berries[3], palette[1], palette[2]][i]; o = mesh('叶', [(0, 0, 0), (.36 * cos(a), 0, .36 * sin(a)), (.3 * cos(a + .8), -.1, .3 * sin(a + .8))], [(0, 1, 2)], m, q, smooth=False)
    bead(q, 0, -.06, 0, .06, gold)
def sign(opt):
    q = pt(G, '招牌', 0, 0, 0, YAW); bw, bh = 2.3, .72
    if opt == 0:
        for a in (-1, 1): B('桩', (a * .85, .06, .6), (.13, .13, 1.2), wood1, .02, q)
        for i in range(3): B('板', (R(-.03, .03), 0, .72 + .25 * i), (bw + .1 * (i == 1), .09, .24), [wood2, softwood, wood2][i], .03, q)
        for i in range(12): x = -1.1 + .2 * i; bead(q, x, -.05, 1.38 + .05 * sin(i * 1.7), .11, leafM[i % 6], 10); flower(q, x, -.16, 1.42 + .05 * sin(i * 1.7), .075, SEA[i % 6])
    elif opt == 1:
        for a in (-1, 1): C(a * 1.05, .05, 0, .07, 1.62, white, .06, 14, .01, q); bead(q, a * 1.05, .05, 1.7, .12, glow if SPACE else gold)
        B('板', (0, 0, .97), (bw - .2, .1, bh), teal if FARM else (M('黑漆', '2f2b2a', .4) if JIANG else M('深屏', '2a2f7a', .3)), .08, q); B('框', (0, .02, .97), (bw - .08, .08, bh + .12), gold if not SPACE else beam, .08, q)
    else:
        for a in (-1, 1): B('石', (a * .8, .02, .2), (.36, .3, .4), stonesM[1], .05, q)
        egg('石牌', (0, 0, .8), (1.28, .17, .5), stonesM[3], q, .45, n=40)
        for i in range(10): bead(q, -1.1 + .24 * i, -.18, .1, R(.1, .16), leafM[i % 6], 10); flower(q, -1.1 + .24 * i, -.32, .2, .08, SEA[i % 6])
for o_ in range(3): jobs.append((f'sign{o_}', (lambda o=o_: sign(o)), dict(samples=64)))
@job('sea_ground', samples=64)
def _():
    B('草毯', (6, -4, .006), (11.96, 7.96, .012), M('草底', {'farm': '6d9f33', 'jiang': '5a8a42', 'space': '2c6f95'}[THEME], .9), 0)
    blades('草', scatter([(.03, .03), (11.97, .03), (11.97, 7.97), (.03, 7.97)], 60000), grassM, (.08, .2), .024, .05)

@job('patch_pond', samples=48, pad=.04)
def _():
    pal = shades('池砖', PALP, .3)
    for i in range(4): B('砖', (.125 + .25 * (i % 2), -.125 - .25 * (i // 2), .02), (.238, .238, .04), pal[i], .012)
