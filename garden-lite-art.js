// 四处的施工图：数字是多少就画多少，多出来和没盖住的地方用红色标出来。画布 160 × 96。
window.LiteArt = (() => {
  const r = v => +(+v).toFixed(2), pt = p => p.map(q => q.map(r).join(',')).join(' '), T = 1.7;
  const poly = (p, c, x = '') => `<polygon class="${c}" points="${pt(p)}" ${x}/>`, line = (a, b, c) => `<path class="${c}" d="M${a.map(r)}L${b.map(r)}"/>`;
  const txt = (x, y, s, c = '') => `<text class="${c}" x="${r(x)}" y="${r(y)}">${s}</text>`, at = (i, N, from = 0, t = T) => `style="animation-delay:${r(from + i / Math.max(1, N) * t)}s"`;
  const use = (id, x, y, d) => `<g transform="translate(${r(x)} ${r(y)})"><use href="#lt-${id}" class="pp" ${d}/></g>`;
  const sq = (x, y, dx = 1, dy = -1, s = 2.4) => `<path class="ht sq" d="M${r(x + dx * s)} ${r(y)}v${dy * s}h${-dx * s}"/>`; // 直角记号
  const num = v => String(r(v)), late = 'late', DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<g id="lt-wheat"><path d="M0 3V-1M-1.6 3-.8-.4M1.6 3 .8-.4" stroke="#b9861c" stroke-width=".5" fill="none"/><ellipse cx="0" cy="-2" rx="1" ry="2" fill="#ffc93c"/><ellipse cx="-1.7" cy="-1" rx=".8" ry="1.6" fill="#f5b21f" transform="rotate(-16 -1.7 -1)"/><ellipse cx="1.7" cy="-1" rx=".8" ry="1.6" fill="#f5b21f" transform="rotate(16 1.7 -1)"/></g>
<g id="lt-bag"><path d="M-4 4.6Q-5.2-1-2-3.4L-2.6-5.2H2.6L2-3.4Q5.2-1 4 4.6Z" fill="#e2b873" stroke="#8a5a24" stroke-width=".5"/><path d="M-2.2-3.3H2.2" stroke="#e8553c" stroke-width=".9"/><text y="2.4" text-anchor="middle" style="font-weight:900;font-size:2.6px;fill:#4b2a00">1 公顷</text></g>
<g id="lt-tree"><path d="M0 2.6V.4" stroke="#7a4a21" stroke-width=".9"/><circle cy="-1" r="2.3" fill="#4fa52e"/><circle cx="-.8" cy="-1.6" r=".5" fill="#ff5a3c"/><circle cx=".9" cy="-.5" r=".5" fill="#ff5a3c"/></g>
<g id="lt-sap"><path d="M-1.2 1H1.2L.8 3H-.8Z" fill="#c4572c"/><path d="M0 1V-1.4" stroke="#7a4a21" stroke-width=".5"/><path d="M0-1Q-2.2-1.4-2-3.2Q0-3 0-1Q0-3.2 2-3.4Q2.2-1.6 0-1Z" fill="#8fd14f"/></g>
<g id="lt-scope"><circle r="20" fill="#8fa3b8" stroke="#eaf2ff" stroke-width="1"/><circle r="14.5" fill="#6d8299"/><path d="M-9 8 0-1 9 8" stroke="#3c4c60" stroke-width="2.4" fill="none" stroke-linecap="round"/><g transform="rotate(-32)"><rect x="-13" y="-6.5" width="22" height="9" rx="2" fill="#168581"/><rect x="8" y="-7.8" width="6.5" height="11.6" rx="1.6" fill="#ffb515"/><rect x="-17" y="-4.6" width="5" height="5.4" rx="1.2" fill="#0d5b5b"/></g></g>
<pattern id="lt-cloth" width="14.5" height="14.5" patternUnits="userSpaceOnUse"><rect width="14.5" height="14.5" fill="#fff3dc"/><rect width="7.25" height="14.5" fill="#ff8f5a"/></pattern>
<pattern id="lt-over" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="#ffb3a1"/><rect width="1.5" height="3" fill="#e8553c"/></pattern>
<clipPath id="lt-floor"><rect x="18" y="9" width="124" height="72"/></clipPath></defs></svg>`;

  function wheat(v, o) { // 一格种子正好种 1 公顷
    const F = .42, m = (x, y) => [17 + x * F, 9 + y * F], n = v == null ? 0 : Math.min(100, Math.round(v * 50)), ex = v == null ? 0 : Math.max(0, v - 2), bags = Math.min(18, Math.ceil(ex)); let g = poly([m(50, 0), m(300, 0), m(250, 80), m(0, 80)], 'soil');
    for (let i = 0; i < n; i++) { const c = Math.floor(i / 5), k = i % 5, y = (k + .5) * 16, p = m((c + .5) * 12.5 + 50 * (1 - y / 80), y); g += use('wheat', p[0], p[1], at(i, n)); }
    g += line(m(80, 0), m(80, 80), 'ht') + sq(...m(80, 80)) + txt(m(80, 0)[0] + 8, 28, '80 米') + txt(m(125, 0)[0], 50, '250 米');
    if (v != null && v < 2) g += txt(m(125 * (v / 2 + 1) + 25, 0)[0], 28, '还空着', 'bad ' + late);
    for (let i = 0; i < bags; i++) g += use('bag', 13 + i % 9 * 10.6, 61 + Math.floor(i / 9) * 12, at(i, bags, T, .7)); if (ex) g += txt(bags > 4 ? 55 : 13 + (bags - 1) * 5.3 + 16, 72 + Math.floor((bags - 1) / 9) * 12 + 3, `多出 ${num(ex)} 公顷的种子`, 'bad ' + late);
    if (v == null) g += `<g transform="translate(52 74) scale(1.7)"><use href="#lt-bag"/></g>` + txt(92, 76, '一袋种子，种 1 公顷');
    if (o.hint) g += `<g class="tip"><rect class="ghost" x="113" y="51" width="42" height="42"/>${txt(134, 74, '1 公顷')}${txt(134, 90.6, '100 米', 'sm')}${txt(120, 63, '100 米', 'sm')}</g>`; return g;
  }
  const ROWS = [8, 8, 9, 10, 10, 11, 12, 12], TREES = ROWS.flatMap((c, k) => { const y = (k + .5) * 2.5, w = 30 + 20 * y / 20, a = 25 - w / 2; return Array.from({ length: c }, (_, i) => [a + (i + .5) * w / c, y]); });
  function orchard(v, o) {
    const F = 1.6, m = (x, y) => [8 + x * F, 10 + y * F], n = v == null ? 0 : Math.min(80, Math.floor(v)), ex = v == null ? 0 : Math.max(0, v - 80), k = Math.min(80, Math.ceil(ex)); let g = poly([m(10, 0), m(40, 0), m(50, 20), m(0, 20)], 'soil');
    for (let i = 0; i < n; i++) { const p = m(...TREES[i]); g += use('tree', p[0], p[1], at(i, n)); }
    g += txt(m(25, 0)[0], 7.4, '30 米') + txt(m(25, 0)[0], 49, '50 米') + line(m(10, 0), m(10, 20), 'ht') + sq(...m(10, 20)) + txt(m(10, 0)[0] - 7, 23, '20 米');
    if (v != null && v < 80) g += txt(m(25, 0)[0], m(0, 10 + v / 8)[1] + 1.8, '还空着', 'bad ' + late);
    for (let i = 0; i < k; i++) g += use('sap', 15 + i % 20 * 6.8, 58 + Math.floor(i / 20) * 7.6, at(i, k, T, .8)); if (ex) g += txt(80, 63.5 + Math.ceil(k / 20) * 7.6, `多出 ${num(ex)} 棵，没地方种`, 'bad ' + late);
    if (v == null) g += `<g transform="translate(52 74) scale(2.2)"><use href="#lt-sap"/></g>` + txt(94, 76, '一棵果树，占 10 平方米');
    if (o.hint) g += `<g class="tip">${poly([m(80, 20), m(50, 20), m(40, 0), m(90, 0)], 'ghost')}${txt(m(65, 0)[0], 28, '一样的梯形')}</g>`; return g;
  }
  function deck(v, o) {
    const F = 10.5, H = v == null ? 0 : Math.min(v, 6.5), m = (x, y) => [11 + x * F, 74 - y * F], n = Math.max(1, Math.round(H * 2)); let g = poly([m(.5, 4), m(4.5, 4), m(5, 0), m(0, 0)], 'soil night');
    if (H) for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n - .012, y = a * H; g += poly([m(.5 * b, b * H), m(5 - .5 * b, b * H), m(5 - .5 * a, y), m(.5 * a, y)], 'pp ' + (y > 3.99 ? 'overs' : i % 2 ? 'wood' : 'wood b'), at(i, n)); }
    g += poly([m(.5, 4), m(4.5, 4), m(5, 0), m(0, 0)], 'site') + txt(m(2.5, 0)[0], 81, '下底 5 米') + txt(m(2.5, 0)[0], Math.min(74 - 4 * F, 74 - H * F) - 2.4, '上底 4 米');
    const x = m(5, 0)[0] + 4; g += `<path class="ht sq" d="M${x} ${74 - (H || 4) * F}V74M${x - 1.6} ${74 - (H || 4) * F}h3.2M${x - 1.6} 74h3.2"/>`; if (!o.hint || v != null) g += txt(x + 8.5, 74 - (H || 4) * F / 2 + 2, v == null ? '? 米' : `${num(v)} 米`, v == null ? 'hot' : v === 4 ? '' : 'bad');
    if (v == null) return g + txt(m(2.5, 0)[0], 55, '18 平方米') + `<g transform="translate(132 50)"><use href="#lt-scope"/></g>` + (o.hint ? twin() : '');
    const c = m(2.5, Math.min(H, 4) / 2); g += `<g transform="translate(${c.map(r)})"><g class="drop"><use href="#lt-scope" class="${v < 4 ? 'tip2' : v === 4 ? 'spin' : ''}"/>${v < 4 ? '<circle r="20" class="badring"/>' : ''}</g></g>`;
    if (v !== 4) g += txt(118, 20, `现在 ${num(4.5 * v)} 平方米`, 'bad ' + late) + txt(118, 28, '要 18 平方米', late); if (o.hint) g += twin(); return g;
    function twin() { const q = (x, y) => m(9.5 - x, 4 - y); return `<g class="tip">${poly([q(.5, 4), q(4.5, 4), q(5, 0), q(0, 0)], 'ghost')}${txt(m(7, 0)[0], 55, '18 平方米')}</g>`; }
  }
  function rocket(v, o) {
    const F = 8, m = (x, y) => [52 + x * F, 84 - y * F], n = v == null ? 0 : Math.min(24, v), f = v == null ? 0 : Math.min(1, Math.max(0, (v - 24) / 6)), e = v == null ? 0 : Math.max(0, v - 30), c = Math.min(1, e / 6); let g = '';
    g += `<path d="M${m(0, 2.4)}L${m(-1.5, -.1)}H${m(0, 0)[0]}ZM${m(4, 2.4)}L${m(5.5, -.1)}H${m(4, 0)[0]}Z" fill="#e8553c"/><path d="M${m(1, 0)}H${m(3, 0)[0]}l2 4h-20.6z" fill="#52627a"/>` + poly([m(0, 0), m(4, 0), m(4, 6), m(2, 9), m(0, 6)], 'soil rust');
    for (let i = 0; i < Math.ceil(n); i++) { const x = i % 4, y = Math.floor(i / 4), w = Math.min(1, n - i); g += `<rect class="pp sheet${(x + y) % 2 ? ' b' : ''}" x="${r(m(x, 0)[0])}" y="${r(m(0, y + 1)[1])}" width="${r(F * w)}" height="${F}" ${at(i, 30)}/>`; }
    if (f) { const t = 3 * (1 - Math.sqrt(1 - f)); g += poly([m(0, 6), m(4, 6), m(4 - 2 * t / 3, 6 + t), m(2 * t / 3, 6 + t)], 'pp sheet nose', at(26, 30)); }
    if (c) { const k = Math.sqrt(c), L = (s, x) => `<g transform="translate(${m(x, 6).map(r)})"><g class="flap" style="--a:${s * 13}deg">${poly([[0, 0], [0, -3 * F * k], [-s * 2 * F * k, -3 * F * k]], 'over')}</g></g>`; g += L(-1, 0) + L(1, 4); }
    const more = Math.min(24, Math.ceil(e - 6)); for (let i = 0; i < more; i++) g += `<rect class="pp over" x="${r(108 + i % 6 * 7.6)}" y="${r(80 - Math.floor(i / 6) * 7.6)}" width="7" height="7" ${at(i, more, T, .6)}/>`;
    g += txt(m(2, 0)[0], 82, '4 米') + txt(m(0, 0)[0] - 7, 58, '6 米') + line(m(2, 9), m(2, 6), 'ht') + sq(...m(2, 6)) + txt(m(2, 0)[0] + 7, 33, '3 米') + line(m(0, 6), m(4, 6), 'ht');
    if (e) g += txt(120, 20, `多出 ${num(e)} 平方米`, 'bad ' + late); if (v != null && v < 30) g += txt(120, 20, `还差 ${num(30 - v)} 平方米`, 'bad ' + late);
    if (o.hint) g += `<g class="tip"><rect class="ghost" x="${r(m(0, 9)[0])}" y="${r(m(0, 9)[1])}" width="${r(4 * F)}" height="${r(3 * F)}"/>${poly([m(0, 6), m(4, 6), m(2, 9)], 'pulse hotfill')}</g>`;
    if (v === 30) g += `<g class="late"><circle cx="${m(2, 0)[0]}" cy="${r(m(0, 4.3)[1])}" r="5.4" fill="#ffd15c" stroke="#fff" stroke-width="1.4"/><path class="fire" d="M${m(1.1, -.5)}q7.4 13 15 0z" fill="#ffb515"/></g>`; return g;
  }
  function shade(v, o) {
    const F = 19, m = (x, y) => [21 + x * F, 18 + y * F], h = v == null ? 0 : v / 4.5, a = Math.min(2, h), e = Math.min(1.5, Math.max(0, h - 2)); let g = poly([m(1.5, 0), m(6, 0), m(4.5, 2), m(0, 2)], 'soil sand');
    if (a) g += `<g class="unroll">${poly([m(1.5, 0), m(6, 0), m(6 - .75 * a, a), m(1.5 - .75 * a, a)], '', 'fill="url(#lt-cloth)"')}</g>`;
    if (e) { const y = m(0, 2 + e)[1], x = m(0, 0)[0], w = 4.5 * F / 6; g += `<g class="unroll l8"><path class="over" d="M${m(0, 2)}H${m(4.5, 0)[0]}V${r(y)}${Array.from({ length: 6 }, (_, i) => `Q${r(x + 4.5 * F - (i + .5) * w)} ${r(y + (i % 2 ? -2 : 3))} ${r(x + 4.5 * F - (i + 1) * w)} ${r(y)}`).join('')}Z"/></g>` + txt(m(2.25, 0)[0], y + 9, `多出 ${num(v - 9)} 平方米`, 'bad ' + late); }
    g += poly([m(1.5, 0), m(6, 0), m(4.5, 2), m(0, 2)], 'site') + [[1.5, 0], [6, 0], [4.5, 2], [0, 2]].map(p => `<circle cx="${r(m(...p)[0])}" cy="${m(...p)[1]}" r="1.8" fill="#8a5a24" stroke="#fff" stroke-width=".6"/>`).join('');
    g += line(m(1.5, 0), m(1.5, 2), 'ht') + sq(...m(1.5, 2)) + txt(m(1.5, 0)[0] + 8, 39, '2 米') + txt(m(3.75, 0)[0], 13.6, '4.5 米') + txt(m(5.25, 0)[0] + 11, 39, '2.5 米');
    if (a && a < 2) g += txt(m(3, 0)[0], m(0, (a + 2) / 2)[1] + 1.8, '还露着', 'bad ' + late);
    if (o.hint) g += `<g class="tip">${line(m(0, 2), m(4.5, 2), 'hotline pulse')}${line(m(1.5, 0), m(1.5, 2), 'hotline pulse')}${txt(m(2.25, 0)[0], e ? 52.5 : 63, '底')}${txt(m(1.5, 0)[0] - 5, 39, '高')}</g>`; return g;
  }
  function sail(v, o) {
    const F = 9.2, m = (x, y) => [64 + x * F, 70 - y * F], b = v == null ? 0 : Math.min(v, 9.6); let g = `<path d="M0 84Q10 80 20 84T40 84T60 84T80 84T100 84T120 84T140 84T160 84V96H0Z" fill="#54c4ea"/>`;
    let s = `<path d="M${m(0, 0)}V${r(m(0, 6)[1] - 3)}" stroke="#7a4a21" stroke-width="2.2"/><path d="M38 73H126Q120 88 106 88H56Q44 88 38 73Z" fill="#c4572c" stroke="#fff" stroke-width=".8"/>`;
    if (b) s += `<g class="hoist">${poly([m(0, 0), m(Math.min(b, 9.6), 0), m(0, 6)], v > 4 ? 'over' : 'canvas')}${v > 4 ? poly([m(0, 0), m(4, 0), m(4, 6 * (1 - 4 / b)), m(0, 6)], 'canvas') : ''}</g>`;
    s += poly([m(0, 0), m(4, 0), m(0, 6)], 'site') + txt(m(0, 0)[0] - 9, 44, '6 米') + sq(...m(0, 0)) + txt(m(Math.max(1.2, (b || 4) / 2), 0)[0], 82.5, v == null ? '? 米' : `${num(v)} 米`, v == null ? 'hot' : v === 4 ? '' : 'bad'); if (v == null || v === 4) s += txt(m(1.45, 0)[0] + 1, 63, '12 平方米', 'md');
    g += v === 4 ? `<g class="away">${s}</g><path class="ht sq late" d="M14 30h20M8 40h18M16 50h16"/>` : s; if (v != null && v !== 4) g += txt(126, 18, `现在 ${num(3 * v)} 平方米`, 'bad ' + late) + txt(126, 26, '要 12 平方米', late);
    if (o.hint) g += `<g class="tip">${poly([m(4, 0), m(4, 6), m(0, 6)], 'ghost')}${txt(m(2.6, 0)[0], 28, '12 平方米', 'md')}</g>`; return g;
  }
  const SIDES = { 等边三角形: 3, 正方形: 4, 正五边形: 5, 正六边形: 6 }, TONE = { 3: ['#ffc93c', '#ff9f43'], 4: ['#54c4ea', '#7fd8f2'], 5: ['#b99bff', '#cdb6ff'], 6: ['#7fcf5a', '#a4e07f'] };
  const ring = (n, a, t) => { const p = [[0, 0]]; let d = t; for (let i = 1; i < n; i++) { const q = p[i - 1]; p.push([q[0] + a * Math.cos(d), q[1] + a * Math.sin(d)]); d += 2 * Math.PI / n; } return p; };
  const reg = (n, R, x, y, t = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [x + R * Math.cos(t + i * 2 * Math.PI / n), y + R * Math.sin(t + i * 2 * Math.PI / n)]);
  function cover(n) { // 用一种砖铺满屋子
    const o = [], X = 80, Y = 45; if (n === 4) for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) o.push([reg(4, 14 / Math.SQRT2, X + i * 14, Y + j * 14, -Math.PI / 4), (i + j) & 1]);
    if (n === 3) { const a = 18, h = a * Math.sqrt(3) / 2; for (let j = -3; j < 3; j++) for (let i = -9; i <= 9; i++) { const x = X + i * a / 2, y = Y + j * h, up = (i + j) & 1; o.push([up ? [[x - a / 2, y + h], [x + a / 2, y + h], [x, y]] : [[x - a / 2, y], [x + a / 2, y], [x, y + h]], up]); } }
    if (n === 6) { const R = 10, w = R * Math.sqrt(3); for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) o.push([reg(6, R, X + (i + (j & 1) / 2) * w, Y + j * 1.5 * R), ((i - (j >> 1)) % 3 + 3) % 3 & 1]); }
    if (n === 5) { const R = 11; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) o.push([reg(5, R, X + (i + (j & 1) / 2) * 1.902 * R, Y + j * 1.545 * R), (i + j) & 1]); }
    const d = q => { const c = q[0].reduce((s, p) => [s[0] + p[0] / q[0].length, s[1] + p[1] / q[0].length], [0, 0]); return Math.hypot(c[0] - X, c[1] - Y); }; return o.sort((a, b) => d(a) - d(b));
  }
  function shapes(v, o) {
    if (o.hint && (v == null || o.pick !== undefined)) { const n = SIDES[o.pick], a = { 3: 30, 4: 28, 5: 23, 6: 19 }[n], A = Math.PI * (1 - 2 / n), k = n ? Math.floor(2 * Math.PI / A + 1e-6) : 0; let g = `<rect class="room" x="18" y="9" width="124" height="72"/>`;
      for (let i = 0; i < k; i++) g += poly(ring(n, a, i * A - Math.PI / 2).map(p => [80 + p[0], 45 + p[1]]), 'pp tile', `fill="${TONE[n][i & 1]}" ${at(i, k, 0, .7)}`);
      if (n === 5) { const s = k * A - Math.PI / 2, q = t => `${r(80 + 23 * Math.cos(t))} ${r(45 + 23 * Math.sin(t))}`; g += `<path class="over late quick" d="M80 45L${q(s)}A23 23 0 0 1 ${q(-Math.PI / 2)}Z"/>` + txt(58, 20, '有缝', 'bad late quick'); }
      return g + '<circle cx="80" cy="45" r="2" fill="#e8553c" stroke="#fff" stroke-width=".8"/>' + (n ? txt(80, 91, n === 5 ? `${k} 块正五边形，拼不满` : `${k} 块${o.pick}，刚好拼满`, 'late quick') : ''); }
    const n = v == null ? 0 : SIDES[v] || 5; let g = `<rect class="room${n === 5 ? ' gap' : ''}" x="18" y="9" width="124" height="72"/>`;
    if (!n) return g + Object.entries(SIDES).map(([k, s], i) => poly(reg(s, 11.5, 35 + i * 30, 42 + (s === 3 ? 2 : 0), s === 4 ? -Math.PI / 4 : -Math.PI / 2), 'tile', `fill="${TONE[s][0]}"`) + txt(35 + i * 30, 63, k, 'md')).join('');
    const L = cover(n); g += `<g clip-path="url(#lt-floor)">${L.map(([p, c], i) => poly(p, 'pp tile', `fill="${TONE[n][c ? 1 : 0]}" ${at(i, L.length)}`)).join('')}</g><rect class="wall" x="18" y="9" width="124" height="72"/>`;
    return g + txt(80, 91.5, n === 5 ? '红色的地方都是缝' : `${v}铺满了，没有缝`, (n === 5 ? 'bad ' : '') + late);
  }
  function floor(v, o) {
    const W = 15, H = 12, X = 14, Y = 10, n = v == null ? 0 : Math.min(80, Math.floor(v)), ex = v == null ? 0 : Math.max(0, v - 80), k = Math.min(20, Math.ceil(ex)); let g = `<rect class="room" x="${X}" y="${Y}" width="120" height="60"/>`;
    for (let i = 0; i < n; i++) { const c = i % 40, x = X + c % 8 * W, y = Y + Math.floor(c / 8) * H; g += i < 40 ? poly([[x, y], [x, y + H], [x + W, y + H]], 'pp tile', `fill="${(c % 8 + (c >> 3)) & 1 ? '#54c4ea' : '#ffc93c'}" ${at(i, n)}`) : poly([[x, y], [x + W, y], [x + W, y + H]], 'pp tile', `fill="${(c % 8 + (c >> 3)) & 1 ? '#8ee0f5' : '#ff9f43'}" ${at(i, n)}`); }
    if (v != null) for (let i = 1; i < 8; i++) g += line([X + i * W, Y], [X + i * W, Y + 60], 'cell'); if (v != null) for (let i = 1; i < 5; i++) g += line([X, Y + i * H], [X + 120, Y + i * H], 'cell');
    g += `<rect class="wall" x="${X}" y="${Y}" width="120" height="60"/>` + txt(74, 7.4, '4 米') + txt(142, 42, '2 米') + poly([[26, 73], [26, 89], [46, 89]], 'tile', 'fill="#ffc93c"') + `<path class="ht sq" style="stroke:#4b2a00" d="M26 86.6h2.4v2.4"/>` + txt(36, 95, '50 厘米', 'sm') + txt(17, 82.5, '40 厘米', 'sm');
    if (v === 40) g += Array.from({ length: 40 }, (_, c) => { const x = X + c % 8 * W, y = Y + Math.floor(c / 8) * H; return poly([[x, y], [x + W, y], [x + W, y + H]], 'hole late'); }).join('');
    if (n && n < 80) g += txt(104, 82, v === 40 ? '红色的地方还露着' : '还有地方露着', 'bad ' + late);
    for (let i = 0; i < k; i++) { const x = 66 + i % 10 * 7.8, y = 75 + Math.floor(i / 10) * 5.4; g += poly([[x, y], [x, y + 4.6], [x + 6, y + 4.6]], 'pp over', at(i, k, T, .6)); } if (ex) g += txt(104, 93.6, `多出 ${num(ex)} 块`, 'bad ' + late);
    if (o.hint) { const x = X + 3 * W, y = Y + 2 * H; g += `<g class="tip"><rect class="ghost box pulse" x="${x}" y="${y}" width="${W}" height="${H}"/>${ex ? '' : `${poly([[56, 73], [76, 73], [76, 89]], 'ghost')}${poly([[56, 73], [56, 89], [76, 89]], 'tile', 'fill="#ffc93c"')}${txt(71, 81.4, '?', 'hot')}`}</g>`; } return g;
  }
  const ART = { wheat, orchard, deck, rocket, shade, sail, shapes, floor };
  const icon = k => `<svg viewBox="-13 -13 26 26" aria-hidden="true">${poly(reg(SIDES[k], 11.5, 0, SIDES[k] === 3 ? 2 : 0, SIDES[k] === 4 ? -Math.PI / 4 : -Math.PI / 2), '', `fill="${TONE[SIDES[k]][0]}" stroke="#fff" stroke-width="1.4"`)}</svg>`;
  return { DEFS, ART, icon, cover, TREES, draw: (id, v, o = {}) => `<svg viewBox="0 0 160 96" role="img" class="lt ${o.live ? 'live' : 'still'} lt-${id}">${ART[id](v ?? null, o)}</svg>` };
})();
