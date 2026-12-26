"""测量花园 · 可拼装部件渲染。沿用 Alvin-Town/create.py 的建模函数、材质与暖阳。

用法（低优先级，单进程）：
  nice -n 10 blender -b --factory-startup -P model/garden/garden.py -- <theme> [名称前缀,名称前缀…]
正交相机，1 个单位 = 1 米。同一个部件在任何位置的投影都一样，网页端可按数量一件件摆。
输出 model/garden/out/<theme>/<name>.png 与 meta.json（锚点像素）。
"""
import bpy as b, json, math, random, sys, time
from math import sin, cos, pi, radians as rad
from pathlib import Path
from mathutils import Vector
import numpy as np

HERE = Path(__file__).resolve().parent
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
THEME = args[0] if args else 'farm'
ONLY = args[1].split(',') if len(args) > 1 else []

# 复用小镇源文件里的建模函数与小屋、树、花
src = (HERE.parent / 'Alvin-Town' / 'create.py').read_text('utf8')
head = src.split('root=group(')[0].replace("ROOT=Path(__file__).resolve().parent", "ROOT=Path(r'%s')" % HERE)
exec(compile(head, 'create-head', 'exec'))
def cut(a, z): return src[src.index(a):src.index(z)]
exec(compile(cut('def colors(', '# Ring and six'), 'create-colors', 'exec'))
exec(compile(cut('def arch(', "house=group('01"), 'create-hut', 'exec'))

YAW, ELEV, PPU = 24, 52, 120
OUT = HERE / 'out' / THEME
OUT.mkdir(parents=True, exist_ok=True)
META = OUT / 'meta.json'
meta = json.loads(META.read_text()) if META.exists() else {}

exec(compile(cut('def flower(', 'for i in range(28)'), 'create-flower', 'exec'))
exec(compile(cut('def tree(', 'for x,y,h in [(-14'), 'create-tree', 'exec'))

# ---------- 三种小镇风格 ----------
T = {
 'farm': dict(grass='8fbe45', grass2='a8d255', dirt='c39a63', path='e8d3a0', wood='b06d3a', wood2='d79a58', light='ffd36b'),
 'jiang': dict(grass='7fae58', grass2='97c26c', dirt='b59b74', path='9fb0ac', wood='7a4a32', wood2='a7694a', light='ffb35c'),
 'space': dict(grass='4b5f9c', grass2='6276b8', dirt='7e7694', path='8bd5e6', wood='8794b8', wood2='c9d3ea', light='7af4ff'),
}[THEME]
def M(name, c, r=.6, e=0):
    k = '园·' + name + c
    return b.data.materials.get(k) or mat(k, c, r, e)
def shades(name, vals, r=.7): return [M(name + str(i), v, r) for i, v in enumerate(vals.split())]

