# 小镇地图：沿用 Alvin-Town/create.py 的地标，换成三种风格；荒废版换成工地围挡。由 garden.py 载入。
def ring_path(pm, dead):
    strip(G, '环路', [(6.61 * cos(i * pi / 90), 6.24 * sin(i * pi / 90)) for i in range(181)], .9, .021, pm)
    for ang, L in [(30, 10.2), (90, 10.56), (150, 7.6), (210, 10.5), (270, 10.4), (330, 10.6)]:
        a = rad(ang); strip(G, '支路', [(6.6 * cos(a), 6.24 * sin(a)), (L * cos(a), L * sin(a))], .85, .014, pm)
    if dead: return
    r_ = random.Random(3); pts = [(6.61 * cos(i * pi / 48), 6.24 * sin(i * pi / 48), i * pi / 48) for i in range(96)]
    for ang, L in [(30, 10.2), (90, 10.56), (150, 7.6), (210, 10.5), (270, 10.4), (330, 10.6)]:
        a = rad(ang); pts += [(d * cos(a), d * sin(a), a + pi / 2) for d in np.arange(7.1, L, .43)]
    for i, (x, y, a) in enumerate(pts):
        if FARM: [egg('路石', (x + r_.uniform(-.3, .3), y + r_.uniform(-.3, .3), .03), (r_.uniform(.09, .2), r_.uniform(.08, .16), .05), stonesM[(i + k) % 4], G, .8, n=8) for k in range(2)]
        elif JIANG:
            for k in (-1, 1): B('石板', (x + .2 * k * cos(a), y + .2 * k * sin(a), .03), (.38, .4, .05), stonesM[(i * 2 + k) % 4], .02).rotation_euler.z = a
        else: B('光砖', (x, y, .03), (.62, .38, .05), [white, beam, wood2][i % 3], .04).rotation_euler.z = a
def barrier(x, y, r=2.5):
    st1, st2 = M('围挡黄', 'e9b23c', .7), M('围挡深', '5b5348', .8); q = pt(G, '围挡', x, y); n = 12
    for i in range(n):
        a = 2 * pi * i / n; c = pt(q, '板', r * cos(a), r * .86 * sin(a)); c.rotation_euler.z = math.atan2(.86 * cos(a), -sin(a)); w = 2 * pi * r / n * .8
        for s_ in (-1, 1): B('桩', (s_ * w * .42, 0, .35), (.09, .09, .7), st2, .01, c)
        for k in range(4): B('斜纹', (-w * .375 + w * .25 * k, -.02, .5), (w * .25, .07, .26), st1 if k % 2 else st2, .005, c)
    for i in range(3): egg('沙堆', (-.5 + i * .55, .3 - .2 * i, .1), (.6, .5, .42 - .06 * i), M('沙', 'c4a877', .95), q, n=16)
    for i in range(4): B('木料', (.5, -.7, .08 + .13 * i), (1.3 - .1 * i, .3, .12), M('旧木', 'a08a6d', .9), .02, q).rotation_euler.z = .1 * i
    C(-.9, -.6, 0, .05, 1.5, st2, None, 8, 0, q); B('牌', (-.9, -.66, 1.35), (.95, .08, .6), st1, .05, q); B('牌纹', (-.9, -.71, 1.35), (.6, .02, .1), st2, .02, q)
