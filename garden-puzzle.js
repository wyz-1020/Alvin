// 拼图工坊：三块剪拼，图形和尺寸都来自花园。单独成块，去掉本文件和 garden.html 里的引用就回到未开放。
const Workshop = (() => {
  const SETS = window.WORKSHOP_SETS;
  const VW = 16, VH = 10.8, G = () => window.Garden, $ = s => root.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mid = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };
  const flip = (p, a, b) => p.map(q => [a[0] + b[0] - q[0], a[1] + b[1] - q[1]]);
  const put = (S, x, y, r) => { const c = mid(S.move), k = r * Math.PI / 180, C = Math.cos(k), N = Math.sin(k); return S.move.map(q => { const u = q[0] - c[0], v = q[1] - c[1]; return [c[0] + x + u * C - v * N, c[1] + y + u * N + v * C]; }); };
  // 转半圈后，沿哪几条边贴上去才是平行四边形
  const goals = S => S.fits ? S.fits.map(([x, y]) => ({ x, y, r: 0, edge: 1 })) : S.base.map((a, i) => { const b = S.base[(i + 1) % S.base.length], p = flip(S.base, a, b), m = mid(p), c = mid(S.move), all = join(S, i); return all.length === 4 && par(all) ? { x: m[0] - c[0], y: m[1] - c[1], r: 180, edge: i } : null; }).filter(Boolean);
  function join(S, i) { // 拼好以后的外框
    if (S.fits) return [S.base[0], S.base[1], [S.base[1][0], S.base[2][1]], S.base[3]];
    const n = S.base.length, a = S.base[i], b = S.base[(i + 1) % n], o = []; for (let k = 1; k <= n; k++) o.push(S.base[(i + k) % n]); const f = flip(S.base, a, b); for (let k = 2; k < n; k++) o.push(f[(i + k) % n]);
    return o.filter((p, j) => { const q = o[(j + o.length - 1) % o.length], r = o[(j + 1) % o.length]; return Math.abs((p[0] - q[0]) * (r[1] - p[1]) - (p[1] - q[1]) * (r[0] - p[0])) > 1e-9; });
  }
  const par = p => Math.abs(p[0][0] + p[2][0] - p[1][0] - p[3][0]) < 1e-9 && Math.abs(p[0][1] + p[2][1] - p[1][1] - p[3][1]) < 1e-9;

  const css = document.createElement('style'); css.textContent = `
#shop{position:fixed;inset:0;z-index:19;visibility:hidden;opacity:0;transition:opacity .3s;background:#cf9a5c left bottom/cover}#shop.on{visibility:visible;opacity:1}.inshop #pins,.inshop #say,.inshop #hud,.inshop .medals{display:none}
#mat{position:absolute;left:22px;top:76px;right:calc(var(--card,400px) + 34px);background:var(--navy);border:7px solid #f3ead6;outline:4px solid var(--teal);outline-offset:-1px;border-radius:32px;box-shadow:0 10px 0 #00000022,0 18px 34px #3a220a66;overflow:hidden}#mat svg{width:100%;height:auto;display:block;touch-action:none;max-height:calc(100vh - 232px)}
#mat .g{stroke:#64ffcc1f;stroke-width:.025}#mat .piece{stroke:#fff;stroke-width:.11;stroke-linejoin:round;filter:drop-shadow(0 .09px .08px #0008)}#mat .mv{cursor:grab}#mat .mv.hold{cursor:grabbing}#mat .mv.hold .piece{filter:drop-shadow(0 .3px .22px #0009)}#mat .mv:focus{outline:none}#mat .mv:focus-visible .piece{stroke:#ffb515}
#mat text{font-weight:900;font-size:.5px;fill:#fff;text-anchor:middle;paint-order:stroke;stroke:#152038;stroke-width:.14px;stroke-linejoin:round;pointer-events:none}#mat .ht{stroke:#fff;stroke-width:.06;stroke-dasharray:.18 .14;fill:none;pointer-events:none}#mat .sq{stroke-dasharray:none}
#mat .rot{cursor:pointer}#mat .rot circle{fill:#ffb515;stroke:#fff;stroke-width:.07}#mat .rot path{fill:none;stroke:#4b2a00;stroke-width:.1;stroke-linecap:round;stroke-linejoin:round}#mat .frame{fill:none;stroke:#ffd15c;stroke-width:.17;stroke-linejoin:round;stroke-dasharray:60;animation:draw 1.1s ease-out both}@keyframes draw{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
#shop .pal{position:absolute;left:26px;bottom:14px;display:flex;align-items:center;gap:14px}#shop .pal img{height:min(124px,15vh);filter:drop-shadow(0 8px 5px #3a220a66)}#shop .pal p{background:#fff;border-radius:18px;padding:12px 18px;font-weight:900;font-size:18px;line-height:1.4;max-width:min(330px,36vw);box-shadow:0 6px 18px #3a220a40;position:relative;text-wrap:balance}#shop .pal p::before{content:"";position:absolute;left:-12px;top:50%;margin-top:-9px;border:9px solid transparent;border-right:14px solid #fff;border-left:0}
#shop .side{position:absolute;right:10px;top:72px;width:var(--card,400px);max-height:calc(100% - 86px);background:var(--cream);border-radius:var(--r);box-shadow:0 5px 0 #d9c596,0 16px 36px #2a231455;display:flex;flex-direction:column;overflow:hidden}.steps{display:flex;gap:8px}.steps i{flex:1;height:10px;border-radius:5px;background:#eadcbd}.steps .ok{background:#6fb53c}.steps .now{background:var(--amber)}
.sumline{font-size:25px;font-weight:900;text-align:center;background:#fff;border-radius:14px;padding:9px}.shops{display:grid;gap:9px}.shops button{display:flex;align-items:center;gap:12px;background:#fff;border-radius:16px;box-shadow:0 3px 0 #dccba0;padding:10px 14px;font-weight:900;text-align:left;min-height:58px}.shops svg,.pmini{width:104px;height:auto;background:var(--navy);border-radius:10px;flex:none}
@media(max-width:759px){#mat{left:8px;right:8px;top:70px}#shop .side{left:8px;right:8px;width:auto;top:auto;bottom:8px;max-height:46vh}#shop .pal{display:none}}`; document.head.append(css);
  const root = document.createElement('section'); root.id = 'shop'; root.innerHTML = '<div id="mat"></div><div class="pal"><img alt="艾文"><p></p></div><aside class="side" aria-live="polite"></aside>'; document.body.insertBefore(root, document.getElementById('bar'));
  const DEFS = `<defs><pattern id="turf" width="1" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="2" fill="#5fae34"/><rect width="1" height="1" fill="#6fc03e"/></pattern><pattern id="brick" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#f2a13c"/><circle cx=".25" cy=".25" r=".11" fill="#ffcf5e"/><circle cx=".75" cy=".75" r=".11" fill="#ffcf5e"/></pattern><pattern id="tile" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#4cb8e8"/><rect x=".03" y=".03" width=".45" height=".45" rx=".05" fill="#74d0f5"/><rect x=".53" y=".53" width=".45" height=".45" rx=".05" fill="#74d0f5"/></pattern></defs>`;
  const pts = p => p.map(q => q.map(v => +v.toFixed(3)).join(',')).join(' ');

  // ---------- 记录 ----------
  const fresh = () => ({ at: 0, items: SETS.map(() => ({ stage: 'play', x: 0, y: 0, r: 0, edge: null, tries: 0, turns: 0, draft: '', log: [] })) });
  const S = () => { const s = G().state; if (!s.puzzle) s.puzzle = fresh(); return s.puzzle; }, item = i => S().items[i];
  const rec = (i, type, data) => { item(i).log.push({ type, at: Date.now(), ...data }); G().save(); };
  const progress = () => { const p = G().state.puzzle; return p ? p.items.filter(q => q.stage === 'done').length / 3 : 0; };
  let on = false, busy = false;
  const tell = (t, m) => { $('.pal p').textContent = t; $('.pal img').src = Scene.src('alvin', m || 'alvin'); };

  // ---------- 桌面 ----------
  function outward(p, i) { const a = p[i], b = p[(i + 1) % p.length], c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let n = [b[1] - a[1], a[0] - b[0]]; const l = Math.hypot(...n), d = .42 + .36 * Math.abs(n[0]) / l, s = (m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] > 0 ? d : -d; return [m[0] + n[0] / l * s, m[1] + n[1] / l * s]; }
  function draw(i, live) {
    const K = SETS[i], q = item(i), set = q.edge != null && !live, p = put(K, q.x, q.y, q.r), c = mid(p); let g = ''; for (let x = 0; x <= VW; x++) g += `<path class="g" d="M${x} 0V${VH}"/>`; for (let y = .6; y < VH; y++) g += `<path class="g" d="M0 ${y}H${VW}"/>`;
    const lab = (poly, list, hide) => list.filter(([e]) => !hide.includes(e)).map(([e, t]) => { const o = outward(poly, e); return `<text x="${o[0]}" y="${o[1] + .18}">${t}</text>`; }).join('');
    const h = K.height ? `<path class="ht" d="M${K.height[0]}L${K.height[1]}"/><path class="ht sq" d="M${K.height[1][0] + .3} ${K.height[1][1]}v-.3h-.3"/><text x="${K.height[0][0] + .62}" y="${(K.height[0][1] + K.height[1][1]) / 2 + .5}">${K.height[2]}</text>` : '';
    const top = Math.min(...p.map(v => v[1])) - .85, tag = K.moveLabels.some(([e]) => { const o = outward(p, e); return Math.abs(o[0] - c[0]) < 1.2 && Math.abs(o[1] - top) < .95; }); // 上边标着数，按钮就让到旁边
    const inner = set ? (K.fits ? [[1], [2]] : [[q.edge], [q.edge]]) : [[], []], rot = K.turn && !set ? `<g class="rot" data-rot role="button" aria-label="转一转" transform="translate(${Math.min(VW - .8, c[0] + (tag ? 1.4 : 0))} ${top})"><circle r=".6"/><path transform="scale(-1 1)" d="M-.28 .12A.31 .31 0 1 0 -.2 -.24M-.24 -.42V-.2H-.02"/></g>` : '';
    $('#mat').innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${K.title}">${DEFS}${g}<polygon class="piece" points="${pts(K.base)}" fill="url(#${K.color})"/>${h}<g class="mv" tabindex="${set ? -1 : 0}" role="button" aria-label="要拼的一块"><polygon class="piece" points="${pts(K.move)}" transform="translate(${q.x} ${q.y}) rotate(${q.r} ${mid(K.move)})" fill="url(#${K.color})"/></g>${lab(K.base, K.baseLabels, inner[0])}${lab(p, K.moveLabels, inner[1])}${set ? `<polygon class="frame" points="${pts(join(K, q.edge))}"/>` : ''}${rot}</svg>`;
    if (!set) hands(i);
  }
  const lineup = (i, hold) => { const K = SETS[i], q = item(i); draw(i, true); if (hold) $('.mv').classList.add('hold'); return K && q; };
  function glide(i, to, ms, done) { const q = item(i), a = { x: q.x, y: q.y, r: q.r }, t0 = performance.now(); busy = true; (function f(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3; for (const n of ['x', 'y', 'r']) q[n] = a[n] + ((to[n] ?? a[n]) - a[n]) * e; draw(i, true); if (k < 1) return requestAnimationFrame(f); q.r = ((Math.round(q.r / 90) * 90) % 360 + 360) % 360; busy = false; done && done(); })(t0); }
  function turn(i) { if (busy) return; const q = item(i); q.turns++; G().snd.tap(); glide(i, { r: q.r + 90 }, 200, () => { G().save(); draw(i); check(i, true); }); }
  function check(i, quiet) {
    const K = SETS[i], q = item(i), hit = goals(K).map(g => ({ ...g, d: Math.hypot(g.x - q.x, g.y - q.y) })).filter(g => g.r === q.r).sort((a, b) => a.d - b.d)[0];
    if (hit && hit.d < .85) return glide(i, hit, 220, () => { q.edge = hit.edge; q.stage = 'say'; rec(i, 'join', { edge: hit.edge, tries: q.tries, turns: q.turns }); draw(i); G().snd.good(); sparkle(); side(i); tell(`拼成${K.made}啦！`, 'happy'); });
    if (quiet) return; q.tries++; const near = p => Math.hypot(mid(p)[0] - mid(K.base)[0], mid(p)[1] - mid(K.base)[1]) < 5.2; if (near(put(K, q.x, q.y, q.r))) rec(i, 'tool', { what: K.turn && q.r !== 180 ? `第 ${q.tries} 次试，边对不上，没拼上` : `第 ${q.tries} 次试，差一点，没拼上` }); else G().save(); const a = mid(put(K, q.x, q.y, q.r)), b = mid(K.base); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 5.2) { G().snd.oops(); tell(K.turn && q.r !== 180 ? '边对不上，转一转再试试。' : '还差一点，把两条边贴在一起。', 'puzzle'); }
  }
  function hands(i) {
    const svg = $('#mat svg'), q = item(i), K = SETS[i], at = e => { const m = $('#mat svg').getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; }, rot = $('[data-rot]'), mv = $('.mv');
    if (rot) rot.onclick = () => turn(i);
    mv.onkeydown = e => { const d = { ArrowLeft: [-.5, 0], ArrowRight: [.5, 0], ArrowUp: [0, -.5], ArrowDown: [0, .5] }[e.key]; if (busy) return; if (d) { e.preventDefault(); q.x += d[0]; q.y += d[1]; draw(i); $('.mv').focus(); check(i, true); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (K.turn) turn(i); } };
    mv.onpointerdown = e => {
      if (busy) return; e.preventDefault(); const s = at(e), o = [q.x, q.y], id = e.pointerId; let moved = false; const box = $('#mat'); box.setPointerCapture(id); mv.classList.add('hold');
      box.onpointermove = v => { if (v.pointerId !== id) return; const p = at(v), dx = p[0] - s[0], dy = p[1] - s[1]; if (Math.hypot(dx, dy) > .15) moved = true; if (!moved) return; const c = mid(K.move); q.x = Math.max(1 - c[0], Math.min(VW - 1 - c[0], o[0] + dx)); q.y = Math.max(1 - c[1], Math.min(VH - 1 - c[1], o[1] + dy)); lineup(i, true); };
      box.onpointerup = box.onpointercancel = v => { if (v.pointerId !== id) return; box.onpointermove = box.onpointerup = box.onpointercancel = null; G().save(); draw(i); if (moved) check(i); else if (K.turn) turn(i); };
    };
    void svg;
  }
  function sparkle() { const r = $('#mat').getBoundingClientRect(), f = document.getElementById('float'); for (let i = 0; i < 26; i++) { const d = document.createElement('i'), a = i / 26 * 6.28, v = 120 + (i % 5) * 40; d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--x:${Math.cos(a) * v}px;--y:${Math.sin(a) * v}px;background:${['#ffb515', '#64ffcc', '#ff866b', '#fff'][i % 4]};animation-duration:.9s`; f.append(d); setTimeout(() => d.remove(), 950); } }

  // ---------- 右边的卡片 ----------
  const found = i => { const e = item(i).log.filter(x => x.type === 'say').at(-1); return e ? `<div class="yes"><b>我的发现</b><p>${esc(e.why)}</p></div>` : ''; };
  const steps = i => `<div class="steps">${SETS.map((_, k) => `<i class="${item(k).stage === 'done' ? 'ok' : k === i ? 'now' : ''}"></i>`).join('')}</div>`;
  function side(i) {
    const K = SETS[i], q = item(i), e = $('.side'), head = `<header class="ch"><span class="no">${i + 1}</span><div><h2>${K.title}</h2><small>来自花园的${K.name}</small></div></header>`;
    if(q.stage!=='play'&&TownTalk.isActive(q)){
      return TownTalk.mount({e,key:'puzzle.'+K.id,q,head,top:steps(i),nextLabel:i<2?'拼下一块':'工坊修好了',
        next:()=>{if(i<2)show(i+1);else Town.show()},
        done:()=>{q.stage='done';q.draft='';G().save();G().snd.good();sparkle();side(i);tell(K.reply,'happy')},
        speak:(r,retry,opening)=>tell(r===2?retry||opening:retry?'这一步我还没听懂，能再教我一次吗？':r===1?'拼好了，你发现了什么？':'能用刚才的办法再教我一次吗？','puzzle')})
    }
    let b = `<p class="ask">${K.ask}</p>`;
    if (q.stage === 'play') b += `<p class="cut">${K.turn ? '点一下转一转，拖过去拼起来。' : '拖动剪下的角，拼到右边。'}</p>`;
    else if (q.stage === 'say') b += `<div class="yes"><b>拼成了${K.made}！</b></div><label class="note big"><span>${K.say}</span><textarea id="pw" rows="4" maxlength="200" placeholder="我发现……">${esc(q.draft)}</textarea></label><div class="words">${K.words.map(w => `<button type="button" data-w="${w}">${w}</button>`).join('')}</div><button class="go" data-go>讲给艾文听</button>`;
    else b += `${found(i)}<p class="sumline">${K.sum}</p><button class="go" data-next>${i < 2 ? '拼下一块' : '工坊修好了'}</button>`;
    e.innerHTML = head + `<div class="cb">${steps(i)}${b}</div>`;
    const t = e.querySelector('#pw'); if (t) { TownVoice.bind(t, q); t.oninput = () => { q.draft = t.value; G().save(); }; e.querySelectorAll('[data-w]').forEach(w => w.onclick = () => { G().snd.tap(); const p = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, p) + w.dataset.w + t.value.slice(p); t.focus({ preventScroll: true }); t.selectionStart = t.selectionEnd = p + w.dataset.w.length; t.oninput(); }); }
    const go = e.querySelector('[data-go]'); if (go) go.onclick = () => { const why = t.value.trim(); if (why.length < 4) { t.classList.remove('miss'); void t.offsetWidth; t.classList.add('miss'); return G().toast('多说一点，艾文才听得懂'); } rec(i, 'say', { why, ...TownVoice.stamp(t) }); q.stage = 'done'; q.draft = ''; G().save(); G().snd.good(); side(i); tell(K.reply, 'happy'); };
    const nx = e.querySelector('[data-next]'); if (nx) nx.onclick = () => { G().snd.tap(); if (i < 2) return show(i + 1); G().snd.big(); Town.show(); };
  }
  function menu() { // 三块都拼好以后再来
    const e = $('.side'); e.innerHTML = `<header class="ch"><span class="no">拼</span><div><h2>拼图工坊</h2><small>点一块，看看当时怎么拼的</small></div></header><div class="cb"><div class="shops">${SETS.map((K, i) => `<button data-i="${i}">${mini(i)}<span>${K.title}</span></button>`).join('')}</div></div>`;
    e.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { G().snd.tap(); const i = +b.dataset.i; draw(i); tell(SETS[i].reply, 'happy'); const c = e.querySelector('.cb'); c.querySelectorAll('.yes,.sumline').forEach(x => x.remove()); c.insertAdjacentHTML('beforeend', `${found(i)}<p class="sumline">${SETS[i].sum}</p>`); });
  }
  const mini = i => { const K = SETS[i], q = item(i); if (q.edge == null) return ''; const p = [...K.base, ...put(K, q.x, q.y, q.r)], x = p.map(v => v[0]), y = p.map(v => v[1]), a = Math.min(...x) - .5, b = Math.min(...y) - .5; return `<svg class="pmini" viewBox="${a} ${b} ${Math.max(...x) - a + .5} ${Math.max(...y) - b + .5}" role="img" aria-label="拼成的样子" style="max-height:78px"><polygon points="${pts(K.base)}" fill="#54c4ea88" stroke="#64ffcc" stroke-width=".12"/><polygon points="${pts(put(K, q.x, q.y, q.r))}" fill="#ffb51588" stroke="#ffd15c" stroke-width=".12"/></svg>`; };
  function show(i) { S().at = i; G().save(); const K = SETS[i], q = item(i); draw(i); side(i); tell(q.stage === 'play' ? (K.turn ? '两块一样，怎么拼才严丝合缝？' : '剪下的这个角，能拼到哪里去？') : q.stage === 'say' ? `拼成${K.made}啦！` : K.reply, q.stage === 'play' ? 'puzzle' : 'happy'); }
  function open() {
    const s = G().state; s.place = 'puzzle'; G().save(); on = true; document.body.classList.add('inshop'); root.className = 'on'; root.style.backgroundImage = `url(${Scene.src('shop', 'table')})`; G().layout(); G().bar();
    if (progress() >= 1) { draw(0); menu(); tell('三块都拼好啦，想看哪一块？', 'happy'); } else { let i = S().at; if (item(i).stage === 'done') i = S().items.findIndex(q => q.stage !== 'done'); show(i); }
  }
  function hide() { on = false; root.className = ''; document.body.classList.remove('inshop'); }

  // ---------- 老师查看 ----------
  const brief = () => { const p = G().state.puzzle; if (!p) return '还没开始'; const n = p.items.filter(q => q.stage === 'done').length; return n === 3 ? (p.items.some(q => q.log.length) ? '三块都拼好了，也讲了发现' : '已经修好，没有过程记录') : `拼好 ${p.items.filter(q => q.edge != null).length} 块，讲了 ${n} 块`; };
  const review = () => SETS.map((K, i) => `<h3>${i + 1} ${K.title}</h3>${one(i)}`).join('');
  function one(i) { const K = SETS[i], q = G().state.puzzle.items[i], j = q.log.find(e => e.type === 'join'); return `<ol class="line">${j ? `<li class="ok" data-t="${j.at}"><b>拼成了</b><div>${K.made}${K.turn ? `，转了 ${j.turns} 次` : ''}，${j.tries ? `试了 ${j.tries + 1} 次才对上` : '一次就对上'}<br>${mini(i)}</div></li>` : `<li><b>${q.stage === 'done' ? '已经修好，没有过程记录' : '还没拼好'}</b><div></div></li>`}${q.log.filter(e => e.type === 'say').map(e => `<li class="r" data-t="${e.at}"><b>${K.say}</b><div><q>${esc(e.why)}</q></div></li>`).join('')}</ol>`; }
  function look(id) { // 教师端点回来：看拼好的样子和当时的话
    const i = SETS.findIndex(K => K.id === id); if (i < 0) return; const K = SETS[i]; on = true; Scene.stop(); document.body.classList.add('inshop'); root.className = 'on'; root.style.backgroundImage = `url(${Scene.src('shop', 'table')})`; G().layout(); draw(i); tell(K.reply, 'happy');
    $('.side').innerHTML = `<header class="ch"><span class="no">${i + 1}</span><div><h2>${K.title}</h2><small>拼图工坊</small></div></header><div class="cb"><p class="ask">${K.ask}</p>${one(i)}<p class="sumline">${K.sum}</p></div>`;
  }
  return { look, open, hide, progress, brief, review, SETS, goals, join, put, get on() { return on; } };
})();
window.Workshop = Workshop;