# ---------- 相机：偏航 20°，俯角 52° ----------
sc.render.engine = 'CYCLES'
try:
    pr = b.context.preferences.addons['cycles'].preferences
    pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as e: print('CPU', e)
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_persistent_data = False
sc.view_settings.view_transform = 'Khronos PBR Neutral'
sc.world = b.data.worlds.new('天光'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes.get('Background')
sky = {'farm': (.60, .70, .86), 'jiang': (.66, .74, .80), 'space': (.42, .44, .80)}[THEME]
bg.inputs[0].default_value = (*sky, 1); bg.inputs[1].default_value = {'farm': .95, 'jiang': 1.0, 'space': .9}[THEME]
def sun(name, power, col, rx, ry, ang):
    d = b.data.lights.new(name, 'SUN'); d.energy = power; d.color = col; d.angle = ang
    o = b.data.objects.new(name, d); sc.collection.objects.link(o); o.rotation_euler = (rx, ry, 0); return o
sun('暖阳', {'farm': 3.6, 'jiang': 3.2, 'space': 2.6}[THEME], {'farm': (1, .92, .76), 'jiang': (1, .95, .86), 'space': (.86, .84, 1)}[THEME], .36, -.58, .09)
sun('补光', .7, (.80, .90, 1), .75, .9, 1.2)
cam = b.data.objects.new('主视角', b.data.cameras.new('主视角')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'
th, el = rad(YAW), rad(ELEV)
VIEW = Vector((sin(th) * cos(el), -cos(th) * cos(el), sin(el)))          # 指向相机
RIGHT = Vector((cos(th), sin(th), 0)); UP = VIEW.cross(RIGHT)
cam.rotation_euler = (-VIEW).to_track_quat('-Z', 'Y').to_euler()
cam.data.clip_end = 400
def scr(p): p = Vector(p); return p.dot(RIGHT), p.dot(UP)

stage = group('舞台')
def catcher(z=0, size=60):
    o = box('接影', (0, 0, z - .01), (size, size, .02), M('接影', 'ffffff'), stage); o.is_shadow_catcher = True; return o

def clear():
    for o in list(stage.children_recursive): b.data.objects.remove(o, do_unlink=True)
    for coll in (b.data.meshes, b.data.curves):
        for d in list(coll):
            if d.users == 0: coll.remove(d)

def shoot(name, box2=None, samples=48, ground=True, pad=.18, ppu=PPU, fit=0):
    """渲染 stage；锚点 = 世界原点。box2 = 屏幕范围 (x0,y0,x1,y1)，默认按物体包围盒。"""
    pts = []
    b.context.view_layer.update()
    if box2 is None:
        for o in stage.children_recursive:
            if o.type in ('MESH', 'CURVE') and not o.is_shadow_catcher and not o.is_holdout:
                for c in o.bound_box:
                    w = o.matrix_world @ Vector(c); pts.append(scr(w))
                    if ground and w.z > .02:  # 影子落点
                        pts.append(scr((w.x + .66 * w.z, w.y + .45 * w.z, 0)))
        xs, ys = zip(*pts); box2 = (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad)
    if ground: catcher()
    if fit: ppu = fit / max(box2[2] - box2[0], box2[3] - box2[1])
    x0, y0, x1, y1 = box2
    w, h = max(8, round((x1 - x0) * ppu)), max(8, round((y1 - y0) * ppu))
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    cam.data.ortho_scale = max(w, h) / ppu
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    cam.location = RIGHT * cx + UP * cy + VIEW * 120
    sc.cycles.samples = samples
    sc.render.filepath = str(OUT / (name + '.png'))
    t = time.time(); b.ops.render.render(write_still=True)
    meta[name] = dict(w=w, h=h, ax=round(-x0 * ppu, 1), ay=round(y1 * ppu, 1), ppu=round(ppu, 2))
    META.write_text(json.dumps(meta, indent=0))
    print('■', name, w, h, round(time.time() - t, 1), 's', flush=True)
    clear()

jobs = []
def job(name, **kw):
    def deco(fn): jobs.append((name, fn, kw)); return fn
    return deco

# ---------- 小零件 ----------
G = plants = stage
def P(x, y, z=0): return (x, -y, z)           # 平面图坐标（y 向下）→ 世界
def blades(name, pts, ma, h=(.07, .16), w=.022, lean=.05, seed=1):
    """一次生成几万片草叶。pts: N×2 平面图坐标，ma 为材质列表"""
    r = np.random.default_rng(seed); pts = np.asarray(pts, float); n = len(pts)
    if not n: return
    ang = r.uniform(0, 2 * pi, n); hh = r.uniform(*h, n); ww = w * r.uniform(.7, 1.3, n)
    dx, dy = np.cos(ang) * ww, np.sin(ang) * ww
    lx, ly = r.normal(0, lean, n), r.normal(0, lean, n)
    v = np.zeros((n * 5, 3)); X, Y = pts[:, 0], -pts[:, 1]
    v[0::5] = np.c_[X - dx, Y - dy, np.zeros(n)]; v[1::5] = np.c_[X + dx, Y + dy, np.zeros(n)]
    v[2::5] = np.c_[X - dx * .8 + lx * .4, Y - dy * .8 + ly * .4, hh * .55]; v[3::5] = np.c_[X + dx * .8 + lx * .4, Y + dy * .8 + ly * .4, hh * .55]
    v[4::5] = np.c_[X + lx, Y + ly, hh]
    i = np.arange(n)[:, None] * 5
    quads = i + np.array([0, 1, 3, 2]); tris = i + np.array([2, 3, 4])
    me = b.data.meshes.new(name); me.from_pydata(v.tolist(), [], quads.tolist() + tris.tolist())
    for m in ma: me.materials.append(m)
    mi = r.integers(0, len(ma), n); me.polygons.foreach_set('material_index', np.r_[mi, mi].astype('i'))
    me.polygons.foreach_set('use_smooth', np.ones(2 * n, bool)); me.update()
    o = b.data.objects.new(name, me); sc.collection.objects.link(o); o.parent = G; return o
def inside(p, pts):
    p = np.asarray(p); pts = np.asarray(pts); res = np.zeros(len(pts), bool); j = len(p) - 1
    for i in range(len(p)):
        a, c = p[i], p[j]
        hit = ((a[1] > pts[:, 1]) != (c[1] > pts[:, 1])) & (pts[:, 0] < (c[0] - a[0]) * (pts[:, 1] - a[1]) / (c[1] - a[1] + 1e-12) + a[0])
        res ^= hit; j = i
    return res
def scatter(poly_, n, seed=3):
    r = np.random.default_rng(seed); p = np.asarray(poly_, float); lo, hi = p.min(0), p.max(0)
    out = np.zeros((0, 2))
    while len(out) < n:
        q = r.uniform(lo, hi, (n, 2)); out = np.r_[out, q[inside(poly_, q)]]
    return out[:n]
def flat(name, pts, z, ma, g=None): return poly(g or G, name, [(x, -y) for x, y in pts][::-1], z, ma)
def slab(name, pts, z0, z1, ma, r=.03):
    n = len(pts); vs = [(x, -y, z) for z in (z0, z1) for x, y in pts]
    fs = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = mesh(name, vs, fs, ma, G, smooth=False)
    b.context.view_layer.objects.active = o
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return bevel(o, r)
def bloom(g, x, y, z, s, c, core=None, petals=5):
    for i in range(petals):
        a = i * 2 * pi / petals
        egg('瓣', (x + .62 * s * cos(a), y + .62 * s * sin(a), z), (.46 * s, .46 * s, .2 * s), c, g, n=10)
    bead(g, x, y, z + .08 * s, .36 * s, core or gold, 10)
LAWN = [(3, 0), (9, 0), (6, 4), (0, 4)]
BED = [(6, 4), (11, 4), (9, 0)]
PATH = [(0, 4), (6, 4), (6, 5), (0, 5)]
POND = [(1, 5), (3, 5), (4, 8), (0, 8)]
DECK = [(6, 4), (9, 4), (11, 6), (9, 8), (6, 8)]
GARDEN = [(0, 0), (12, 0), (12, 8), (0, 8)]
R = random.Random(20).uniform

for f_ in ('parts.py', 'town.py'): exec(compile((HERE / f_).read_text('utf8'), f_, 'exec'))

todo = [j for j in jobs if (not ONLY and not j[2].get('town')) or any(j[0] == o or (o.endswith('*') and j[0].startswith(o[:-1])) for o in ONLY)]
print('共', len(todo), '件', flush=True)
for name, fn, kw in todo:
    clear(); rng.seed(name); np.random.seed(7); R = random.Random(name).uniform
    fn(); shoot_town(name) if kw.get('town') else shoot(name, **kw)
print('完成', THEME)