def mini_garden(x, y, k, dead):
    """把 12×8 的测量花园按同一张平面图缩小放进地图"""
    global G, plants; keep = G; g_ = pt(keep, '测量花园', x, y, .03, 0, k); G = plants = g_
    soil = M('园土', 'b08a58', .95); flat('地', [(-.1, -.1), (12.1, -.1), (12.1, 8.1), (-.1, 8.1)], .01, soil if dead else M('草底', '6d9f33' if not SPACE else '2c6f95', .9))
    if dead:
        flat('枯草', LAWN, .03, M('枯草坪', 'cbb060', .95)); flat('泥', PATH, .03, mudM); flat('干池', POND, .03, M('干池', '97836a', .9)); flat('地基', DECK, .03, M('地基', '9c8464', .95)); flat('杂草', BED, .03, M('杂草地', '8f8a48', .9))
        blades('枯', scatter([(0, 0), (12, 0), (12, 8), (0, 8)], 2200), dryM, (.2, .5), .06, .1)
        old = M('旧木', 'a08a6d', .9); r_ = random.Random(2)
        for i in range(40):
            t = i / 40 * 40; px, py = (t, 8) if t < 12 else (12, 20 - t) if t < 20 else (32 - t, 0) if t < 32 else (0, t - 32)
            if r_.random() < .55: o = B('断桩', (px, -py, .5), (.3, .14, r_.uniform(.5, 1.2)), old, .03); o.rotation_euler = (r_.uniform(-.4, .4), r_.uniform(-.5, .5), 0)
    else:
        lawn(1, LAWN, 9000, True, .7); q = pt(G, '路', 0, -4, .02); tiles_rect(0, 30, 5, .2, 0, 0, q); flat('水', POND, .05, M('池水', {'farm': '4cc6e2', 'jiang': '5fb8a8', 'space': '7b8cff'}[THEME], .1))
        for i, a in enumerate(POND):
            c = POND[(i + 1) % 4]; d = math.dist(a, c); n = int(d / .5)
            for j in range(n): t = (j + .5) / n; egg('石', (a[0] + (c[0] - a[0]) * t, -(a[1] + (c[1] - a[1]) * t), .1), (.27, .2, .17), stonesM[(i + j) % 4], G, .8, n=8)
        slab('花土', BED, 0, .08, M('花土', '7c5232', .95), 0)
        for i, (px, py) in enumerate(scatter(BED, 70, 5)): plant(i % 3, i % 3, pt(G, '株', px, -py), 1.5)
        slab('地板', DECK, 0, .16, wood2, .02); pavilion(0, pt(G, '亭', 7.7, -6))
        for i, (px, py) in enumerate(scatter([(.4, .4), (11.6, .4), (11.6, 7.6), (.4, 7.6)], 420, 3)):
            if any(inside(p, np.array([(px, py)]))[0] for p in (LAWN, PATH, POND, DECK, BED)): continue
            C(px, -py, 0, .03, .25, grassM[0], None, 6, 0); bloom(G, px, -py, .3, .22, SEA[i % 6])
        for i in range(24): fence_piece(0).location = (i * .5, -8, 0); fence_piece(0).location = (i * .5, 0, 0)
        for i in range(16):
            a = fence_piece(0); a.location = (12, -i * .5, 0); a.rotation_euler.z = -pi / 2
            if not 6 < i < 11: a = fence_piece(0); a.location = (0, -i * .5, 0); a.rotation_euler.z = -pi / 2
        gate(pt(G, '门位', 0, -3.5))
    G = plants = keep
