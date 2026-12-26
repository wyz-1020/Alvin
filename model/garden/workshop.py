"""拼图工坊的工作台，正上方俯视。blender -b --factory-startup -P model/garden/workshop.py"""
import sys
from pathlib import Path
sys.argv = [sys.argv[0], '--', 'farm', '不渲染部件']
exec(compile((Path(__file__).resolve().parent / 'garden.py').read_text('utf8'), str(Path(__file__).resolve().parent / 'garden.py'), 'exec'))
clear(); rng.seed('工坊'); R = random.Random('工坊').uniform
W, H = 24, 15
wood = shades('台面', 'd9a468 d39c5e dfae74 cf9557 dba76d', .62)
box('底', (0, 0, -.4), (40, 30, .2), M('底板', '7d5230', .9), G)
y = -H / 2 - .6
while y < H / 2 + 1:  # 木板
    h = 1.5; x = -W / 2 - R(1, 6)
    while x < W / 2 + 1:
        w = R(6, 10); box('台板', (x + w / 2, y + h / 2, -.1), (w - .05, h - .05, .2), wood[int(R(0, 4.99))], G, .035); x += w
    y += h
for i in range(70):  # 木纹
    x, y0 = R(-12, 12), R(-7.5, 7.5); path('木纹', [(x + t * R(.5, .9), y0 + .02 * sin(t * 2 + i), .001) for t in range(int(R(2, 5)))], .012, M('木纹', 'b87f45', .8), G)
def flatten(name, pts, z0, z1, m, r=.02): return slab(name, [(p[0], -p[1]) for p in pts], z0, z1, m, r)
def at(x, y, a): c, s = cos(a), sin(a); return lambda u, v, z=0: (x + u * c - v * s, y + u * s + v * c, z)
def stick(name, P, u0, u1, v, r, z, m, n=6): path(name, [P(u0 + (u1 - u0) * i / n, v, z) for i in range(n + 1)], r, m, G)
P = at(2.0, -5.85, .1)  # 铅笔
stick('笔杆', P, -1.6, 1.3, 0, .15, .16, M('笔', 'ffb515', .4)); stick('笔箍', P, 1.3, 1.5, 0, .155, .16, M('箍', 'd6dde0', .3)); stick('橡皮', P, 1.5, 1.8, 0, .15, .16, M('橡皮', 'ff866b', .7))
for i in range(6): stick('笔尖', P, -1.6 - .09 * i, -1.7 - .09 * i, 0, .15 - .024 * i, .16, M('笔尖', 'f3d6a8' if i < 4 else '3a3a3a', .7), 1)
P = at(1.0, -6.8, -.04)  # 直尺
poly_ = [P(-2.3, -.32, .05)[:2], P(2.3, -.32, .05)[:2], P(2.3, .32, .05)[:2], P(-2.3, .32, .05)[:2]]
flatten('直尺', poly_, .0, .09, M('尺', '2aa69d', .35))
for i in range(23): u = -2.15 + i * .195; stick('刻度', P, u, u + .001, .22 if i % 5 else .15, .013, .1, M('刻度', 'fffaf0', .5), 1); path('刻度线', [P(u, .3, .095), P(u, .12 if i % 5 else .0, .095)], .012, M('刻度', 'fffaf0', .5), G)
P = at(5.0, -6.35, .4)  # 剪刀
for s in (-1, 1):
    c, sn = cos(.17 * s), sin(.17 * s); Q = lambda u, v, z=0: P(u * c - v * sn, u * sn + v * c, z)
    flatten('刀刃' + str(s), [Q(0, -.09)[:2], Q(1.7, -.02)[:2], Q(1.7, .02)[:2], Q(0, .12)[:2]], .1 + .06 * s, .15 + .06 * s, M('刀刃', 'dfe6ea', .25), .005); stick('刀柄', Q, -.6, 0, 0, .09, .1, M('刀柄', 'e8553c', .45))
    path('刀环', [Q(-.95 + .38 * cos(k * pi / 12), -.02 * s + .28 * sin(k * pi / 12), .1) for k in range(24)], .085, M('刀柄', 'e8553c', .45), G, True)
egg('剪刀钉', P(0, 0, .2), (.09, .09, .05), M('箍', 'd6dde0', .3), G)
for (x, y0, s) in ((-11.4, 6.6, 1.25), (11.2, -6.7, 1.1)):  # 盆栽
    egg('花盆', (x, y0, .3), (1.0 * s, 1.0 * s, .5), M('陶盆', 'd8764a', .7), G, .8); egg('土', (x, y0, .62), (.8 * s, .8 * s, .25), M('土', '6b4630', .9), G)
    for i in range(16): a, r = i * 2.4, .16 * s * (i ** .5); egg('叶', (x + r * cos(a) * 1.45, y0 + r * sin(a) * 1.45, 1.1 - r * .3), (.36 * s, .36 * s, .3), leaves[i % len(leaves)], G)
    for i in range(6): a = i * 1.05 + .4; flower(G, x + .72 * s * cos(a), y0 + .72 * s * sin(a), 1.35, .2 * s, SEA[i % 6])
VIEW, RIGHT, UP = Vector((0, 0, 1)), Vector((1, 0, 0)), Vector((0, 1, 0)); cam.rotation_euler = (0, 0, 0)
sc.render.film_transparent = False
OUT = HERE / 'out' / 'shop'; OUT.mkdir(exist_ok=True); META = OUT / 'meta.json'; meta = {}
shoot('table', (-W / 2, -H / 2, W / 2, H / 2), samples=64, ground=False, ppu=100)
