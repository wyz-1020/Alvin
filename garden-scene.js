// 花园场景：正交投影，一米一格。孩子写的数字直接决定摆多少件材料。
const Scene = (() => {
  const TH = 24 * Math.PI / 180, EL = 52 * Math.PI / 180, C = Math.cos(TH), S = Math.sin(TH), SE = Math.sin(EL), CE = Math.cos(EL);
  const TASKS = window.GARDEN_TASKS.tasks, META = window.GARDEN_SPRITES, ART = window.GARDEN_ART;
  const POLY = Object.fromEntries(TASKS.map(t => [t.id, t.poly]));
  const V = (x, y, z = 0) => [x * C - y * S, (x * S + y * C) * SE - z * CE];
  const back = (vx, vy) => { const q = vy / SE; return [vx * C + q * S, q * C - vx * S]; };
  const depth = (x, y) => x * S + y * C;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - (1 - t) ** 3;
  const bounce = t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; };
  const rand = seed => () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;

  // ---------- 图片 ----------
  const imgs = {};
  let theme = 'farm';
  const src = (set, n) => ART ? ART[set][n] : `assets/garden/${set}/${n}.webp`;
  function load(set) {
    if (!imgs[set]) imgs[set] = {};
    return Promise.all(Object.keys(META[set]).map(n => imgs[set][n] ? 0 : new Promise(ok => {
      const im = new Image(); im.onload = im.onerror = ok; im.src = src(set, n); imgs[set][n] = im;
    })));
  }
  async function warm() { // 先在后台把图解开，第一次画到时不会顿一下
    if (!window.createImageBitmap) return; for (const set of ['farm', 'alvin']) for (const n in imgs[set] || {}) { const im = imgs[set][n]; if (!im.naturalWidth || /^(ic|medal|deco)/.test(n)) continue; try {
      const d = im.src.startsWith('data:') && atob(im.src.slice(im.src.indexOf(',') + 1)), b = await createImageBitmap(d ? new Blob([Uint8Array.from(d, c => c.charCodeAt(0))], { type: 'image/webp' }) : im); b.naturalWidth = b.width; imgs[set][n] = b; await new Promise(r => setTimeout(r)); // 从数据块解图不占主线程
    } catch { /* 解不开就用原图 */ } }
  }
  const spr = n => { const set = META[theme][n] ? theme : META.alvin[n] ? 'alvin' : 'farm'; return { im: imgs[set] && imgs[set][n], m: META[set][n] }; };

  // ---------- 相机 ----------
  const cv = document.getElementById('stage'); let g = cv.getContext('2d', { alpha: false });
  let W = 0, H = 0, D = 1, inset = { l: 0, r: 0, t: 64, b: 0 };
  const cam = { x: 4, y: 4.6, k: 60 }, aim = { x: 4, y: 4.6, k: 60 };
  let focus = null;
  const BG = { x0: -11.15, y0: -5.2, x1: 18.85, y1: 14.8 };
  function resize() { W = innerWidth; H = innerHeight; D = ratio(); cv.width = floorCv.width = Math.round(W * D); cv.height = floorCv.height = Math.round(H * D); sig = floorSig = ''; cv.style.width = W + 'px'; cv.style.height = H + 'px'; frameTo(focus, true); }
  function rectOf(poly, pad, up = 0) { const p = poly.map(q => V(...q)); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs) - pad, Math.min(...ys) - pad - up, Math.max(...xs) + pad, Math.max(...ys) + pad]; }
  function frameTo(id, snap) {
    focus = id;
    const r = !id || id === 'fence' || id === 'sea' ? rectOf(id === 'fence' ? [...POLY.fence, [4, 9.8]] : POLY.fence, id ? .8 : .7, id ? .5 : 1.2) : rectOf(POLY[id], { path: 1.6, pavilion: 1.5 }[id] || 1.35, id === 'pavilion' ? 1.6 : .9);
    const aw = Math.max(200, W - inset.l - inset.r), ah = Math.max(200, H - inset.t - inset.b);
    let k = Math.min(aw / (r[2] - r[0]), ah / (r[3] - r[1]));
    k = clamp(k, Math.max(W / (BG.x1 - BG.x0), H / (BG.y1 - BG.y0)), 150);
    aim.k = k;
    aim.x = clamp((r[0] + r[2]) / 2 - (inset.l - inset.r) / 2 / k, BG.x0 + W / 2 / k, BG.x1 - W / 2 / k);
    aim.y = clamp((r[1] + r[3]) / 2 - (inset.t - inset.b) / 2 / k, BG.y0 + H / 2 / k, BG.y1 - H / 2 / k);
    if (snap) Object.assign(cam, aim);
  }
  const toScreen = (x, y, z = 0) => { const v = V(x, y, z); return [(v[0] - cam.x) * cam.k + W / 2, (v[1] - cam.y) * cam.k + H / 2]; };
  const toGround = (px, py) => back((px - W / 2) / cam.k + cam.x, (py - H / 2) / cam.k + cam.y);

  // ---------- 几何：把区域切成一格格 ----------
  function clipPoly(p, inside, cross) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = inside(a), ib = inside(b); if (ia) o.push(a); if (ia !== ib) o.push(cross(a, b)); } return o; }
  function clipBox(p, x0, y0, x1, y1) {
    const cx = X => (a, b) => [X, a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0])], cy = Y => (a, b) => [a[0] + (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]), Y];
    p = clipPoly(p, q => q[0] >= x0, cx(x0)); if (p.length) p = clipPoly(p, q => q[0] <= x1, cx(x1)); if (p.length) p = clipPoly(p, q => q[1] >= y0, cy(y0)); if (p.length) p = clipPoly(p, q => q[1] <= y1, cy(y1)); return p;
  }
  const areaOf = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const inPoly = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  function cells(poly, d, order) {
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), out = [];
    for (let y = Math.min(...ys); y < Math.max(...ys) - 1e-6; y += d) for (let x = Math.min(...xs); x < Math.max(...xs) - 1e-6; x += d) { const p = clipBox(poly, x, y, x + d, y + d); if (p.length > 2 && areaOf(p) > 1e-4) out.push({ p, a: areaOf(p), x: x + d / 2, y: y + d / 2 }); }
    return out.sort(order);
  }
  const BRICKS = []; for (const j of [2, 1, 3, 0, 4]) for (let i = 0; i < 30; i++) { const x = i * .2, y = 4 + j * .2; BRICKS.push({ p: [[x, y], [x + .2, y], [x + .2, y + .2], [x, y + .2]], a: 1, x: x + .1, y: y + .1 }); }
  const TURF = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const q = (u, v) => [3 - .75 * v + u, v]; TURF.push({ p: [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], a: 1, x: 3 - .75 * (j + .5) + i + .5, y: j + .5 }); }
  const TILES = cells(POLY.pond, .5, (a, b) => a.y - b.y || a.x - b.x);
  const PLANKS = [...cells([[6, 4], [9, 4], [9, 8], [6, 8]], .5, (a, b) => a.x - b.x || a.y - b.y), ...cells([[9, 4], [11, 6], [9, 8]], .5, (a, b) => a.x - b.x || a.y - b.y)];
  const SEGS = []; // 38 米，每件半米，从门边开始绕一圈回到门边
  for (let y = 5.5; y < 8; y += .5) SEGS.push(['y', 0, y]);
  for (let x = 0; x < 12; x += .5) SEGS.push(['x', x, 8]);
  for (let y = 8; y > 0; y -= .5) SEGS.push(['y', 12, y - .5]);
  for (let x = 12; x > 0; x -= .5) SEGS.push(['x', x - .5, 0]);
  for (let y = 0; y < 3.5; y += .5) SEGS.push(['y', 0, y]);
  const GATESEG = [0, .5, 1, 1.5].map(d => ['y', 0, 3.5 + d]);
  function spread(poly, n, seed, gap, ok = () => true) { // 近似均匀撒点，正好 n 个
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    for (let d = gap; d > .05; d *= .97) {
      const r = rand(seed), o = []; let row = 0;
      for (let y = Math.min(...ys) + d * .55; y < Math.max(...ys); y += d * .86, row++) for (let x = Math.min(...xs) + (row % 2) * d / 2; x < Math.max(...xs); x += d) {
        const px = x + (r() - .5) * d * .34, py = y + (r() - .5) * d * .3; if (inPoly(poly, px, py) && ok(px, py)) o.push([px, py]);
      }
      if (o.length >= n) { while (o.length > n) o.splice(Math.floor(r() * o.length), 1); return o; }
    }
    return [];
  }
  const shrink = (poly, k) => { const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]); return poly.map(p => [lerp(p[0], c[0], k), lerp(p[1], c[1], k)]); };
  const PLANTS = spread(shrink(POLY.flowerbed, .11), 90, 5, .5).sort((a, b) => (a[0] - a[1] * .2) - (b[0] - b[1] * .2));
  const used = ['path', 'lawn', 'flowerbed', 'pond', 'pavilion'].map(k => POLY[k]);
  const near = (p, x, y, m) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(o => inPoly(p, x + o[0], y + o[1]));
  const SEA = spread(POLY.sea, 31 * 6, 11, .7, (x, y) => x > .25 && x < 11.8 && y > .2 && y < 7.85 && !used.some(p => near(p, x, y, .16)));
  const SEAPATH = spread(POLY.path, 36, 8, .6), SEAMORE = [...spread(POLY.lawn, 90, 9, .7), ...spread(POLY.pavilion, 60, 3, .7), ...spread(POLY.pond, 36, 4, .7)];
  const PILE = { // 多出来的材料堆在哪
    fence: [[3.6, 9.1], [4.7, 9.2], [5.8, 9.1], [6.9, 9.2], [4.1, 9.9], [5.2, 10], [6.3, 9.9], [7.9, 9.1], [7.4, 9.9], [8.9, 9.2]],
    path: [[4.6, 5.5], [5.1, 5.6], [4.8, 6], [5.4, 6.1], [4.5, 6.4], [5, 6.6], [5.5, 6.7], [4.7, 7], [5.2, 7.2], [5.6, 7.5]],
    lawn: [[1.0, .5], [.6, 1.5], [1.5, 1.0], [.3, 2.4], [.2, .3], [2.0, .25], [10.4, .5], [11.2, .9], [10.6, 1.4], [11.4, 1.9]],
    flowerbed: [[10.5, .4], [11.4, .7], [10.7, 1.2], [11.5, 1.6], [11.1, 2.3], [11.6, 3.0], [9.9, -.7], [11, -.6], [12.8, 1.2], [12.9, 2.2]],
    pond: [[4.7, 5.6], [5.3, 5.9], [4.8, 6.4], [5.4, 6.7], [4.9, 7.2], [5.5, 7.5]],
    pavilion: [[11.2, 4.5], [11.5, 7.2], [10.8, 7.7], [11.6, 5.2], [4.9, 6.2], [5, 7]],
    sea: []
  };
  const STEP = { fence: 6, path: 12, lawn: 1, flowerbed: 10, pond: 1, pavilion: 1 };
  const RUIN = [['fence_broken', .2, 8], ['fence_down', 2.2, 8.15], ['fence_broken', 5, 8], ['fence_down', 7.4, 8.1], ['fence_broken', 10, 8], ['fence_down', 12.1, 7], ['fence_broken', 12, 5], ['fence_down', 12.1, 2.4], ['fence_broken', 10.2, 0], ['fence_down', 7.6, -.1], ['fence_broken', 5, 0], ['fence_down', 1.6, -.1], ['fence_broken', -.1, 1.4], ['fence_down', -.3, 6.4]];
  const STAND = { fence: [1.9, 9.1], path: [4.9, 7.3], lawn: [.7, 1.7], flowerbed: [11.3, 4.7], pond: [5, 6.7], pavilion: [5.1, 6.6], sea: [5.1, 6.6], home: [-1.2, 6.1] };

  // ---------- 各处状态 ----------
  const st = Object.fromEntries(TASKS.map(t => [t.id, { n: null, ok: false, style: 0, t0: -1e9, dur: 0, fin: -1e9, deco: null }]));
  let renew = 0, renewAim = 0, sign = null, night = 0, highlight = null;
  const now = () => performance.now() / 1000;
  const total = { fence: 38, path: 150, lawn: 24, flowerbed: 90, pond: 9, pavilion: 16, sea: 31 };
  function build(id, n, ok) { // 按这个数施工
    const s = st[id]; Object.assign(s, { n, ok, t0: now(), dur: clamp(1.6 + Math.sqrt(Math.min(n, total[id] * 2)) * .14, 1.7, 3.8), fin: 1e9 });
    return new Promise(done => { s.done = () => { s.fin = now(); s.done = null; done(); }; });
  }
  const skip = () => { for (const k in st) if (st[k].done) st[k].dur = Math.min(st[k].dur, now() - st[k].t0 + .3); };
  const prog = s => s.dur ? clamp((now() - s.t0) / s.dur, 0, 1) : 1;
  const count = id => { const s = st[id]; return s.n == null ? 0 : Math.round(s.n * Math.min(1, prog(s) * 1.04)); };

  // ---------- 画：地面存成一张底图；立着的东西逐件和上一帧比对，只重画变了的地方 ----------
  const main = g, floorCv = document.createElement('canvas'), floorG = floorCv.getContext('2d', { alpha: false });
  const ORDER = ['sea', 'lawn', 'flowerbed', 'path', 'pond', 'pavilion', 'fence'];
  let wind = 1, air = 1, life = 0; // 风（草叶摆动）、空中的小动静、慢悠悠的时钟
  const live = id => { const s = st[id]; return id !== 'fence' && id !== 'flowerbed' && s.n != null && (!!s.done || prog(s) < 1 || (id === 'pond' && s.ok && now() - s.fin < 1.7)); };
  function draw(n, x, y, z = 0, o = {}) { // 直接画一张
    const { im, m } = spr(n); if (!im || !im.naturalWidth || !m) return;
    const v = V(x, y, z), k = cam.k / m[4], X = (v[0] - cam.x) * cam.k + W / 2, Y = (v[1] - cam.y) * cam.k + H / 2, was = g.globalAlpha;
    if (o.a != null) g.globalAlpha = clamp(o.a, 0, 1);
    if (o.r) { g.save(); g.translate(X, Y); g.rotate(o.r); g.drawImage(im, -m[2] * k, -m[3] * k, m[0] * k, m[1] * k); g.restore(); } else g.drawImage(im, X - m[2] * k, Y - m[3] * k, m[0] * k, m[1] * k);
    g.globalAlpha = was;
  }
  let list = [], old = new Map();
  function put(key, n, x, y, z = 0, o = {}, d = 0) { // 登记一件立着的东西
    const { im, m } = spr(n); if (!im || !im.naturalWidth || !m) return;
    const v = V(x, y, z), k = cam.k / m[4] * (o.s || 1), X = (v[0] - cam.x) * cam.k + W / 2, Y = (v[1] - cam.y) * cam.k + H / 2, r = o.r || 0, p = 2 + Math.abs(r) * Math.max(m[0], m[1]) * k, x0 = X - m[2] * k - p, y0 = Y - m[3] * k - p, x1 = X + (m[0] - m[2]) * k + p, y1 = Y + (m[1] - m[3]) * k + p;
    if (x1 > 0 && x0 < W && y1 > 0 && y0 < H) list.push({ key, L: 1, d: depth(x, y) + d, im, m, X, Y, k, r, a: o.a == null ? 1 : clamp(o.a, 0, 1), v: 0, x0, y0, x1, y1 });
  }
  const own = (key, L, d, x0, y0, x1, y1, v, f) => list.push({ key, L, d, f, X: 0, Y: 0, k: 0, r: 0, a: 1, v, x0, y0, x1, y1 }); // 自己会画的东西；v 不变就不用重画
  const same = (a, b) => a.v === b.v && a.im === b.im && a.X === b.X && a.Y === b.Y && a.k === b.k && a.r === b.r && a.a === b.a && a.x0 === b.x0 && a.y0 === b.y0 && a.x1 === b.x1 && a.y1 === b.y1;
  function paint(e) {
    if (e.f) return e.f(); const { m, k } = e; if (e.a < 1) g.globalAlpha = e.a;
    if (e.r) { const c = Math.cos(e.r) * D, s = Math.sin(e.r) * D; g.setTransform(c, s, -s, c, e.X * D, e.Y * D); g.drawImage(e.im, -m[2] * k, -m[3] * k, m[0] * k, m[1] * k); g.setTransform(D, 0, 0, D, 0, 0); } else g.drawImage(e.im, e.X - m[2] * k, e.Y - m[3] * k, m[0] * k, m[1] * k);
    if (e.a < 1) g.globalAlpha = 1;
  }
  function trace(p, z) { p.forEach((q, i) => { const s = toScreen(q[0], q[1], z); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.closePath(); }
  const tick = {}; // 落地声与尘土
  function patch(id, sprite, cells, full, z, origin = [0, 0]) { // 一格格铺出来
    const s = st[id], p = prog(s); let sum = 0; const use = [];
    for (const c of cells) { if (sum + c.a * .5 > s.n) break; sum += c.a; use.push(c); }
    if (p >= 1 && s.n >= full) return draw(sprite, ...origin);
    const N = use.length, fall = .32 / Math.max(.5, s.dur), land = [], drop = [];
    use.forEach((c, i) => { const q = (p - i / N * (1 - fall)) / fall; if (q >= 1) land.push(c); else if (q > 0) drop.push([c, q]); });
    if (land.length) { g.save(); g.beginPath(); land.forEach(c => trace(c.p, z)); g.clip(); draw(sprite, ...origin); g.restore(); }
    for (const [c, q] of drop) { const up = (1 - bounce(q)) * .9; g.save(); g.globalAlpha = Math.min(1, q * 3); g.beginPath(); trace(c.p, z + up); g.clip(); draw(sprite, ...origin, up); g.restore(); }
    if (g === main) thud(id, land.length, land[land.length - 1]);
  }
  function thud(id, n, c) { if (prog(st[id]) >= 1) return void (tick[id] = 0); if (n !== (tick[id] || 0)) { tick[id] = n; if (c && n % Math.ceil(n / 60 + 1) === 0) puff(c.x, c.y); Scene.onTick && Scene.onTick(id, n); } }
  function ups(id, N, at) { // 一件件落下的立体部件；at(i) 给出 [图, x, y, 倾斜, 前后]
    const s = st[id], p = prog(s), fall = .34 / Math.max(.5, s.dur); let landed = 0, last;
    for (let i = 0; i < N; i++) { const q = p >= 1 ? 1 : (p - i / N * (1 - fall)) / fall; if (q <= 0) continue; const [n, x, y, r = 0, d = 0] = at(i); if (q >= 1) { landed++; last = { x, y }; put(id + i, n, x, y, 0, { r }, d); } else put(id + i, n, x, y, (1 - bounce(q)) * 1.1, { a: q * 3, r }, d); }
    if (p < 1) thud(id, landed, last);
  }
  function extras(id, sprite, more = st[id].n - total[id]) {
    const s = st[id], p = prog(s); if (!(more > 0) || !PILE[id].length || p < .82) return; const n = Math.min(PILE[id].length, Math.max(1, Math.round(more / STEP[id])));
    for (let i = 0; i < n; i++) { const [x, y] = PILE[id][i], q = p >= 1 ? 1 : clamp((p - .82) / .18 * n - i * .8, 0, 1); if (q > 0) put(id + 'x' + i, sprite, x, y, (1 - bounce(q)) * 1.2, { a: q * 3 }); }
  }
  const ground = { // 平铺在地上的
    path(s) { if (s.n == null || s.n < 150 || prog(s) < 1) draw('mud', 0, 4); if (s.n != null) patch('path', 'path' + s.style, BRICKS, 150, .05, [0, 4]); },
    lawn(s) { if (s.n == null || s.n < 24 || prog(s) < 1) draw('lawn_dry', 0, 0); if (s.n != null) patch('lawn', 'lawn' + s.style, TURF, 24, .08); },
    flowerbed(s) { draw(s.n == null ? 'bed_weed' : 'bed_soil', 0, 0); },
    pond(s) {
      if (s.n == null) return draw('pond_dry', 0, 0);
      const w = s.ok ? clamp((now() - s.fin) / 1.6, 0, 1) : 0; if (w < 1) { draw('pond_dry', 0, 0); patch('pond', 'pond_tile', TILES, 9, -.33); } if (w > 0) draw('pond' + s.style, 0, 0, 0, { a: ease(w) });
      const over = Math.min(6, s.n - 9); if (over > 0 && prog(s) > .8) { const q = clamp((prog(s) - .8) / .2, 0, 1); SPILL.slice(0, Math.round(Math.min(3, over) * 4 * q)).forEach(([x, y]) => draw('patch_pond', x, y)); }
    },
    pavilion(s) { if (s.n == null) return draw('deck_ruin', 0, 0); draw('deck_mud', 0, 0); patch('pavilion', 'deck', PLANKS, 16, .15); },
    sea(s) { if (s.n != null && s.ok) draw('sea_ground', 0, 0, 0, { a: clamp(prog(s) * 1.3, 0, 1) * Math.min(1, s.n / 31) }); },
    fence() {}
  };
  const upright = { // 立在地上的
    path(s) { if (s.n != null) extras('path', 'pile_path'); },
    lawn(s) { if (s.n != null) extras('lawn', 'pile_lawn'); },
    flowerbed(s) { if (s.n == null) return; const t = now() * 1.6, w = .035 * wind; ups('flowerbed', Math.floor(Math.min(90, s.n)), i => [`plant${s.style}${i % 3}`, PLANTS[i][0], PLANTS[i][1], w && Math.sin(t + i) * w]); extras('flowerbed', 'pile_bed'); },
    pond(s) { if (s.n == null) return; const over = Math.min(6, s.n - 9); if (over > 3) extras('pond', 'pile_pond', over - 3); if (s.ok && now() - s.fin >= 1.6) swim(); },
    pavilion(s) { if (s.n == null) return; extras('pavilion', 'pile_deck'); const lean = !s.ok && s.n >= 9 && s.n < 16, t = clamp(now() - s.fin, 0, 1); if ((s.ok || lean) && t > 0) put('pav', 'pav' + s.style, 7.7, 6, (1 - bounce(t)) * 2.4, { a: t * 3, r: lean ? .13 + Math.sin(life * 5) * .012 : 0 }, .5); },
    sea(s) {
      if (s.n == null) return; const ext = Math.max(0, s.n - 31), a = Math.round(Math.min(31, s.n) * 6), b = Math.round(Math.min(6, ext) * 6), c = ext > 6 ? Math.min(SEAMORE.length, Math.round((ext - 6) * 3)) : 0, t = now() * 1.4, w = .03 * wind;
      ups('sea', a + b + c, i => { const p = i < a ? SEA[i] : i < a + b ? SEAPATH[i - a] : SEAMORE[i - a - b]; return ['sea' + i % 6, p[0], p[1], w && Math.sin(t + i) * w]; });
    },
    fence(s) {
      if (s.n == null) { RUIN.forEach(([n, x, y], i) => put('ruin' + i, n, x, y)); put('gate', 'gate_broken', 0, 3.6, 0, {}, .9 * C); return; }
      const shut = s.n === 40, own = Math.round(Math.min(38, s.n) * 2), at = i => { const [d, x, y] = i < own ? SEGS[i] : GATESEG[i - own]; return [`fence${s.style}${d}`, x, y, 0, d === 'x' ? .1 : .23]; };
      ups('fence', own + (shut ? GATESEG.length : 0), at); extras('fence', 'pile_fence');
      const p = prog(s) * Math.min(1, s.n / 38); [[0, 5.5, 0], [0, 8, 2.5], [12, 8, 14.5], [12, 0, 22.5], [0, 0, 34.5], [0, 3.5, 38]].forEach(([x, y, m], i) => { if (s.n >= m && p * 38 >= m - .01) put('post' + i, 'post', x, y, 0, {}, .02); });
      if (!shut) put('gate', s.ok ? 'gate' : 'gate_broken', 0, s.ok ? 3.5 : 3.6, s.ok && now() - s.fin < .6 ? (1 - bounce(clamp((now() - s.fin) / .6, 0, 1))) * 1.5 : 0, {}, (s.ok ? 1.9 : 1.8) * C);
    }
  };
  const SPILL = [[0, 5], [.5, 5], [0, 5.5], [0, 6], [.3, 5.5], [0, 6.5], [3.5, 5], [3.1, 5], [3.5, 5.5], [3.7, 6], [3.6, 6.5], [3.8, 7]];
  function swim() {
    [[2.1, 7.0, 1.0, .5, .55, 0], [1.9, 6.4, .7, .45, -.42, 2]].forEach(([cx, cy, rx, ry, sp, ph], i) => {
      const a = life * sp + ph, n = -Math.sin(a) * sp > 0 ? 'koi0' : 'koi1', x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a), q = toScreen(x, y, -.12), r = cam.k * .55; own('koi' + i, 0, 1 + i, q[0] - r, q[1] - r, q[0] + r, q[1] + r, life, () => draw(n, x, y, -.12, { r: Math.sin(life * 6 + i) * .06 }));
    });
  }

  // ---------- 艾文 ----------
  const al = { x: -1.2, y: 6.1, way: [], face: 1, mood: 'idle', hop: 0 };
  function route(b) { // 进出走大门，绕开水池
    const inside = p => p[0] > 0 && p[0] < 12 && p[1] > 0 && p[1] < 8, a = [al.x, al.y], wet = (p, q) => { for (let i = 1; i < 20; i++) if (inPoly(POLY.pond, lerp(p[0], q[0], i / 20), lerp(p[1], q[1], i / 20))) return true; return false; };
    const stops = [a, ...(inside(a) !== inside(b) ? [[-.1, 4.5]] : []), b], way = []; for (let i = 1; i < stops.length; i++) { if (wet(stops[i - 1], stops[i])) way.push([4.7, 4.6]); way.push(stops[i]); } return way;
  }
  const stand = id => id === 'fence' && sign ? [6.2, 9.1] : STAND[id] || STAND.home; // 招牌立起来以后别挡着它
  function go(id) { const p = stand(id); al.mood = 'idle'; al.way = route(p); return new Promise(ok => { al.done = ok; }); }
  function place(id) { const p = stand(id); al.x = p[0]; al.y = p[1]; al.way = []; }
  function mood(m) { al.mood = m; al.hop = now(); }
  function stepAlvin(dt) {
    if (!al.way.length) return; const [tx, ty] = al.way[0], dx = tx - al.x, dy = ty - al.y, d = Math.hypot(dx, dy), v = Math.max(4.6, d * 1.2) * dt;
    al.face = dx * C - dy * S >= 0 ? 1 : -1; if (d <= v) { al.x = tx; al.y = ty; al.way.shift(); if (!al.way.length && al.done) { const f = al.done; al.done = null; f(); } } else { al.x += dx / d * v; al.y += dy / d * v; }
  }
  function putAlvin() {
    const walk = al.way.length, t = now(), busy = TASKS.some(q => st[q.id].done), s = 1.02, v = toScreen(al.x, al.y), k = cam.k, { x, y } = al;
    own('als', 1, depth(x, y) + .05, v[0] - k * .34, v[1] - k * .21, v[0] + k * .54, v[1] + k * .17, 0, () => { g.fillStyle = 'rgba(60,45,20,.26)'; g.beginPath(); g.ellipse(v[0] + k * .1, v[1] - k * .02, k * .42, k * .17, 0, 0, 7); g.fill(); });
    if (walk || busy) { const f = Math.floor(t * (busy && !walk ? 16 : 13)) % 12 + 1; put('al', 'w' + (f + (al.face > 0 ? 0 : 12)), x, y, busy && !walk ? Math.abs(Math.sin(t * 9)) * .12 : 0, { s }, .05); }
    else if (al.mood === 'happy') put('al', 'happy', x, y, Math.max(0, Math.sin((t - al.hop) * 7)) * .28 * Math.max(0, 1 - (t - al.hop) / 2.4), { s: s * .98 }, .05);
    else if (al.mood === 'puzzle') put('al', 'puzzle', x, y, 0, { s: s * .98, r: Math.sin(life * 2) * .03 }, .05);
    else put('al', 'w25', x, y, Math.sin(life * 2.2) * .012, { s }, .05);
  }

  // ---------- 粒子 ----------
  let parts = [];
  function puff(x, y) { for (let i = 0; i < 3; i++) parts.push({ x, y, z: .05, vx: (Math.random() - .5) * 1.2, vy: (Math.random() - .5) * 1.2, vz: .5 + Math.random() * .5, r: .07 + Math.random() * .09, c: '235,214,170', life: .5, t: 0, soft: 1 }); }
  const PARTY = ['#ffb515', '#ff866b', '#64ffcc', '#ffffff', '#f4476b', '#54c4ea'];
  function party(x, y, n = 70) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 3.4; parts.push({ x, y, z: .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 3 + Math.random() * 4, r: .05 + Math.random() * .06, c: PARTY[i % 6], life: 1.5 + Math.random(), t: 0, spin: Math.random() * 9 }); } }
  function putParts(dt) {
    parts = parts.filter(p => (p.t += dt) < p.life); if (!parts.length) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (!p.soft) { p.vz -= 9 * dt; if (p.z < 0) { p.z = 0; p.vx = p.vy = p.vz = 0; } } const q = p.q = toScreen(p.x, p.y, p.z), r = p.r * cam.k * 2.2; x0 = Math.min(x0, q[0] - r); y0 = Math.min(y0, q[1] - r); x1 = Math.max(x1, q[0] + r); y1 = Math.max(y1, q[1] + r); }
    own('parts', 4, 0, x0, y0, x1, y1, now(), drawParts);
  }
  function drawParts() {
    for (const p of parts) {
      const q = p.q, a = 1 - p.t / p.life; if (!q) continue;
      if (p.soft) { g.fillStyle = `rgba(${p.c},${a * .6})`; g.beginPath(); g.arc(q[0], q[1], p.r * cam.k * (1 + p.t * 2), 0, 7); g.fill(); }
      else { const w = p.spin + p.t * 6, c = Math.cos(w) * D, s = Math.sin(w) * D, r = p.r * cam.k, f = Math.abs(Math.cos(p.t * 9 + p.spin)); g.setTransform(c, s, -s, c, q[0] * D, q[1] * D); g.globalAlpha = Math.min(1, a * 3); g.fillStyle = p.c; g.fillRect(-r, -r * .55 * f, r * 2, r * 1.1 * f + 1); }
    }
    g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1;
  }
  function putButterfly(i, t) {
    const a = t * .35 + i * 2.1, q = toScreen(6 + 5.2 * Math.sin(a * 1.1 + i), 4 + 3.4 * Math.cos(a * .9 + i * 1.7), 1 + .35 * Math.sin(t * 2.3 + i)), f = Math.abs(Math.sin(t * 11 + i)), k = cam.k * .15, r = k * 1.5 + 2;
    own('fly' + i, 3, i, q[0] - r, q[1] - r, q[0] + r, q[1] + r, t, () => { g.save(); g.globalAlpha = air; g.translate(q[0], q[1]); g.rotate(Math.sin(a) * .5); g.fillStyle = ['#ffb515', '#ff9bd2', '#ffffff', '#8ed0ff'][i % 4]; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * k * .55 * f, -k * .25, k * .6 * f + .5, k * .55, s * .5, 0, 7); g.ellipse(s * k * .42 * f, k * .35, k * .42 * f + .5, k * .38, -s * .4, 0, 7); g.fill(); } g.fillStyle = '#5a3a22'; g.fillRect(-1, -k * .5, 2, k); g.restore(); });
  }
  const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const h = halo.getContext('2d'), c = h.createRadialGradient(64, 64, 0, 64, 64, 64); c.addColorStop(0, 'rgba(255,206,110,1)'); c.addColorStop(1, 'rgba(255,190,90,0)'); h.fillStyle = c; h.fillRect(0, 0, 128, 128); }
  const LAMPS = [[0, 0], [4, 0], [8, 0], [12, 0], [12, 4], [12, 8], [8, 8], [4, 8], [0, 8], [7.7, 6]];
  function putGlow() { LAMPS.forEach(([x, y], i) => { const q = toScreen(x, y, i === 9 ? 1.2 : .8), r = cam.k * (i === 9 ? 2.4 : 1.1), a = night * (.34 + (wind && .08 * wind * Math.sin(now() * 2 + i))); own('lamp' + i, 2, i, q[0] - r, q[1] - r, q[0] + r, q[1] + r, a, () => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(halo, q[0] - r, q[1] - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }); }); }
  function putHighlight() {
    const id = highlight, p = POLY[id].map(q => toScreen(...q)), xs = p.map(q => q[0]), ys = p.map(q => q[1]), m = Math.max(3, cam.k * .07);
    own('mark', 0, 9, Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m, life, () => { g.save(); g.lineJoin = 'round'; g.strokeStyle = `rgba(255,255,255,${.55 + .35 * Math.sin(life * 4)})`; g.lineWidth = m; g.setLineDash([cam.k * .22, cam.k * .16]); g.lineDashOffset = -life * 22; g.beginPath(); trace(POLY[id], 0); g.stroke(); g.restore(); });
  }

  // ---------- 主循环：有动作时每帧走，闲下来放慢，没人碰就停 ----------
  let last = 0, running = false, raf = 0, timer = 0, poke = 0, touch = 0, sig = '', floorSig = '', camSig = '', level = 0;
  const backdrop = () => { const bg = (n, a) => { const { im } = spr(n); if (!im || !im.naturalWidth) return; g.globalAlpha = a; g.drawImage(im, (BG.x0 - cam.x) * cam.k + W / 2, (BG.y0 - cam.y) * cam.k + H / 2, 30 * cam.k, 20 * cam.k); g.globalAlpha = 1; }, r = Math.round(renew * 100) / 100; if (r < 1) bg('bg_ruin', 1); if (r > 0) bg('bg_new', r); };
  function changed() { // 和上一帧比，哪些地方要重画
    const R = [], add = b => {
      let x0 = Math.max(0, Math.floor(b.x0 * D) - 1), y0 = Math.max(0, Math.floor(b.y0 * D) - 1), x1 = Math.min(cv.width, Math.ceil(b.x1 * D) + 1), y1 = Math.min(cv.height, Math.ceil(b.y1 * D) + 1); if (x1 <= x0 || y1 <= y0) return;
      for (let i = 0; i < R.length; i++) { const r = R[i]; if (r[0] < x1 && r[2] > x0 && r[1] < y1 && r[3] > y0) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); R.splice(i, 1); i = -1; } }
      R.push([x0, y0, x1, y1]);
    };
    for (const e of list) { const p = old.get(e.key); if (!p) add(e); else { p.hit = true; if (!same(p, e)) { add(p); add(e); } } }
    old.forEach(p => { if (!p.hit) add(p); });
    for (const id of ORDER) if (live(id)) { const p = POLY[id].map(q => toScreen(...q)), xs = p.map(q => q[0]), ys = p.map(q => q[1]), k = cam.k; add({ x0: Math.min(...xs) - k * .7, y0: Math.min(...ys) - k * 1.1, x1: Math.max(...xs) + k * .7, y1: Math.max(...ys) + k * .7 }); }
    return R.reduce((a, r) => a + (r[2] - r[0]) * (r[3] - r[1]), 0) > cv.width * cv.height * .75 ? null : R;
  }
  function render(R, cached) { // R 为空表示整屏
    const lit = ORDER.some(live), top = lit ? live('sea') ? ORDER : ORDER.filter(live) : [];
    if (cached && floorSig !== sig) { floorSig = sig; g = floorG; g.setTransform(D, 0, 0, D, 0, 0); g.imageSmoothingQuality = 'medium'; backdrop(); ORDER.forEach(id => top.includes(id) || ground[id](st[id])); if (!lit) ruler(); g = main; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'medium';
    if (R) { g.beginPath(); R.forEach(r => g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1])); g.clip(); }
    if (!cached) { g.setTransform(D, 0, 0, D, 0, 0); backdrop(); ORDER.forEach(id => ground[id](st[id])); ruler(); }
    else { R ? R.forEach(r => g.drawImage(floorCv, r[0], r[1], r[2] - r[0], r[3] - r[1], r[0], r[1], r[2] - r[0], r[3] - r[1])) : g.drawImage(floorCv, 0, 0); g.setTransform(D, 0, 0, D, 0, 0); top.forEach(id => ground[id](st[id])); if (lit) ruler(); }
    list.sort((a, b) => a.L - b.L || a.d - b.d);
    for (const e of list) if (!R || R.some(r => e.x0 * D < r[2] && e.x1 * D > r[0] && e.y0 * D < r[3] && e.y1 * D > r[1])) paint(e);
    g.restore();
  }
  let grid = false;
  function ruler() { // 方格尺：一格一米，和平面图同一个原点
    if (!grid) return; const k = cam.k; g.save();
    g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); for (let x = 0; x < 12; x++) for (let y = x % 2; y < 8; y += 2) trace([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], 0); g.fill();
    g.beginPath(); for (let x = 0; x <= 12; x++) { g.moveTo(...toScreen(x, 0)); g.lineTo(...toScreen(x, 8)); } for (let y = 0; y <= 8; y++) { g.moveTo(...toScreen(0, y)); g.lineTo(...toScreen(12, y)); }
    g.lineCap = 'round'; g.lineWidth = Math.max(3, k * .05); g.strokeStyle = 'rgba(18,63,71,.3)'; g.stroke(); g.lineWidth = Math.max(1.4, k * .022); g.strokeStyle = 'rgba(255,255,255,.88)'; g.stroke();
    g.restore();
  }
  function putMetre() { // 一格有多长：小标牌，画在最上面，不被倒木挡住
    const all = !focus || focus === 'fence' || focus === 'sea', low = all ? 8 : Math.max(...POLY[focus].map(p => p[1])), left = all ? 0 : Math.min(...POLY[focus].filter(p => p[1] === low).map(p => p[0])), k = cam.k, m = toScreen(left + .5, low + .4);
    own('metre', 2, 99, m[0] - k, m[1] - k * .6, m[0] + k, m[1] + k * .8 + 14, 0, () => { g.save(); g.lineCap = 'round';
      const a = toScreen(left, low + .22), b = toScreen(left + 1, low + .22), c = toScreen(left + .5, low + .5), f = Math.max(14, k * .2); g.lineWidth = Math.max(3, k * .045); g.strokeStyle = '#ffb515'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); for (const x of [left, left + 1]) { g.moveTo(...toScreen(x, low + .1)); g.lineTo(...toScreen(x, low + .34)); } g.stroke();
      g.font = `900 ${f}px "Alvin Round","PingFang SC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText('1 米').width + f * .9; g.fillStyle = '#fffdf5'; g.beginPath(); g.roundRect ? g.roundRect(c[0] - w / 2, c[1] - f * .2, w, f * 1.5, f * .75) : g.rect(c[0] - w / 2, c[1] - f * .2, w, f * 1.5); g.fill(); g.fillStyle = '#123f47'; g.fillText('1 米', c[0], c[1] + f * .58); g.restore(); });
  }
  function step(ts) { // 返回 2 有动作 / 1 小动静 / 0 停下
    const dt = Math.min(.05, (ts - last) / 1000 || .016), T = now(); last = ts;
    let move = Math.hypot(aim.x - cam.x, aim.y - cam.y) * cam.k + Math.abs(aim.k - cam.k) * 8 > .5;
    if (move) { const e = 1 - Math.exp(-dt * 5.5); cam.x = lerp(cam.x, aim.x, e); cam.y = lerp(cam.y, aim.y, e); cam.k = lerp(cam.k, aim.k, e); } else Object.assign(cam, aim);
    renew = Math.abs(renewAim - renew) < .004 ? renewAim : lerp(renew, renewAim, 1 - Math.exp(-dt * 1.6));
    wind = clamp(wind + (level < 1 && T - poke < 3.5 ? dt : -dt) / 1.2, 0, 1); air = clamp(air + (T - touch < 12 ? dt : -dt) / 1.5, 0, 1); life += dt * air;
    stepAlvin(dt); for (const k in st) if (st[k].done && now() - st[k].t0 >= st[k].dur) st[k].done();
    list = []; for (const id of ORDER) upright[id](st[id]);
    if (highlight) putHighlight(); if (grid) putMetre();
    for (const t of TASKS) { const d = st[t.id].deco, q = d ? clamp((now() - (st[t.id].decoT || -9)) / .8, 0, 1) : 0; if (d) put('deco' + t.no, 'deco' + t.no, d[0], d[1], (1 - bounce(q)) * 2.2, { a: q < 1 ? q * 4 : null }); }
    if (sign) { const { x, y, name, style } = sign, q = toScreen(x, y, .89), r = cam.k; put('sign', 'sign' + style, x, y, 0, { s: .95 }); own('name', 1, depth(x, y) + 1e-4, q[0] - r * 1.1, q[1] - r * .4, q[0] + r * 1.1, q[1] + r * .4, name, () => { g.fillStyle = '#4a2a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.min(cam.k * .42, cam.k * 1.95 / ([...name].length || 1))}px "Alvin Round","PingFang SC",sans-serif`; g.fillText(name, q[0], q[1]); }); }
    putAlvin(); if (night > .01) putGlow(); if (renew > .25 && air > 0) for (let i = 0; i < Math.round(renew * 7); i++) putButterfly(i, now()); putParts(dt);
    const was = sig, cs = [W, H, cam.x, cam.y, cam.k].join(); sig = [theme, D, cs, Math.round(renew * 100), night, grid && focus, grid, ...ORDER.map(id => { const s = st[id]; return `${s.n},${s.ok},${s.style},${live(id)}`; })].join();
    const R = sig !== was || wind > 0 ? null : changed(); if (!R || R.length) render(R, !move); old = new Map(list.map(e => [e.key, e]));
    Scene.onFrame && Scene.onFrame(cs !== camSig); camSig = cs;
    const act = move || renew !== renewAim || parts.length || al.way.length || (al.mood === 'happy' && now() - al.hop < 2.5) || TASKS.some(t => { const s = st[t.id]; return s.done || prog(s) < 1 || (s.n != null && now() - s.fin < 2) || (s.deco && now() - (s.decoT || -9) < 1); });
    return act ? 2 : wind > 0 || air > 0 ? 1 : 0;
  }
  function loop(ts) { raf = 0; if (!running) return; const gap = ts - last, m = step(ts); pace(m === 2 ? gap : 0); if (raf) return; clearTimeout(timer); timer = 0; if (m === 2) raf = requestAnimationFrame(loop); else timer = setTimeout(() => { timer = 0; m ? kick() : loop(performance.now()); }, m ? 42 : 600); }
  function kick() { if (!running || raf) return; clearTimeout(timer); timer = 0; raf = requestAnimationFrame(loop); }
  function wake() { poke = touch = now(); kick(); }
  addEventListener('pointerdown', wake, true); for (const e of ['pointermove', 'keydown']) addEventListener(e, () => { const calm = air < 1; touch = now(); if (calm) kick(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => document.hidden || wake());

  // ---------- 跟不上就自动降画质 ----------
  const CAP = [7.4e6, 7.4e6, 2.6e6, 1.2e6]; let gaps = [], base = 0, fixedLevel = false;
  const ratio = () => Math.min(2, devicePixelRatio || 1, Math.sqrt(CAP[level] / (innerWidth * innerHeight)));
  function pace(gap) { // 攒够半秒多的帧，取中间那个
    if (!gap || gap > 600 || fixedLevel) { if (!gap) gaps = []; return; } gaps.push(gap); if (gaps.length < 30 && (gaps.length < 8 || gaps.reduce((a, b) => a + b, 0) < 600)) return;
    const mid = gaps.sort((a, b) => a - b)[gaps.length >> 1]; gaps = []; if (mid <= 21) return; if (!level) base = mid;
    if (level === 3) { fixedLevel = true; if (mid > base * .85) setLevel(1); } else setLevel(mid > 40 && level < 2 ? 2 : level + 1);
  }
  function setLevel(n) { level = n; document.body.classList.toggle('lite', n > 0); if (ratio() !== D) resize(); }

  addEventListener('resize', resize);
  return {
    TASKS, load, warm, setTheme: t => load(t).then(() => { theme = t; }), get theme() { return theme; }, start() { resize(); if (!running) { running = true; wake(); } }, stop() { running = false; cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; }, wake, ratio, get quiet() { return now() - touch > 12; }, get level() { return level; },
    set(id, o) { Object.assign(st[id], o); wake(); }, st, build(...a) { wake(); return build(...a); }, skip() { skip(); wake(); }, count, prog, frameTo(...a) { frameTo(...a); wake(); }, setInset(o) { inset = { ...inset, ...o }; frameTo(focus); wake(); }, toScreen, toGround, go(id) { const p = go(id); wake(); return p; }, place(id) { place(id); wake(); }, mood(m) { mood(m); wake(); }, al, party(...a) { party(...a); wake(); }, src, spr, V, POLY, inPoly, resize,
    setRenew(v, snap) { renewAim = v; if (snap) renew = v; wake(); }, setNight(v) { night = v; wake(); }, setSign(s) { sign = s; wake(); }, setHighlight(id) { highlight = id; wake(); }, setRuler(v) { grid = v; wake(); }, cam
  };
})();