def town(dead):
    global hut, leaves, terracotta, lagoon, honey, wall, roofRed, turf_, SEA, cedar, softwood, red
    keep = hut, leaves, terracotta, lagoon, honey, wall, roofRed, SEA
    old_hut = hut
    if dead: leaves = shades('枯丛', '9a8a4e ab9a5b 87763f b8a868 7a6a3a a29152')
    elif SPACE: leaves = grassM + [grassM[1]]
    if JIANG: terracotta = lagoon = honey = shades('黛瓦', '46525a 525f67 3d484f 5a676e 49555c'); wall = M('粉墙', 'f7f3ea', .85); roofRed = M('黛帽', '4a565e', .8)
    if SPACE: terracotta = shades('舱红', '8fb4ff a7c6ff 7aa0f0 bcd4ff 97b9fb', .3); lagoon = shades('舱蓝', '8a7bff a79bff 6f5fe8 beb4ff 9486fb', .3); honey = shades('舱粉', 'ff9bdc ffb7e6 f27fca ffc9ee f98fd3', .3); wall = M('舱体', 'e6ecff', .3); roofRed = M('舱顶', '6f8cff', .3)
    if dead: terracotta = shades('旧瓦', '9c6a56 a97763 8f5f4d b48470 a06f5b') if not (JIANG or SPACE) else terracotta; wall = M('旧墙', 'cbb999', .9)
    def themed_hut(g, x, y, ori, S_, hero=False):
        f = pt(g, '屋', x, y, 0, ori, S_); global G; k = G; G = f
        if JIANG: jiang_house(0, 0, 5.2, 3.6, 2.5); f.scale = (S_ * 1.04,) * 3
        else: space_house(0, 0, 2.55)
        G = k; return f
    if JIANG or SPACE: hut = themed_hut
    g1, g2 = T['grass'], T['grass2']
    tm = noise_mat('岛草', (['94825a', 'a3906a', 'b09e76'] if not SPACE else ['5f5a78', '6d6787', '7a7494']) if dead else [g1, g2, g2], .16)
    pillar(G, '岛座', 0, 0, -1.25, 16.35, 1.14, M('岛沿', {'farm': '3ab5aa', 'jiang': '5d8f8a', 'space': '4a4fae'}[THEME] if not dead else '7d8a7c', .72), 16.52, 144, .27); pillar(G, '草坪', 0, 0, -.28, 16.46, .28, tm, 16.32, 144, .14)
    ring_path(noise_mat('镇路', ['b99f72', 'c8ae80'] if dead else {'farm': ['ecd9a4', 'f6e7ba'], 'jiang': ['8d9b98', 'a8b3ae'], 'space': ['7f86c4', '9ba1dc']}[THEME], .8), dead)
    p = scatter([(16.1 * cos(i * pi / 24), 16.1 * sin(i * pi / 24)) for i in range(48)], 42000, 2); r = np.hypot(p[:, 0], p[:, 1]); k = np.sin(p[:, 0] * .7 + 1) * np.cos(p[:, 1] * .6) + np.random.default_rng(1).normal(0, .5, len(p))
    ok_ = (abs(r - 6.43) > .75) & (r > 1) & (k > (.1 if dead else -.35)) & ~((p[:, 1] > 9.2) & (abs(p[:, 0]) < 6.5))
    blades('草', p[ok_], dryM if dead else grassM, (.08, .22), .035, .06)
    ns = {'root': G, 'cottage': pt(G, '占位', 0, 0, -50)}
    if dead and FARM: old_hut(G, 0, 1.43, 0, 1.09, True)
    else: hut(G, 0, 1.43, 0, 1.09, True)
    mini_garden(-12.75, 8.95, .59, dead)
    if dead:
        for x, y, r_ in [(0, 12.6, 2.3), (10.6, 6.2, 2.6), (11, -4.2, 2.9), (0, -12.4, 2.9), (-10.8, -5.3, 2.7)]: barrier(x, y, r_)
    else:
        globals().update(ns)
        exec(compile(cut('observ=pt(root', "plants=group("), 'create-zones', 'exec'), globals())
        exec(compile(cut("for i in range(16):\n    a=pi*2*i/16", 'studio(1920'), 'create-detail', 'exec'), globals())
    for i, (x, y, h) in enumerate([(-14.6, .8, .9), (-13.943, -2.479, .826), (-7.2, 12.2, 1.1), (-4.63, 13.423, .875), (5.031, 13.54, 1.019), (7.601, 11.174, 1.103), (14.056, 3.663, .836), (14.512, -.154, 1.051), (-7.476, -11.67, .692), (5.869, -10.35, .695), (-5.75, -7.16, .652), (-3.9, 3.4, .5), (4.1, 3.6, .5)]):
        if dead: bare_tree(x, -y, h * 1.3)
        elif FARM: fruit_tree(x, -y, h) if i % 2 else tree(x, y, h)
        elif JIANG: bamboo_grove(x, -y, h * 1.15, 11) if i % 3 != 1 else tree(x, y, h * .9)
        else: glow_tree(x, -y, h * 1.2, i)
    for i in range(72):
        a = i * 360 / 72
        if -122 < a - 360 < -39 or 72 < a < 105 or 136 < a < 166: continue
        a = rad(a); q = R(14.9, 15.6); s_ = R(.32, .6); egg('矮灌木', (q * cos(a), q * sin(a), s_ * .46), (s_,) * 3, leaves[i % 6], G, n=10)
    for i, (x, y) in enumerate([(-3.52, .12), (3.49, .32), (-2.6, -1.4), (2.7, -1.4), (4.6, 7.8), (-3.8, 8.6), (7.4, 1.0), (-7.6, .6), (-8.6, -2.0), (7.3, -1.8), (-4.6, -9.2), (4.725, -8.093), (-12.6, -8.2), (6.6, 7.4), (-8.4, -8.6)]): bush(x, -y, 1.1, True, dead)
    if JIANG and not dead:
        flat('荷塘', blob(0, 4.9, 2.6, 1.0, 4), .03, waterM_solid())
        for i in range(10): lily(1.7 * cos(i * .7), 4.9 + .6 * sin(i * .7), .3, i % 2 == 0, .05)
    if not dead:
        for i, (x, y) in enumerate(scatter([(15 * cos(j * pi / 24), 15 * sin(j * pi / 24)) for j in range(48)], 260, 5)):
            if abs(math.hypot(x, y) - 6.43) > .8 and not (-13.9 < x < -6.2 and 4.4 < y < 9.9) and y > -10 and not (abs(x) < 3.4 and -1.5 < y < 4.5): flower(G, x, y, .15, R(.09, .17), SEA[i % 6])
    hut, leaves, terracotta, lagoon, honey, wall, roofRed, SEA = keep
def shoot_town(name):
    x, y = 1920, 1488; loc, rot_ = cam.location.copy(), cam.rotation_euler.copy(); cam.location = (0, -31 * 3, 28.3 * 3); cam.rotation_euler = (Vector((0, 0, 1.68)) - Vector((0, -31, 28.3))).to_track_quat('-Z', 'Y').to_euler(); cam.location = Vector((0, 0, 1.68)) + (Vector((0, -31, 28.3)) - Vector((0, 0, 1.68))) * 3
    cam.data.ortho_scale = 36.5; sc.render.resolution_x, sc.render.resolution_y = x, y; sc.cycles.samples = 72; sc.render.filepath = str(OUT / (name + '.png')); t = time.time(); b.ops.render.render(write_still=True); cam.location, cam.rotation_euler = loc, rot_
    meta[name] = dict(w=x, h=y, ax=0, ay=0, ppu=1); META.write_text(json.dumps(meta, indent=0)); print('■', name, round(time.time() - t, 1), 's', flush=True); clear()
jobs.append(('town_new', lambda: town(False), dict(town=True))); jobs.append(('town_ruin', lambda: town(True), dict(town=True)))
