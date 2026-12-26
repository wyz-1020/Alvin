// 另外四处的共用流程：听艾文说 → 写想法 → 施工看后果 → 一条提示 → 修改写理由 → 场景变好。去掉 garden-lite*.js 的引用就全部关掉。
const Lite = (() => {
  const ALL = window.LITE_PLACES.filter(p => p.on), BY = Object.fromEntries(ALL.map(p => [p.id, p])), ART = window.LiteArt, G = () => window.Garden, K = () => G().kit, esc = s => K().esc(s);
  const css = document.createElement('style'); css.textContent = `
#lite{position:fixed;inset:0;z-index:19;visibility:hidden;opacity:0;transition:opacity .3s;background:#cbb98d;overflow:hidden}#lite.on{visibility:visible;opacity:1}.inlite #pins,.inlite #say,.inlite #hud,.inlite .medals,.inlite .rule{display:none!important}
#lite .world{position:absolute}#lite .bg{position:absolute;inset:0;width:100%;height:100%;transition:opacity 1.5s ease-in-out;opacity:0}#lite .bg.see{opacity:1}#lite.now .bg{transition:none}#lite .lights{position:absolute;inset:0;opacity:0;transition:opacity 1.2s 1s}#lite .lights.see{opacity:1}#lite .lights i{position:absolute;width:9%;aspect-ratio:1;margin:-4.5% 0 0 -4.5%;border-radius:50%;background:radial-gradient(circle,#fff3b0cc,#ffd15c55 35%,transparent 68%);animation:ltglow 1.6s 8 alternate ease-in-out}@keyframes ltglow{from{opacity:.15;transform:scale(.7)}}
#lite .half{-webkit-mask-image:var(--cut);mask-image:var(--cut)}
#lite .desk{position:absolute;left:22px;top:74px;right:calc(var(--card,400px) + 32px);bottom:152px;display:grid;place-items:center;pointer-events:none}#lite .board{width:min(100%,calc((100vh - 290px)*1.62));background:var(--navy);border:7px solid #f3ead6;outline:4px solid var(--teal);outline-offset:-1px;border-radius:30px;box-shadow:0 10px 0 #00000022,0 18px 34px #2a231466;overflow:hidden;pointer-events:auto;transition:transform .5s cubic-bezier(.3,1.3,.5,1),opacity .35s}#lite.look .board{transform:translateY(60px) scale(.8);opacity:0;pointer-events:none}
#lite .board>p{color:#eafff7;font-weight:900;font-size:18px;text-align:center;padding:9px 14px 0;min-height:36px}#lite .board>p i{font-style:normal;color:#a9d8cc;font-weight:500;margin-right:10px}
.lt{width:100%;height:auto;display:block}.lt text{font-weight:900;font-size:4.4px;fill:#fff;text-anchor:middle;paint-order:stroke;stroke:#152038;stroke-width:1.3px;stroke-linejoin:round;pointer-events:none}.lt .sm{font-size:3.3px}.lt .md{font-size:3.8px}.lt text.bad{fill:#ffc2b3}.lt text.hot{fill:#ffd15c;font-size:5.4px}
.lt .soil{fill:#a5794a;stroke:#fff8;stroke-width:.6}.lt .soil.night{fill:#33456b}.lt .soil.rust{fill:#8c6a5a}.lt .soil.sand{fill:#d9bd84}.lt .site{fill:none;stroke:#fff;stroke-width:.8;stroke-dasharray:2.4 1.6}.lt .ht{fill:none;stroke:#fff;stroke-width:.65;stroke-dasharray:1.8 1.4}.lt .sq{stroke-dasharray:none}
.lt .wood{fill:#e0a45c;stroke:#8a5a24;stroke-width:.4}.lt .wood.b{fill:#efbb78}.lt .overs,.lt .over{fill:url(#lt-over);stroke:#fff;stroke-width:.5}.lt .sheet{fill:#cfdbe8;stroke:#7c8fa6;stroke-width:.4}.lt .sheet.b{fill:#e6eef6}.lt .nose{fill:#ffb515;stroke:#a86a00}.lt .canvas{fill:#fff6e2;stroke:#c9a66a;stroke-width:.6}
.lt .room{fill:#6b5a49;stroke:#fff;stroke-width:.9}.lt .room.gap{fill:#e8553c}.lt .wall{fill:none;stroke:#fff;stroke-width:.9}.lt .tile{stroke:#fff;stroke-width:.35;stroke-linejoin:round}.lt .cell{stroke:#fff;stroke-width:.4;opacity:.55}.lt .hole{fill:#e8553cd0;stroke:#ffb3a1;stroke-width:.4}.lt .badring{fill:none;stroke:#ff6a4d;stroke-width:1.4;stroke-dasharray:3 2}
.lt .ghost{fill:#ffd15c22;stroke:#ffd15c;stroke-width:.9;stroke-dasharray:2.2 1.5}.lt .box{fill:#ffd15c55;stroke-width:1.6;stroke-dasharray:none}.lt .hotline{stroke:#ffd15c;stroke-width:1.7}.lt .hotfill{fill:#ffd15c66;stroke:#ffd15c;stroke-width:.8}
.live .pp{animation:ltpop .34s both;transform-box:fill-box;transform-origin:50% 60%}@keyframes ltpop{from{opacity:0;transform:scale(.2)}60%{opacity:1;transform:scale(1.14)}}.live .late,.live .tip{animation:ltin .4s both}.live .late{animation-delay:2.1s}.live .late.quick{animation-delay:.9s}@keyframes ltin{from{opacity:0}}
.live .drop{animation:ltdrop .5s 1.75s both cubic-bezier(.3,1.4,.6,1)}@keyframes ltdrop{from{opacity:0;transform:translateY(-34px)}}.live .tip2{animation:lttip .5s 2.3s 3 both}@keyframes lttip{25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}.live .spin{animation:ltspin 1.4s 2.2s both ease-in-out}@keyframes ltspin{50%{transform:rotate(40deg)}}
.lt .flap{transform:rotate(var(--a))}.live .flap{animation:ltflap 1.3s 1.7s both}@keyframes ltflap{from{opacity:0;transform:rotate(0)}40%{opacity:1;transform:rotate(calc(var(--a)*1.9))}70%{transform:rotate(calc(var(--a)*.5))}}.live .unroll{animation:ltroll 1.7s both ease-in-out}.live .l8{animation:ltin .5s 1.7s both}@keyframes ltroll{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}}
.live .hoist{animation:lthoist 1.7s both ease-out;transform-box:fill-box;transform-origin:0 100%}@keyframes lthoist{from{transform:scaleY(0)}}.lt .away{transform:translateX(12px)}.live .away{animation:ltaway 1.6s 1.9s both ease-in-out}@keyframes ltaway{from{transform:none}}.lt .pulse{animation:pulse 1.2s 5}
#lite .pal{position:absolute;left:26px;bottom:12px;display:flex;align-items:center;gap:14px}#lite .pal img{height:min(138px,16vh);filter:drop-shadow(0 8px 5px #3a220a66)}#lite .pal div{background:#fff;border-radius:18px;padding:12px 50px 12px 18px;font-weight:900;font-size:19px;line-height:1.4;max-width:min(430px,38vw);box-shadow:0 6px 18px #3a220a40;position:relative}#lite .pal p{text-wrap:balance}#lite .pal div::before{content:"";position:absolute;left:-12px;top:50%;margin-top:-9px;border:9px solid transparent;border-right:14px solid #fff;border-left:0}
#lite .side{position:absolute;right:10px;top:72px;width:var(--card,400px);max-height:calc(100% - 86px);background:var(--cream);border-radius:var(--r);box-shadow:0 5px 0 #d9c596,0 16px 36px #2a231455;display:flex;flex-direction:column;overflow:hidden;transition:transform .32s cubic-bezier(.2,.9,.3,1.1)}#lite.away .side,#lite.work .side{transform:translateX(calc(100% + 30px))}#lite .steps{display:flex;gap:8px}#lite .steps i{flex:1;height:10px;border-radius:5px;background:#eadcbd}#lite .steps .ok{background:#6fb53c}#lite .steps .now{background:var(--amber)}
.pick4{display:grid;grid-template-columns:1fr 1fr;gap:9px}.pick4 button{display:flex;align-items:center;gap:8px;min-height:54px;background:#fff;border-radius:16px;box-shadow:0 3px 0 #dccba0;font-weight:900;padding:5px 12px}.pick4 svg{width:36px;height:36px;flex:none}.pick4 .on{background:var(--teal);color:#fff;box-shadow:0 3px 0 var(--deep)}
.ltmini{display:block;width:100%;max-width:270px;background:var(--navy);border-radius:12px;margin-top:6px;overflow:hidden;padding:4px}.ltmini text{font-size:6px;stroke-width:1.6px}.ltmini .sm,.ltmini .md{font-size:5px}
@media(max-width:759px){#lite .desk{left:8px;right:8px;top:66px;bottom:52vh}#lite .side{left:8px;right:8px;width:auto;top:auto;bottom:8px;max-height:48vh}#lite .pal{display:none}}`; document.head.append(css);
  document.body.insertAdjacentHTML('beforeend', ART.DEFS);
  const root = document.createElement('section'); root.id = 'lite'; root.innerHTML = `<div class="world"><canvas class="bg old"></canvas><canvas class="bg half"></canvas><canvas class="bg full"></canvas><div class="lights"></div></div><div class="desk"><div class="board"><p></p><div class="fig"></div></div></div><div class="pal"><img alt="艾文"><div><p role="status"></p><button class="ear" aria-label="读给我听"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5-.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/></svg></button></div></div><aside class="side" aria-live="polite"></aside>`; document.body.insertBefore(root, document.getElementById('bar'));
  const $ = s => root.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- 记录：和花园同样的类型，只追加 ----------
  const blank = p => ({ items: p.items.map(() => ({ stage: 'new', hints: 0, log: [], draft: {} })) });
  const peek = id => (G().state.lite || {})[id], S = id => { const s = G().state; if (!s.lite) s.lite = {}; if (!s.lite[id]) s.lite[id] = blank(BY[id]); return s.lite[id]; };
  const progress = id => { const p = peek(id); return p ? p.items.filter(q => q.stage === 'done').length / p.items.length : 0; };
  const rec = (q, type, data) => { q.log.push({ type, at: Date.now(), ...data }); G().save(); };
  const same = (t, v) => v === t.answer, builds = q => q.log.filter(e => e.type === 'build');
  const result = (t, v) => same(t, v) ? t.right || '' : v === t.alvin.value ? t.scene : t.full ? t.full(v) : v < t.answer ? t.few : t.many;
  let at = null, no = 0, on = false, run = 0, line = '';

  // ---------- 画面 ----------
  const W = 1920, H = 1200, pics = {}, has = n => (window.GARDEN_SPRITES.lite || {})[n]; let shown = null;
  const load = p => ['before', 'after'].map(k => { const n = `${p.art}-${k}`; if (!has(n)) return Promise.resolve(null); return pics[n] = pics[n] || (async () => { const i = new Image(); i.src = Scene.src('lite', n); await i.decode(); return i; })(); });
  function fit() { const w = Math.max(innerWidth, innerHeight * W / H), h = w * H / W, e = $('.world').style; e.width = w + 'px'; e.height = h + 'px'; e.left = 0; e.top = (innerHeight - h) / 2 + 'px'; } // 靠左放，右边留给题卡
  async function paint(id) {
    const p = BY[id], [old, neu] = await Promise.all(load(p)); if (at !== id || shown === id) return; shown = id; const z = Town.zone(id), town = (c, n) => { const k = 3.3, { im } = Scene.spr(n); c.drawImage(im, W * .34 - z.at[0] * k, H * .5 - z.at[1] * k, 1920 * k, 1488 * k); };
    $('.world').style.setProperty('--cut', `linear-gradient(${p.cut[0]}deg,#000 ${p.cut[1] - (p.cut[2] || 1.6)}%,transparent ${p.cut[1] + (p.cut[2] || 1.6)}%)`);
    for (const [e, im, t] of [['.old', old, 'town_ruin'], ['.half', neu, 'town_new'], ['.full', neu, 'town_new']]) { const cv = $(e), c = cv.getContext('2d'); cv.width = W; cv.height = H; if (e === '.old' && im) c.filter = 'saturate(.4) sepia(.42) brightness(.9)'; im ? c.drawImage(im, 0, 0, W, H) : town(c, t); c.filter = 'none'; if (e === '.old' && im) { c.globalCompositeOperation = 'multiply'; c.fillStyle = '#e8d6b0'; c.fillRect(0, 0, W, H); } } // 修之前整体灰黄，修好哪一半，哪一半恢复颜色
    $('.old').classList.add('see');
  }
  const scene = (p, snap) => { root.classList.toggle('now', !!snap); $('.half').classList.toggle('see', p >= .5); $('.full').classList.toggle('see', p >= 1); $('.lights').classList.toggle('see', p >= 1); $('.lights').innerHTML = p >= 1 ? (BY[at].lights || []).map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${i * .23}s"></i>`).join('') : ''; if (snap) { void root.offsetWidth; root.classList.remove('now'); } };
  const tell = (t, m) => { line = t; $('.pal p').innerHTML = G().talk(t); $('.pal img').src = Scene.src('alvin', m || 'alvin'); };
  const board = (t, v, o = {}, cap = '') => { $('.board>p').innerHTML = cap; $('.fig').innerHTML = ART.draw(t.id, v, o); };
  $('.ear').onclick = () => K().speak(line);
  addEventListener('resize', () => on && fit());
  function party() { const f = document.getElementById('float'), w = innerWidth - $('.side').offsetWidth; for (let i = 0; i < 34; i++) { const d = document.createElement('i'), a = i / 34 * 6.28, v = 150 + (i % 5) * 60; d.style.cssText = `left:${w / 2}px;top:${innerHeight * .45}px;--x:${Math.cos(a) * v}px;--y:${Math.sin(a) * v}px;background:${['#ffb515', '#64ffcc', '#ff866b', '#fff'][i % 4]};animation-duration:1s`; f.append(d); setTimeout(() => d.remove(), 1050); } }

  // ---------- 右边的卡片 ----------
  const head = (p, i) => `<header class="ch"><span class="no">${i + 1}</span><div><h2>${p.items[i].title}</h2><small>${p.topic}</small></div></header>`;
  const steps = p => `<div class="steps">${p.items.map((_, k) => `<i class="${S(p.id).items[k].stage === 'done' ? 'ok' : k === no ? 'now' : ''}"></i>`).join('')}</div>`;
  const sum = t => t.solution.split(/(?<=，)/).map(x => `<span class="nb">${x}</span>`).join('');
  const show = (t, v) => typeof v === 'string' ? v : `${v} ${t.unit}`;
  function figure(live) { // 图纸跟着进度走
    const t = BY[at].items[no], q = S(at).items[no], l = builds(q).at(-1), hint = !!q.hints; board(t, l ? l.value : null, { hint, live, pick: hint && t.pick && q.stage === 'try' ? q.draft.n || '' : undefined }, l ? `<i>${q.stage === 'done' ? '修好了' : t.pick ? '照这样铺的' : '照这个数做的'}</i>${t.did(l.value)}` : t.pick ? '<i>施工图</i>四种砖，选一种铺地' : `<i>施工图</i>${t.title}`);
  }
  function card() {
    const p = BY[at], t = p.items[no], q = S(at).items[no], d = q.draft, e = $('.side'), k = K(); let body = '', foot = '';
    if(TownTalk.isActive(q)){
      return TownTalk.mount({e,key:p.id+'.'+t.id,q,head:head(p,no),top:steps(p),nextLabel:no===0?'修下一处':'回小镇看看',
        next:()=>{if(no<p.items.length-1){no++;start()}else Town.show()},
        speak:(r,retry,opening)=>tell(r===2?retry||opening:retry?'这一步我还没听懂，能再教我一次吗？':r===1?'请教教我怎么做吧！':'再换道题试一试吧！','puzzle'),
        onHelp:()=>{q.hints=1;figure(false)},done:()=>work(t,q,t.answer,true)})
    }
    const ask = t.pick ? `<div class="pick4">${t.pick.map(n => `<button type="button" data-p="${n}" class="${d.n === n ? 'on' : ''}" aria-pressed="${d.n === n}">${ART.icon(n)}${n}</button>`).join('')}</div>` : k.numPad(t.unit, d.n || '');
    if (q.stage === 'new') {
      body = `<div class="quote">${G().face('puzzle')}<p>“${k.nb(t.alvin.say)}”</p></div><h3>艾文说得对吗？</h3><div class="pick2"><button data-j="yes" class="${d.j === 'yes' ? 'on' : ''}">${t.pick ? '对，都能铺满' : `<span class="nb">对，就用</span> <span class="nb">${show(t, t.alvin.value)}</span>`}</button><button data-j="no" class="${d.j === 'no' ? 'on' : ''}">不对，我来${t.pick ? '选' : '算'}</button></div>
        ${d.j ? `${d.j === 'no' ? `<h3>${t.q}</h3>${ask}` : ''}<label class="note"><span>先说说或写下你的想法</span><textarea id="why" rows="2" maxlength="120" placeholder="我是这样想的……">${esc(d.why || '')}</textarea></label>${k.words(t)}` : ''}`; if (d.j) foot = '<button class="go" data-go>开工</button>';
    } else if (q.stage === 'try') {
      const l = builds(q).at(-1); body = `<div class="oops"><b>${t.did(l.value)}</b><p>${k.nb(result(t, l.value))}</p></div>${q.hints ? `<ol class="hints"><li class="now">${t.hint}</li></ol>` : '<button class="help" data-help><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V16h5.4v-.2c0-.8.3-1.5.9-2A6 6 0 0 0 12 3Z"/></svg>求助，给一条提示</button>'}
        <h3>${t.pick ? t.q : '改成多少？'}</h3>${ask}<label class="note"><span>我改了什么，为什么</span><textarea id="why" rows="2" maxlength="160" placeholder="刚才……，现在……">${esc(d.why || '')}</textarea></label>${k.words(t)}`; foot = '<button class="go" data-go>重新施工</button>';
    } else { body = `<div class="yes"><b>${show(t, t.answer)}${t.pick ? '' : '，正好！'}</b><p>${sum(t)}</p></div>${story(t, q)}`; foot = `<button class="go" data-next>${no < p.items.length - 1 ? '修下一处' : '回小镇看看'}</button>`; }
    e.innerHTML = head(p, no) + `<div class="cb">${steps(p)}${q.stage === 'done' ? '' : `<p class="ask">${k.nb(t.ask)}</p>`}${body}</div>${foot ? `<div class="cf">${foot}</div>` : ''}`; wire(t, q, e);
  }
  function wire(t, q, e) {
    const k = K(), d = q.draft, box = e.querySelector('#why'), go = e.querySelector('[data-go]'), nx = e.querySelector('[data-next]'), redo = () => { const c = e.querySelector('.cb'), top = c.scrollTop; card(); e.querySelector('.cb').scrollTop = top; };
    k.wirePad(e, v => { d.n = v; k.soon(); }); if (box) { box.oninput = () => { d.why = box.value; k.soon(); }; k.wireWords(e, box); TownVoice.bind(box, d); }
    e.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { G().snd.tap(); d.j = b.dataset.j; if (d.j === 'yes') d.n = ''; G().save(); card(); const c = e.querySelector('.cb'); c.scrollTo({ top: c.scrollHeight, behavior: 'smooth' }); });
    e.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { G().snd.tap(); d.n = b.dataset.p; G().save(); redo(); if (q.stage === 'try' && q.hints) figure(true); });
    const h = e.querySelector('[data-help]'); if (h) h.onclick = () => { G().snd.tap(); q.hints = 1; rec(q, 'hint', { n: 1, text: t.hint }); card(); figure(false); $('.fig .tip')?.animate([{ opacity: 0 }, { opacity: 1 }], 500); tell(t.hint, 'alvin'); };
    if (nx) nx.onclick = () => { G().snd.tap(); if (no < BY[at].items.length - 1) { no++; return start(); } Town.show(); };
    if (!go) return; const need = (el, m) => { G().toast(m); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); el.classList.remove('miss'); void el.offsetWidth; el.classList.add('miss'); };
    go.onclick = () => {
      const why = box.value.trim(), agree = q.stage === 'new' && d.j === 'yes', v = agree ? t.alvin.value : t.pick ? d.n || null : k.val(d.n || ''), field = e.querySelector(t.pick ? '.pick4' : '.num'), last = builds(q).at(-1);
      if (v == null || v <= 0) return need(field, t.pick ? '先选一种砖' : '先填一个数'); if (t.whole && v % 1) return need(field, `${t.unit}数要填整数`);
      if (last && last.value === v) return need(field, t.pick ? '这种刚才试过了，换一种想想' : '这个数刚才试过了，换一个想想');
      if (why.length < (q.stage === 'new' ? 2 : 4)) return need(box, q.stage === 'new' ? '先写一点你的想法，再开工' : '写一写你为什么这样改');
      if (q.stage === 'new') rec(q, 'first', { agree, value: v, why, ...TownVoice.stamp(box) }); else rec(q, 'revise', { from: last.value, value: v, why, hints: q.hints, ...TownVoice.stamp(box) }); work(t, q, v);
    };
  }

  // ---------- 施工 ----------
  async function work(t, q, v, animation=false) {
    const ok = same(t, v), p = BY[at], me = ++run, live = () => on && me === run; q.draft = {}; q.stage = ok ? 'done' : 'try'; rec(q, 'build', { value: v, ok, scene: result(t, v) || p.after[no], animation });
    root.classList.add('work'); G().snd.tap(); tell('艾文施工中，看好啦！', 'alvin'); await wait(320); if (!live()) return; board(t, v, { live: true }, `<i>艾文施工中</i>${t.did(v)}`); for (let i = 0; i < 9; i++) setTimeout(() => live() && G().snd.drop(i), i * 190); await wait(2700); if (!live()) return;
    if (!ok) { G().snd.oops(); tell(result(t, v), 'puzzle'); await wait(1500); if (!live()) return; root.classList.remove('work'); card(); figure(false); return; }
    G().snd.good(); tell(t.right || `${show(t, v)}，正好！`, 'happy'); await wait(1500); if (!live()) return; root.classList.add('look'); await wait(420); if (!live()) return; scene(progress(at)); party(); if (progress(at) >= 1) G().snd.big(); tell(`${p.after[no]}！`, 'happy'); await wait(2300); if (!live()) return; tell(t.learn, 'happy'); root.classList.remove('work'); card();
  }
  function start(intro) { // 摆好当前这一题
    const t = BY[at].items[no], q = S(at).items[no], l = builds(q).at(-1); run++; root.classList.remove('work'); scene(progress(at), true); root.classList.toggle('look', q.stage === 'done'); card(); if (q.stage !== 'done') figure(false);
    if(TownTalk.isActive(q)){if(q.stage==='done')tell(t.learn,'happy');return}
    tell(q.stage === 'new' ? t.alvin.say : q.stage === 'try' ? (q.hints ? t.hint : result(t, l.value)) : t.learn, q.stage === 'done' ? 'happy' : 'puzzle');
    if (intro && q.stage === 'new') { const me = run; root.classList.add('look', 'away'); tell(no ? t.alvin.say : `看，${BY[at].before}！我们来修吧！`, 'puzzle'); setTimeout(() => { if (!on || me !== run) return; root.classList.remove('look', 'away'); tell(t.alvin.say, 'puzzle'); }, 1900); }
  }
  function visit() { // 修好以后再来
    const p = BY[at], e = $('.side'); run++; root.classList.remove('work', 'away'); root.classList.add('look'); scene(1, true); tell(`${p.after[1]}！`, 'happy');
    e.innerHTML = `<header class="ch"><span class="no">好</span><div><h2>${p.name}</h2><small>点一处，看看当时怎么想的</small></div></header><div class="cb"><ul class="sum7">${p.items.map((t, i) => `<li><button data-i="${i}"><b>${i + 1} ${t.title}</b><span>${brief1(t, S(at).items[i])}</span></button></li>`).join('')}</ul></div><div class="cf"><button class="go" data-back>回小镇</button></div>`;
    e.querySelector('[data-back]').onclick = () => { G().snd.tap(); Town.show(); }; e.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { G().snd.tap(); no = +b.dataset.i; const t = p.items[no], q = S(at).items[no]; e.innerHTML = `<header class="ch"><span class="no">${no + 1}</span><div><h2>${t.title}</h2><small>${p.topic}</small></div><button class="x" data-x aria-label="回到${p.name}">×</button></header><div class="cb"><p class="ask">${K().nb(t.ask)}</p><div class="yes"><b>${show(t, t.answer)}</b><p>${sum(t)}</p></div>${story(t, q)}</div>`; root.classList.remove('look'); board(t, t.answer, {}, `<i>修好了</i>${t.did(t.answer)}`); tell(t.learn, 'happy'); e.querySelector('[data-x]').onclick = () => { G().snd.tap(); visit(); }; });
  }
  function open(id) {
    if (!BY[id]) return false; at = id; on = true; Scene.stop(); const s = G().state; s.place = 'lite:' + id; S(id); G().save(); document.body.classList.add('inlite'); root.className = 'on now'; fit(); if (shown !== id) { shown = null; $('.old').classList.remove('see'); } paint(id); G().layout(); G().bar();
    if (progress(id) >= 1) visit(); else { no = S(id).items.findIndex(q => q.stage !== 'done'); start(true); } return true;
  }
  function hide() { on = false; run++; root.className = ''; document.body.classList.remove('inlite'); }

  // ---------- 过程：孩子和老师都看这一份 ----------
  const clock = t => new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
  function story(t, q, tea) {
    if (TownTalk.turns(q).length) return TownTalk.history(q);
    if (!q.log.length) return '<p class="none">这里还没有记录。</p>'; const row = (c, k, b, x, e) => `<li class="${c}" data-t="${e.at}"><b>${k}</b><div>${b}${x ? `<q>${esc(x)}</q>` : ''}</div>${tea ? `<time>${clock(e.at)}</time>` : ''}</li>`;
    return `<ol class="line">${q.log.map(e => e.type === 'first' ? row('a', '最初的判断', `${e.agree ? '同意艾文，' : '没有照艾文说的，'}${t.pick ? (e.agree ? '觉得' : '选了') : '写了 '}<strong>${show(t, e.value)}</strong>`, e.why, e) : e.type === 'build' ? row(e.ok ? 'ok' : 'bad', '施工', `${t.did(e.value)}。${e.scene}${/[。！]$/.test(e.scene) ? '' : '。'}${tea ? `<span class="ltmini">${ART.draw(t.id, e.value)}</span>${!e.ok && e.value === t.alvin.value ? `<i>可能是${t.why}</i>` : ''}` : ''}`, '', e) : e.type === 'hint' ? row('h', '求助', e.text, '', e) : e.type === 'revise' ? row('r', '修改', `${show(t, e.from)} 改成 <strong>${show(t, e.value)}</strong>`, e.why, e) : '').join('')}</ol>`;
  }
  const brief1 = (t, q) => { if(TownTalk.turns(q).length)return '已讲解 '+TownTalk.turns(q).length+' / 3 轮'; const f = q.log.find(e => e.type === 'first'), n = builds(q).length; if (!f) return '还没开始'; return [t.pick ? (f.agree ? '先觉得都能铺满' : `先选${f.value}`) : `先写 ${show(t, f.value)}`, n > 1 ? `改了 ${n - 1} 次` : same(t, f.value) ? '一次做对' : '', q.hints ? '看了提示' : '没有求助', q.stage === 'done' ? '' : '还没修好'].filter(Boolean).map((x, i, l) => `<span class="nb">${x}${i < l.length - 1 ? '，' : ''}</span>`).join(''); };
  const brief = id => { const p = peek(id); return !p || !p.items.some(q => q.log.length) ? '' : BY[id].items.map((t, i) => p.items[i].log.length ? `${t.title}：${brief1(t, p.items[i])}` : `${t.title}：还没开始`).join('<br>'); };
  const review = id => `<p class="cut">${BY[id].topic}</p>` + BY[id].items.map((t, i) => { const q = (peek(id) || blank(BY[id])).items[i]; return `<h3>${i + 1} ${t.title}</h3><p class="ask">${K().nb(t.ask)}</p>${story(t, q, true)}<details><summary>参考算法</summary><p>${t.solution}</p></details>`; }).join('');
  function look(id, task, when, type) { // 教师端点回来：背景和图纸回到那一刻，不改孩子的存档
    const p = BY[id], all = p && peek(id), i = p ? p.items.findIndex(t => t.id === task) : -1; if (!all || i < 0) return false; const t = p.items[i], q = all.items[i], k = q.log.findIndex(e => e.at === when && e.type === (type === 'reason' ? 'revise' : type)), e = q.log[k]; if (!e) return false;
    at = id; no = i; on = true; run++; Scene.stop(); document.body.classList.add('inlite'); root.className = 'on now'; fit(); paint(id); G().layout(); const last = e.type === 'build' ? e : builds({ log: q.log.slice(0, k) }).at(-1), done = p.items.filter((_, j) => all.items[j].log.some((x, n) => x.type === 'build' && x.ok && (j === i ? n <= k : x.at < when))).length;
    scene(done / p.items.length, true); board(t, last ? last.value : null, { hint: q.log.slice(0, k + 1).some(x => x.type === 'hint'), live: e.type === 'build' }, last ? `<i>${last.ok ? '修好了' : t.pick ? '照这样铺的' : '照这个数做的'}</i>${t.did(last.value)}` : `<i>施工图</i>${t.title}`);
    tell(e.type === 'hint' ? e.text : last ? (last.ok ? t.learn : last.scene) : t.alvin.say, last && last.ok ? 'happy' : 'puzzle');
    $('.side').innerHTML = `<header class="ch"><span class="no">${i + 1}</span><div><h2>${t.title}</h2><small>${p.name}</small></div></header><div class="cb"><p class="ask">${K().nb(t.ask)}</p>${story(t, q, true)}<details><summary>参考算法</summary><p>${t.solution}</p></details></div>`; return true;
  }
  return { look, places: ALL, warm: id => load(BY[id]), open, hide, progress, brief, review, peek, get on() { return on; }, get at() { return at; }, name: id => BY[id] ? BY[id].name : '' };
})();
window.Lite = Lite;
