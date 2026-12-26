// 小镇地图。开局只有测量花园亮着，修好以后变样；还没做好的地方显示未开放。
const Town = (() => {
  const W0 = 1920, H0 = 1488;
  const ZONES = [
    { id: 'garden', name: '测量花园', at: [430, 560], r: [330, 235], pin: [430, 440] },
    { id: 'puzzle', name: '拼图工坊', at: [1520, 900], r: [330, 290], pin: [1500, 770], site: [1537, 938, 210, 140] },
    { id: 'tiling', name: '密铺设计室', at: [390, 930], r: [270, 220], pin: [390, 900], low: [400, 1046], site: [400, 978, 210, 130] },
    { id: 'farm', name: '农田测算站', at: [1500, 510], r: [290, 270], pin: [1500, 520], low: [1690, 560], site: [1510, 590, 270, 150] },
    { id: 'sky', name: '探索天文台', at: [960, 290], r: [260, 250], pin: [960, 300], low: [960, 436], site: [960, 345, 190, 108] },
    { id: 'bay', name: '沙滩海湾', at: [960, 1200], r: [390, 230], pin: [960, 1180], low: [960, 1326], site: [964, 1221, 250, 130] }
  ];
  const LAMP = [1372, 1012]; // 拼图工坊门口的灯
  const whole = () => ZONES.every(z => done(z) >= 1) ? 1 : 0; // 六处全好，整座小镇一起变绿
  const HOME = { at: [960, 700], r: [430, 330] };
  const root = document.createElement('section'); root.id = 'town'; root.innerHTML = '<div class="tour"><canvas aria-label="小镇地图"></canvas><div class="tp"></div><div class="ta"><p></p><img alt="艾文"></div></div>'; document.body.insertBefore(root, document.getElementById('bar'));
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), off = document.createElement('canvas'), o = off.getContext('2d');
  let on = false, D = 1, k = 1, ox = 0, oy = 0, amt = {}, last = 0;
  const G = () => window.Garden, st = () => G().state;
  const ready = { garden: () => true, puzzle: () => !!window.Workshop && G().fixedCount() === 7 };
  const after = () => G().fixedCount() === 7 && (!window.Workshop || Workshop.progress() >= 1), lite = id => !!window.Lite && Lite.places.some(p => p.id === id); // 工坊完成后，四处一起开放
  const open = z => ready[z.id] ? ready[z.id]() : lite(z.id) && after();
  const done = z => z.id === 'garden' ? G().fixedCount() / 7 : z.id === 'puzzle' ? (window.Workshop && open(z) && Workshop.progress() >= 1 ? 1 : 0) : open(z) ? Lite.progress(z.id) : 0;
  function size() { D = Scene.ratio(); cv.width = base.width = Math.round(innerWidth * D); cv.height = base.height = Math.round(innerHeight * D); stale = true; k = Math.min(innerWidth / 1790, (innerHeight - 58) / 1330); ox = innerWidth / 2 - 960 * k; oy = 58 + (innerHeight - 58) / 2 - 775 * k; off.width = 960; off.height = 744; place(); touch = performance.now(); kick(); }
  function place() { root.querySelectorAll('.tpin').forEach(b => { const z = ZONES.find(z => z.id === b.dataset.z), p = z.low && done(z) >= 1 ? z.low : z.pin; b.style.transform = `translate(${ox + p[0] * k}px,${oy + p[1] * k}px)`; }); const a = root.querySelector('.ta'); a.style.transform = `translate(${ox + 700 * k}px,${oy + 1000 * k}px)`; a.style.setProperty('--h', Math.max(96, 190 * k) + 'px'); }
  function mask() { // 已经修好的地方才露出新样子
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, 960, 744); let any = 0;
    const spot = (z, a) => { if (a <= .01) return; any = 1; o.save(); o.translate(z.at[0] / 2, z.at[1] / 2); o.scale(z.r[0] / 2, z.r[1] / 2); const c = o.createRadialGradient(0, 0, .55, 0, 0, 1.12); c.addColorStop(0, `rgba(0,0,0,${a})`); c.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = c; o.beginPath(); o.arc(0, 0, 1.15, 0, 7); o.fill(); o.restore(); };
    ZONES.forEach(z => spot(z, amt[z.id] || 0)); spot(HOME, amt.home || 0); if (amt.all > .01) { any = 1; o.fillStyle = `rgba(0,0,0,${amt.all})`; o.fillRect(0, 0, 960, 744); } if (!any) return false;
    o.globalCompositeOperation = 'destination-out'; ZONES.forEach(z => { const a = 1 - (amt[z.id] || 0); if (!z.site || a < .01) return; o.save(); o.translate(z.site[0] / 2, z.site[1] / 2); o.scale(z.site[2] / 2, z.site[3] / 2); const c = o.createRadialGradient(0, 0, .82, 0, 0, 1.08); c.addColorStop(0, `rgba(0,0,0,${a})`); c.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = c; o.beginPath(); o.arc(0, 0, 1.1, 0, 7); o.fill(); o.restore(); }); // 没开放的地方保持原样
    o.globalCompositeOperation = 'source-in'; const { im } = Scene.spr('town_new'); if (im && im.naturalWidth) o.drawImage(im, 0, 0, 960, 744); return true;
  }
  const base = document.createElement('canvas'), b = base.getContext('2d'), puff = document.createElement('canvas'); puff.width = puff.height = 128; { const p = puff.getContext('2d'), c = p.createRadialGradient(64, 64, 0, 64, 64, 64); c.addColorStop(0, 'rgba(236,240,234,1)'); c.addColorStop(1, 'rgba(236,240,234,0)'); p.fillStyle = c; p.fillRect(0, 0, 128, 128); }
  const warm = document.createElement('canvas'); warm.width = warm.height = 128; { const p = warm.getContext('2d'), c = p.createRadialGradient(64, 64, 0, 64, 64, 64); c.addColorStop(0, 'rgba(255,196,92,.95)'); c.addColorStop(.35, 'rgba(255,176,70,.42)'); c.addColorStop(1, 'rgba(255,160,60,0)'); p.fillStyle = c; p.fillRect(0, 0, 128, 128); }
  let lampOn = false, tourT = [];
  function tour() { // 花园全修好：镜头带到下一处，灯亮起来
    const cam = root.querySelector('.tour'), z = 1.7, x = ox + 1480 * k, y = oy + 900 * k, tx = Math.min(0, Math.max(innerWidth * (1 - z), innerWidth / 2 - x * z)), ty = Math.min(0, Math.max(innerHeight * (1 - z), innerHeight * .52 - y * z));
    tourT = [setTimeout(() => { cam.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; }, 1500), setTimeout(() => { lampOn = true; touch = performance.now(); G().snd.big(); kick(); }, 2900), setTimeout(calm, 5600)];
  }
  function calm() { tourT.forEach(clearTimeout); tourT = []; lampOn = G().fixedCount() === 7; root.querySelector('.tour').style.transform = ''; touch = performance.now(); kick(); }
  let raf = 0, timer = 0, touch = 0, air = 1, drift = 0, stale = true;
  function compose() { // 底图：旧样子加上修好的地方
    stale = false; b.setTransform(D, 0, 0, D, 0, 0); b.clearRect(0, 0, innerWidth, innerHeight); b.imageSmoothingQuality = 'medium'; b.fillStyle = 'rgba(30,50,45,.16)'; b.beginPath(); b.ellipse(ox + 960 * k, oy + 1330 * k, 760 * k, 120 * k, 0, 0, 7); b.fill();
    const { im } = Scene.spr('town_ruin'); if (im && im.naturalWidth) b.drawImage(im, ox, oy, W0 * k, H0 * k); if (mask()) b.drawImage(off, ox, oy, W0 * k, H0 * k);
    const { im: post, m } = Scene.spr('deco2'), q = 150 * k / m[1]; if (post && post.naturalWidth) { b.filter = `brightness(${.62 + .38 * (amt.lamp || 0)}) saturate(${.35 + .65 * (amt.lamp || 0)})`; b.drawImage(post, ox + LAMP[0] * k - m[2] * q, oy + LAMP[1] * k - m[3] * q, m[0] * q, m[1] * q); b.filter = 'none'; }
  }
  function frame(ts) { // 变样时每帧走；平时云雾慢慢飘；没人碰就停
    raf = 0; if (!on) return; const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; let grow = false;
    const to = (id, v, sp) => { const a = amt[id] || 0; if (a === v) return; amt[id] = Math.abs(v - a) < .004 ? v : a + (v - a) * (1 - Math.exp(-dt * sp)); grow = stale = true; };
    for (const z of ZONES) to(z.id, done(z), 1.5); if (G().fixedCount() === 7 && amt.garden > .8) to('home', 1, .9); if (whole() && ZONES.every(z => amt[z.id] > .8)) to('all', 1, .9); if (lampOn) to('lamp', 1, 3.2);
    const was = air; air = Math.max(0, Math.min(1, air + (performance.now() - touch < 8000 ? dt : -dt) / 1.5)); drift += dt * air;
    if (stale || air > 0 || was > 0) {
      if (stale) compose(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(base, 0, 0); g.globalCompositeOperation = 'source-over'; g.setTransform(D, 0, 0, D, 0, 0); const t = drift;
      const z0 = ZONES[0]; if (amt.garden < .98) { const p = .5 + .5 * Math.sin(t * 2.4), c = g.createRadialGradient(ox + z0.at[0] * k, oy + z0.at[1] * k, 40 * k, ox + z0.at[0] * k, oy + z0.at[1] * k, 330 * k); c.addColorStop(0, `rgba(255,226,130,${.3 + p * .18})`); c.addColorStop(1, 'rgba(255,226,130,0)'); g.fillStyle = c; g.fillRect(ox + (z0.at[0] - 340) * k, oy + (z0.at[1] - 340) * k, 680 * k, 680 * k); }
      g.globalAlpha = .34; for (const z of ZONES) if (!open(z)) for (let i = 0; i < 7; i++) { const x = ox + (z.at[0] + Math.sin(t * .22 + i * 2.1) * z.r[0] * .42 + (i - 3) * z.r[0] * .24) * k, y = oy + (z.at[1] + 30 + Math.cos(t * .3 + i * 1.7) * z.r[1] * .28) * k, r = z.r[0] * (.42 + .07 * (i % 3)) * k; g.drawImage(puff, x - r, y - r, r * 2, r * 2); } g.globalAlpha = 1;
      if (amt.lamp > .01) { const x = ox + LAMP[0] * k, y = oy + LAMP[1] * k, a = amt.lamp * (.94 + .06 * Math.sin(t * 3)); g.globalCompositeOperation = 'lighter'; for (const [dy, rx, ry, w] of [[-4, 230, 150, .5], [-112, 120, 120, .75], [-112, 44, 44, .9]]) { g.globalAlpha = a * w; g.drawImage(warm, x - rx * k, y + (dy - ry) * k, rx * 2 * k, ry * 2 * k); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    }
    if (grow) raf = requestAnimationFrame(frame); else if (air > 0) timer = setTimeout(kick, 55);
  }
  function kick() { clearTimeout(timer); timer = 0; if (on && !raf) raf = requestAnimationFrame(frame); }
  const wake = () => { touch = performance.now(); if (on && air < 1) kick(); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => document.hidden || wake());
  function pins() {
    root.querySelector('.tp').innerHTML = ZONES.map(z => { const op = open(z), n = G().fixedCount(), sub = z.id === 'garden' ? (n === 7 ? '随时能进' : n ? `修好 ${n} / 7` : '等你来修') : z.id === 'puzzle' && op ? (Workshop.progress() >= 1 ? '随时能进' : '新开放') : op ? (p => p >= 1 ? '随时能进' : p ? '修好 1 / 2' : '等你来修')(Lite.progress(z.id)) : '未开放'; return `<button class="tpin ${op ? 'on' : ''}" data-z="${z.id}"><b>${z.name}</b><em>${sub}</em></button>`; }).join('');
    root.querySelectorAll('.tpin').forEach(b => b.onclick = () => { G().snd.tap(); const z = ZONES.find(z => z.id === b.dataset.z); if (!open(z)) return G().toast(z.id === 'puzzle' && window.Workshop ? '花园全部修好，这里就开放' : lite(z.id) ? '拼图工坊完成后，这里就开放' : `${z.name}还没开放`); enter(z); }); place();
  }
  function speech() { const n = G().fixedCount(), a = root.querySelector('.ta'); a.querySelector('img').src = Scene.src('alvin', n ? 'happy' : 'alvin'); a.querySelector('p').innerHTML = G().talk(!n ? window.GARDEN_TASKS.intro : n < 7 ? `花园还差 ${7 - n} 处，我们接着修吧！` : window.Workshop && Workshop.progress() < 1 ? '花园修好了！拼图工坊的灯也亮了，去瞧瞧吧。' : window.Lite && Lite.places.length ? (l => l.every(p => Lite.progress(p.id) >= 1) ? '整个小镇都修好啦！谢谢你，小师傅！' : l.some(p => Lite.progress(p.id)) ? '小镇越来越好看了，接下来去哪儿？' : '工坊也修好啦！另外几处都开门了，想先去哪儿？')(Lite.places) : window.Workshop ? '花园和工坊都修好啦，随时能进去看看。' : '花园修好了！下一处的灯也亮了，等它开门我们再去。'); }
  function enter(z) {
    if (lite(z.id)) Lite.warm(z.id);
    root.style.setProperty('--zx', ox + z.at[0] * k + 'px'); root.style.setProperty('--zy', oy + z.at[1] * k + 'px'); root.classList.add('zoom');
    setTimeout(() => { hide(); if (z.id === 'puzzle') return Workshop.open(); if (lite(z.id)) return Lite.open(z.id); const s = st(); s.place = 'garden'; s.met = true; G().save(); Scene.start(); G().bar(); G().pins(); s.open ? G().open(s.open, true) : G().nudge(); }, 420);
  }
  function hide() { on = false; tourT.forEach(clearTimeout); tourT = []; root.querySelector('.tour').style.transform = ''; cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; root.className = ''; document.body.classList.remove('intown'); }
  function show() { if (window.Workshop) Workshop.hide(); if (window.Lite) Lite.hide(); if (G().view) G().close(); const s = st(); s.place = 'town'; G().save(); on = true; Scene.stop(); document.body.classList.add('intown'); root.className = 'on'; amt = { ...s.seen }; s.seen = { ...Object.fromEntries(ZONES.map(z => [z.id, done(z)])), home: G().fixedCount() === 7 ? 1 : 0, all: whole(), lamp: G().fixedCount() === 7 ? 1 : 0 }; G().save(); size(); pins(); speech(); G().bar(); air = 1; lampOn = amt.lamp === 1; if (G().fixedCount() === 7 && !lampOn) tour(); }
  addEventListener('resize', () => on && size());
  return {
    show, zone: id => ZONES.find(z => z.id === id), go(id) { hide(); Lite.open(id); }, leave() { hide(); st().place = 'garden'; G().save(); Scene.start(); }, get on() { return on; },
    buttons: tea => on || tea ? '' : '<button data-a="town">小镇</button>',
    boot() { if (st().place === 'garden') return false; const p = String(st().place); if (p === 'puzzle' && window.Workshop) Workshop.open(); else if (!(p.startsWith('lite:') && lite(p.slice(5)) && after() && Lite.open(p.slice(5)))) show(); return true; },
    fresh() { show(); }
  };
})();
window.Town = Town;
