// 测量花园：听想法 → 写初想 → 施工 → 求助与修改 → 合成并摆进花园 → 小题
(async () => {
  const T = window.GARDEN_TASKS, TASKS = T.tasks, BY = Object.fromEntries(TASKS.map(t => [t.id, t])), DEMO = window.GARDEN_DEMO, KEY = DEMO ? 'alvin-garden-demo' : 'alvin-garden-v2', OLD = DEMO ? [] : ['alvin-garden-v1'];
  const NO = '①②③④⑤⑥⑦', $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const nb = s => esc(s).replace(/[\d.]+ (平方米|平方分米|分米|米|块|株|枚)[，。！？；：、]*/g, m => `<span class="nb">${m}</span>`); // 数和单位不拆行
  const talk = t => String(t ?? '').split(/(?<=[，。！？；：])(?![”」])/).map(c => c.length < 15 ? `<span class="nb">${esc(c)}</span>` : nb(c)).join(''); // 说话按半句换行
  const RULED = '打开方格尺看图形', JOINED = '把角剪下来拼成了长方形';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const DECO0 = { fence: [-.55, 3], path: [5.6, 5.45], lawn: [1.9, .55], flowerbed: [10.4, .5], pond: [.35, 5.6], pavilion: [10.8, 7.3], sea: [3.9, 9.2] };

  // ---------- 记录：只追加，不改写 ----------
  const blank = () => ({ v: 2, place: 'town', met: false, open: null, sound: true, ruler: { on: false, uses: [] }, spots: Object.fromEntries(TASKS.map(t => [t.id, { stage: 'new', log: [], hints: 0, deco: null, cut: null, draft: {} }])), ...(DEMO ? JSON.parse(JSON.stringify(DEMO)) : {}) });
  let s = blank(), storeOK = true;
  const player=window.CampusPlayer
  if(player){
    const restored=await player.load()
    if(restored)s=restored
    document.body.classList.add('cpActive')
  }else try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 2) { s = { ...s, ...o, spots: { ...s.spots, ...o.spots } }; } } catch { /* 记录读不出来时从头开始 */ }
  let soonT = 0; const save = () => { clearTimeout(soonT); soonT = 0; if(player)player.save(s);else try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { if (storeOK) toast('这台设备存不下记录，先别关掉页面'); storeOK = false; } if (window.AlvinRecords && window.Garden) AlvinRecords.check(); };
  const soon = () => { clearTimeout(soonT); soonT = setTimeout(save, 400); }, flush = () => { if (soonT) save(); }; addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush()); // 打字时等手停下再存，离开页面时补存
  const rec = (id, type, data) => { s.spots[id].log.push({ type, at: Date.now(), ...data }); save(); };
  const first = id => s.spots[id].log.find(e => e.type === 'first');
  const builds = id => s.spots[id].log.filter(e => e.type === 'build');
  const fixed = id => ['test', 'done'].includes(s.spots[id].stage);
  const passed = id => s.spots[id].log.some(e => e.type === 'transfer' && e.ok);
  const locked = id => BY[id].requires.filter(r => !fixed(r));
  const fixedCount = () => TASKS.filter(t => fixed(t.id)).length;
  let teacher = false, back = null, busy = false, view = null, past = false; // view: 当前打开的地方；past: 从教师端点回来看某一刻

  // ---------- 声音 ----------
  let ac; const tone = (f, d = .12, type = 'sine', v = .12, at = 0, to) => { if (!s.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); } catch { /* 没有声音也能玩 */ } };
  const snd = { tap: () => tone(520, .07, 'triangle', .1), drop: i => tone(230 + (i % 9) * 24, .07, 'triangle', .07, 0, 150), merge: k => { tone(440 + k * 160, .16, 'triangle', .16, 0, 880 + k * 200); tone(880 + k * 220, .2, 'sine', .1, .07); }, good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .26, 'triangle', .13, i * .09)), oops: () => { tone(330, .18, 'sine', .13, 0, 240); tone(240, .26, 'sine', .12, .16, 170); }, big: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .5, 'triangle', .12, i * .12)) };
  let tk = 0; Scene.onTick = (id, n) => { const t = performance.now(); if (t - tk > 55) { tk = t; snd.drop(n); } };
  function speak(text) { try { const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('zh') && v.localService); if (!v) return toast('这台设备没有中文朗读'); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/−/g, '减').replace(/×/g, '乘').replace(/÷/g, '除以').replace(/=/g, '等于')); u.voice = v; u.rate = .95; speechSynthesis.speak(u); } catch { /* 忽略 */ } }

  // ---------- 小组件 ----------
  const face = m => `<img alt="" src="${Scene.src('alvin', m)}">`;
  const pic = n => Scene.src('farm', n);
  const icon = t => pic({ lawn: 'lawn0', pond: 'pond0', sea: 'sea0' }[t.id] || `ic${t.no}2`);
  let toastT; function toast(m) { const e = $('#toast'); e.textContent = m; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 2600); }
  function say(text, mood) { const e = $('#say'); if (!text) { e.className = ''; return; } e.innerHTML = `<p>${talk(text)}</p><button class="ear" aria-label="读给我听"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5-.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/></svg></button>`; e.querySelector('button').onclick = () => speak(text); e.className = 'on'; sayBox = null; spot = ''; Scene.wake(); if (mood) Scene.mood(mood); }
  const numPad = (unit, val = '') => `<div class="num"><input id="n" inputmode="none" autocomplete="off" maxlength="6" aria-label="填一个数" value="${esc(val)}"><b>${unit}</b></div><div class="pad">${['1', '2', '3', '4', '5', 'del', '6', '7', '8', '9', '0', '.'].map(k => `<button type="button" data-k="${k}" ${k === 'del' ? 'aria-label="删掉一位"' : k === '.' ? 'aria-label="小数点"' : ''}>${k === 'del' ? '⌫' : k === '.' ? '<i class="dot"></i>' : k}</button>`).join('')}</div>`;
  function wirePad(root, onChange) {
    const i = root.querySelector('#n'); if (!i) return; const fix = v => { v = v.replace(/[。．｡]/g, '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').replace(/^0+(?=\d)/, ''); return v.slice(0, 6); };
    const upd = () => { i.value = fix(i.value); onChange && onChange(i.value); };
    i.addEventListener('input', upd); i.addEventListener('focus', () => root.querySelector('.pad').scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    root.querySelectorAll('.pad button').forEach(b => b.onclick = () => { snd.tap(); i.value = b.dataset.k === 'del' ? i.value.slice(0, -1) : i.value + b.dataset.k; upd(); });
  }
  const words = t => `<div class="words">${t.words.map(w => `<button type="button" data-w="${w}">${w}</button>`).join('')}</div>`;
  function wireWords(root, box) { root.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { snd.tap(); const p = box.selectionStart ?? box.value.length; box.value = box.value.slice(0, p) + b.dataset.w + box.value.slice(p); box.focus({ preventScroll: true }); box.selectionStart = box.selectionEnd = p + b.dataset.w.length; box.dispatchEvent(new Event('input')); }); }
  const val = v => v === '' || v === '.' ? null : Number(v);
  const mistake = (t, n) => t.mistakes.find(m => m.value === n);
  const result = (t, n) => n === t.steps[0].answer ? t.repair.after : (mistake(t, n) || {}).scene || (n < t.steps[0].answer ? t.few : t.many);

  // ---------- 顶栏与标记 ----------
  function bar() {
    const n = fixedCount();
    $('#bar').innerHTML = `<div class="brand"><span class="leaf"></span><b>${window.Town && Town.on ? 'Elvin小镇' : window.Lite && Lite.on ? Lite.name(Lite.at) : window.Workshop && Workshop.on ? '拼图工坊' : teacher ? '老师查看' : esc(T.title)}</b></div>
      <button class="medals" data-a="orders" aria-label="施工单，已经修好 ${n} 处">${TASKS.map(t => `<i class="${fixed(t.id) ? 'got' : ''}${passed(t.id) ? ' star' : ''}">${fixed(t.id) ? `<img alt="" src="${icon(t)}">` : NO[t.no - 1]}</i>`).join('')}</button>
      <nav>${window.Town ? Town.buttons(teacher) : ''}${teacher || (window.Town && Town.on) || (window.Workshop && Workshop.on) || (window.Lite && Lite.on) ? '' : `<button data-a="ruler" class="rule ${s.ruler.on ? 'on' : ''}" aria-pressed="${s.ruler.on}"><svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/></svg>方格尺</button>`}
      <button data-a="sound" aria-label="${s.sound ? '关掉声音' : '打开声音'}" class="ib ${s.sound ? '' : 'off'}"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path class="wv" d="M16.5 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/></svg></button>
      ${player ? player.buttons() : `<button data-a="teacher" class="${teacher ? 'on' : ''}">${past || (teacher && TownLink.served) ? '回教师端' : teacher ? `回到${back ? Lite.name(back) : '花园'}` : TownLink.served ? '教师端' : '老师'}</button>`}
      ${past ? '' : '<button data-a="more" aria-label="更多" class="ib"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg></button>'}</nav>`;
  }
  $('#bar').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || (busy && b.dataset.a !== 'ruler')) return; snd.tap(); ({ ruler() { s.ruler.on = !s.ruler.on; if (s.ruler.on) s.ruler.uses.push({ at: Date.now(), spot: view }); save(); ruler(); bar(); }, orders() { orders(); }, sound() { s.sound = !s.sound; save(); bar(); }, teacher() { if (past || TownLink.served) return TownLink.back(); if (window.Lite && Lite.on) { const id = Lite.at; Lite.hide(); Town.leave(); back = id; setTeacher(true); lite(id); } else if (teacher && back) { const id = back; back = null; setTeacher(false); Town.go(id); } else if (window.Workshop && Workshop.on) { Workshop.hide(); Town.leave(); setTeacher(true); } else if (window.Town && Town.on) { Town.leave(); setTeacher(true); } else setTeacher(!teacher); }, more() { menu(); }, town() { if (teacher) return; Town.show(); } })[b.dataset.a](); });
  function ruler() { // 方格尺开着，花园地面和图纸上都有一米见方的格子
    const on = s.ruler.on && !teacher; Scene.setRuler(on); document.body.classList.toggle('gridon', on); if (on && view && ['new', 'try'].includes(s.spots[view].stage) && !s.spots[view].log.some(e => e.what === RULED)) rec(view, 'tool', { what: RULED });
  }
  function pins() {
    const box = $('#pins'); box.innerHTML = '';
    for (const t of TASKS) {
      const q = s.spots[t.id], lk = locked(t.id), done = fixed(t.id), b = document.createElement('button');
      const label = teacher ? (first(t.id) ? '看过程' : done ? '已修好' : '还没开始') : done ? '' : lk.length ? `${t.no === 7 ? '最后一步' : `先修好${lk.map(r => NO[BY[r].no - 1]).join('')}`}` : q.stage === 'new' ? t.title : '接着修';
      b.className = 'pin ' + (teacher ? 'tea' + (first(t.id) ? '' : ' dim') : done ? 'done' : lk.length ? 'lock' : q.stage === 'new' ? 'todo' : 'going'); b.dataset.id = t.id;
      b.setAttribute('aria-label', `${t.title}，${done ? '已修好' : lk.length ? '未解锁' : '待修'}`);
      b.innerHTML = `<span>${lk.length && !teacher ? '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/></svg>' : t.no}</span>${label ? `<em>${label}</em>` : ''}`;
      b.onclick = () => { if (busy) return; snd.tap(); if (teacher) return review(t.id); if (lk.length) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return toast(`先把${lk.map(r => NO[BY[r].no - 1] + BY[r].title).join('、')}修好，这里才能动工`); } open(t.id); };
      box.append(b);
    }
    pinsNew = true; Scene.wake();
  }
  let pinsNew = true, sayBox = null, spot = '';
  Scene.onFrame = moved => { // 镜头没动就不碰页面上的标记
    if (moved || pinsNew) { pinsNew = false; document.querySelectorAll('.pin').forEach(b => { const t = BY[b.dataset.id], p = Scene.toScreen(t.pin[0], t.pin[1], b.classList.contains('done') ? .1 : .45); b.style.transform = `translate(${p[0]}px,${p[1]}px)`; }); }
    const e = $('#say'); if (e.className) { const p = Scene.toScreen(Scene.al.x, Scene.al.y, 3.5), [w, h] = sayBox = sayBox || [e.offsetWidth, e.offsetHeight], right = innerWidth - (document.body.classList.contains('card') ? cardW() + 24 : 12), x = Math.max(12, Math.min(right - w, p[0] - w * .32)), y = Math.max(78, p[1] - h - 6), at = `translate(${x}px,${y}px)`; if (at !== spot) { spot = at; e.style.transform = at; e.style.setProperty('--tail', Math.max(22, Math.min(w - 30, p[0] - x)) + 'px'); } }
    const h = $('#hud'); if (h.className && view) { const c = Scene.count(view); if (h.dataset.c != c) { h.dataset.c = c; h.querySelector('b').textContent = c; } }
  };
  const cardW = () => innerWidth < 760 ? 0 : Math.min(400, Math.max(340, innerWidth * .33));
  function layout() { sayBox = null; spot = '';
    const c = document.body.classList.contains('card'), y = document.body.classList.contains('tray');
    document.documentElement.style.setProperty('--card', (cardW() || innerWidth - 16) + 'px');
    Scene.setInset({ r: c ? cardW() + 16 : 0, b: y ? Math.min(268, innerHeight * .36) : c && !cardW() ? innerHeight * .5 : 0, t: 64 });
  }
  addEventListener('resize', layout);
  let beat = 0; setInterval(() => { if (document.hidden || Scene.quiet && beat++ % 4) return; document.querySelectorAll('.pin.todo span,.pin.going span,.tpin.on').forEach(e => { if (e.closest('.hide')) return; const up = y => ({ translate: e.matches('.tpin') ? `-50% calc(-50% - ${y}px)` : `0 -${y}px` }); e.animate([up(0), { ...up(10), offset: .3 }, { ...up(0), offset: .6 }, { ...up(4), offset: .78 }, up(0)], { duration: 850, easing: 'ease-in-out' }); }); }, 3200); // 能点的地方隔一会儿跳一下
  const show = (k, on) => { document.body.classList.toggle(k, on); layout(); };

  // ---------- 场景与记录同步 ----------
  function sync(id, till) { // till：只看到第几条记录为止
    const q = s.spots[id], b = till == null ? builds(id) : q.log.slice(0, till).filter(e => e.type === 'build'), placed = till == null || q.log.slice(0, till).some(e => e.type === 'place' || e.preset), l = b[b.length - 1], going = Scene.st[id].done; if (going) going(); // 正在回放就先收住，别让后面的步骤一直等
    Scene.set(id, { n: l ? l.value : null, ok: !!(l && l.ok), style: 0, dur: 0, t0: -1e9, fin: -1e9, done: null, deco: placed ? q.deco : null });
  }
  const SIGN = { x: 1.7, y: 9.1, style: 0, name: T.title };
  function syncAll() { TASKS.forEach(t => sync(t.id)); const n = fixedCount(); Scene.setRenew(n === 7 ? 1 : n * .125, true); Scene.setNight(fixed('sea') ? 1 : 0); Scene.setSign(fixed('sea') ? SIGN : null); }

  // ---------- 打开一处 ----------
  async function open(id, instant) {
    view = id; s.open = id; save(); ruler(); const q = s.spots[id], t = BY[id]; $('#pins').classList.add('hide'); say('');
    if (q.stage === 'merge') { show('card', false); Scene.frameTo(id); instant ? Scene.place(id) : Scene.go(id); return merge(id); }
    show('card', true); Scene.frameTo(id); Scene.setHighlight(q.stage === 'new' ? id : null); card(id);
    if (q.stage === 'test') quiz(id);
    if (instant) Scene.place(id); else await Scene.go(id);
    if (view !== id || TownTalk.isActive(q)&&q.stage!=='done') return;
    if (q.stage === 'new') say(t.alvin.say, 'puzzle'); else if (q.stage === 'try') { const l = builds(id).at(-1); say(result(t, l.value), 'puzzle'); } else if (q.stage === 'teach') say('修好啦！可我还没弄明白，你是怎么算的？', 'happy'); else if (q.stage === 'done') say(t.learn, 'happy');
  }
  function close() {
    view = null; s.open = null; save(); ['card', 'tray'].forEach(k => show(k, false)); $('#card').innerHTML = $('#tray').innerHTML = ''; $('#hud').className = ''; say(''); Scene.setHighlight(null);
    $('#pins').classList.remove('hide'); $('#modal').className = ''; pins(); bar(); Scene.frameTo(null); Scene.mood('idle'); if (!teacher) Scene.go('home').then(nudge);
  }
  function nudge() { if (view || teacher || !s.met) return; const n = TASKS.filter(t => !fixed(t.id) && !locked(t.id).length); if (n.length) say(fixedCount() ? `${n.map(t => NO[t.no - 1]).join('')}可以动工啦，先去哪儿？` : '这么多要修的！我们先从哪儿开始？'); else if (fixedCount() === 7) say('花园焕然一新啦！点一点，还能看当时的解法。', 'happy'); }

  // ---------- 施工单 ----------
  const head = t => `<header class="ch"><span class="no">${t.no}</span><div><h2>${t.title}</h2><small>${t.topic}</small></div><button class="x" data-x aria-label="先离开这里">×</button></header>`;
  function mountPlan(id,t,q,e,d,visualHelp=false){
    const lines = !!t.steps[0].draw && ['new', 'try'].includes(q.stage), told = () => { const c = $('#cut'); if (c) c.innerHTML = q.cut ? cutText(q.cut) : lines ? '在图上画线：从边上一个点，拉到另一个点。' : ''; }; told();
    const level=visualHelp?2:q.stage==='try'||player?Math.min(3,q.hints):0
    Plan.mount($('#plan'), t, level, { line: q.cut && q.cut.line, onLine: lines ? (line, parts) => { if (!line) return toast('线要从图形里面穿过去'); snd.merge(0); q.cut = { line, names: parts.map(p => p.name), same: Math.abs(parts[0].area - parts[1].area) < 1e-6, ok: Plan.known(parts) }; rec(id, 'tool', { what: '画线分割', cut: q.cut }); told(); } : null, ticks: d.ticks, onCut: () => { snd.merge(1); rec(id, 'tool', { what: JOINED }); }, joined: q.log.some(e => e.what === JOINED), onTick: z => { snd.tap(); d.ticks = d.ticks || []; d.ticks.includes(z) ? d.ticks.splice(d.ticks.indexOf(z), 1) : d.ticks.push(z); save(); const top = e.querySelector('.cb').scrollTop; card(id); e.querySelector('.cb').scrollTop = top; } });
  }
  async function teachBuild(id){
    const t=BY[id],q=s.spots[id],n=t.steps[0].answer
    q.stage='done';q.draft={};q.deco=[...DECO0[id]]
    // Construction is a worked demonstration, never a child's submitted answer.
    q.log.push({type:'build',at:Date.now(),value:n,ok:true,scene:t.repair.after,animation:true},{type:'place',at:Date.now()})
    busy=true;save();bar();show('card',false);Scene.setHighlight(null)
    say('谢谢你教我！我按图纸修给你看。','happy')
    const h=$('#hud')
    h.innerHTML='<i>艾文施工中</i>'+esc(t.repair.verb)+' <b>0</b> '+esc(t.steps[0].unit)
    delete h.dataset.c;h.className='on';h.onclick=Scene.skip
    await wait(300);await Scene.build(id,n,true)
    h.className='';busy=false
    Scene.set(id,{deco:q.deco,decoT:performance.now()/1000})
    Scene.setRenew(fixedCount()===7?1:fixedCount()*.125)
    if(id==='sea'){Scene.setNight(1);Scene.setSign(SIGN)}
    Scene.party(Math.min(11,t.pin[0]),Math.min(7.6,t.pin[1]),40);snd.big()
    if(view!==id)return
    show('card',true);card(id);say(t.learn,'happy')
  }
  function card(id) {
    const t = BY[id], q = s.spots[id], e = $('#card'), d = q.draft, u = t.steps[0].unit, hints = t.hints.slice(0, q.hints);
    if(TownTalk.isActive(q)){
      const sheet=id==='sea'?`<details class="ttPast"><summary>翻翻施工单</summary>${sheets(TASKS.filter(x=>T.areas[x.id] && x.id!=='sea'))}</details>`:''
      const top=`<div class="screen${t.steps[0].draw?' tall':''}" id="plan"></div>${t.steps[0].draw?'<p class="cut" id="cut"></p>':''}${sheet}`
      return TownTalk.mount({e,key:'garden.'+id,q,head:head(t),top,close,next:close,nextLabel:'回花园看看',
        prepare:round=>mountPlan(id,t,q,e,d,id==='lawn'&&round===2&&q.log.some(a=>a.round===2&&(a.support||['retry','expert'].includes(a.type)))),
        onHelp:()=>{q.hints=Math.min(3,q.hints+1)},
        done:()=>teachBuild(id),speak:(r,retry,opening)=>say(r===2?retry||opening:retry?'这一步我还没听懂，能再教我一次吗？':r===1?'请教教我，这道题怎么做？':'让我换道题试试！','puzzle')})
    }
    const hintBox = q.hints ? `<ol class="hints">${hints.map((h, i) => `<li class="${i === q.hints - 1 ? 'now' : ''}">${h}</li>`).join('')}</ol>` : '';
    let body = '', foot = ''; // foot 是一直看得见的主按钮
    if (q.stage === 'new') {
      body = `<div class="quote">${face('puzzle')}<p>“${nb(t.alvin.say)}”</p></div><h3>艾文说得对吗？</h3>
        <div class="pick2"><button data-j="yes" class="${d.j === 'yes' ? 'on' : ''}">对，就用 <span class="nb">${t.alvin.value} ${u}</span></button><button data-j="no" class="${d.j === 'no' ? 'on' : ''}">不对，我来算</button></div>
        ${d.j ? `${d.j === 'no' ? `<h3>${t.steps[0].ask}</h3>${numPad(u, d.n || '')}` : ''}<label class="note"><span>先说说或写下你的想法</span><textarea id="why" rows="2" maxlength="120" placeholder="我是这样想的……">${esc(d.why || '')}</textarea></label>${words(t)}` : ''}`; if (d.j) foot = '<button class="go" data-go>开工</button>';
    } else if (q.stage === 'try') {
      const l = builds(id).at(-1), left = 3 - q.hints;
      body = `<div class="oops"><b>${t.repair.verb} ${l.value} ${u}</b><p>${nb(result(t, l.value))}</p></div>${hintBox}
        ${left ? `<button class="help" data-help><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V16h5.4v-.2c0-.8.3-1.5.9-2A6 6 0 0 0 12 3Z"/></svg>${q.hints ? '再给一条提示' : '求助，给一条提示'}</button>` : ''}
        <h3>改成多少？</h3>${numPad(u, d.n || '')}<label class="note"><span>我改了什么，为什么</span><textarea id="why" rows="2" maxlength="160" placeholder="刚才……，现在……">${esc(d.why || '')}</textarea></label>${words(t)}`; foot = '<button class="go" data-go>重新施工</button>';
    } else if (q.stage === 'teach') {
      body = `<div class="yes"><b>${t.steps[0].answer} ${u}，正好！</b><p class="stamp">${stamp(id)}</p></div><label class="note big"><span>教教艾文，你是怎么算的？</span><textarea id="why" rows="4" maxlength="200" placeholder="先……，再……">${esc(d.why || '')}</textarea></label>${words(t)}`; foot = '<button class="go" data-go>讲给艾文听</button>';
    } else body = `<div class="yes"><b>${t.steps[0].answer} ${u}</b><p class="stamp">${stamp(id)}</p><p>${t.solution}</p></div>${timeline(id)}<button class="help" data-r>${passed(id) ? '再做一次小题' : '做小题'}</button>`;
    e.innerHTML = head(t) + `<div class="cb"><div class="screen${t.steps[0].draw ? ' tall' : ''}" id="plan"></div>${t.steps[0].draw ? '<p class="cut" id="cut"></p>' : ''}${q.stage === 'new' || q.stage === 'try' ? `<p class="ask">${nb(t.ask)}</p>${id === 'sea' ? `<button class="help" data-sheet>${d.sheet ? '收起施工单' : '翻翻前面的施工单'}</button>${d.sheet ? sheets(TASKS.filter(x => T.areas[x.id] && x.id !== 'sea')) : ''}` : ''}` : ''}${body}</div>${foot ? `<div class="cf">${foot}</div>` : ''}`;
    mountPlan(id,t,q,e,d)
    wire(id, e);
  }
  function wire(id, e) {
    const t = BY[id], q = s.spots[id], d = q.draft, box = e.querySelector('#why'), go = e.querySelector('[data-go]');
    e.querySelector('[data-x]').onclick = () => { snd.tap(); close(); };
    wirePad(e, v => { d.n = v; soon(); }); if (box) { box.oninput = () => { d.why = box.value; soon(); }; wireWords(e, box); TownVoice.bind(box, d); }
    e.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { snd.tap(); d.j = b.dataset.j; if (d.j === 'yes') d.n = ''; save(); card(id); const c = e.querySelector('.cb'); c.scrollTo({ top: c.scrollHeight, behavior: 'smooth' }); });
    const sh = e.querySelector('[data-sheet]'); if (sh) sh.onclick = () => { snd.tap(); d.sheet = !d.sheet; if (d.sheet && !q.log.some(x => x.type === 'tool' && x.what === '翻看了前面的施工单')) rec(id, 'tool', { what: '翻看了前面的施工单' }); save(); card(id); };
    const h = e.querySelector('[data-help]'); if (h) h.onclick = () => { snd.tap(); q.hints++; rec(id, 'hint', { n: q.hints, text: t.hints[q.hints - 1] }); card(id); e.querySelector('.cb').scrollTop = 0; say(t.hints[q.hints - 1]); };
    const again = e.querySelector('[data-r]'); if (again) again.onclick = () => { snd.tap(); quiz(id); };
    if (!go) return;
    const need = (el, m) => { toast(m); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); el.classList.remove('miss'); void el.offsetWidth; el.classList.add('miss'); };
    go.onclick = () => {
      const why = (box ? box.value : '').trim();
      if (q.stage === 'teach') { if (why.length < 4) return need(box, '多说一点，艾文才听得懂'); rec(id, 'teach', { why, ...TownVoice.stamp(box) }); q.stage = 'merge'; q.draft = {}; save(); snd.good(); show('card', false); say(t.learn, 'happy'); setTimeout(() => view === id && merge(id), 2600); return; }
      const n = q.stage === 'new' && d.j === 'yes' ? t.alvin.value : val(d.n || '');
      if (n == null || n <= 0) return need(e.querySelector('.num'), '先填一个数'); if (q.stage === 'try' && n === builds(id).at(-1).value) return need(e.querySelector('.num'), '这个数刚才试过了，换一个想想');
      if (t.steps[0].draw && !q.cut && !(q.stage === 'new' && d.j === 'yes')) { e.querySelector('.cb').scrollTop = 0; return need($('#plan'), '先在图上画一条线，分一分'); }
      if (q.stage === 'new' && why.length < 2) return need(box, '先写一点你的想法，再开工');
      if (q.stage === 'try' && why.length < 4) return need(box, '写一写你为什么这样改');
      if (q.stage === 'new') rec(id, 'first', { agree: d.j === 'yes', value: n, why, ...TownVoice.stamp(box) }); else rec(id, 'revise', { from: builds(id).at(-1).value, value: n, why, hints: q.hints, ...TownVoice.stamp(box) });
      work(id, n, q.stage === 'new');
    };
  }

  const cutText = c => `画线分成了${c.names[0] === c.names[1] ? `<b class="ca">两个${c.same ? '一样的' : ''}${c.names[0]}</b>` : `<b class="ca">${c.names[0]}</b>和<b class="cb2">${c.names[1]}</b>`}${c.ok ? '。' : '，有一块还不好算，可以重新画。'}`;

  // ---------- 施工 ----------
  async function work(id, n, isFirst) {
    const t = BY[id], q = s.spots[id], ok = n === t.steps[0].answer; busy = true; q.draft = {}; rec(id, 'build', { value: n, ok, scene: result(t, n) }); q.stage = ok ? (isFirst ? 'teach' : 'merge') : 'try'; save();
    Scene.setHighlight(null); show('card', false); say(''); snd.tap(); const h = $('#hud'); h.innerHTML = `<i>艾文施工中</i>${t.repair.verb} <b>0</b> ${t.steps[0].unit}`; h.className = 'on'; h.onclick = Scene.skip;
    await wait(420); await Scene.build(id, n, ok); h.querySelector('b').textContent = n; await wait(ok ? 350 : 900); busy = false;
    const [cx, cy] = t.pin;
    if (ok) { snd.good(); Scene.party(Math.min(11, cx), Math.min(7.6, cy)); say(t.repair.after, 'happy'); await wait(id === 'pond' || id === 'pavilion' ? 2400 : 1900); h.className = ''; if (view !== id) return; if (isFirst) { show('card', true); card(id); say('修好啦！可我还没弄明白，你是怎么算的？', 'happy'); } else { say(t.learn, 'happy'); await wait(2600); if (view === id) merge(id); } }
    else { snd.oops(); say(result(t, n), 'puzzle'); await wait(1900); h.className = ''; if (view !== id) return; show('card', true); card(id); }
  }

  // ---------- 合成 ----------
  function merge(id) {
    const t = BY[id], q = s.spots[id], m = t.merge, medals = !!m.medals, unit = medals ? '枚' : m.unit, list = medals ? [1, 1, 1, 1, 1, 1] : m.pieces, tray = $('#tray'); show('card', false); $('#card').innerHTML = ''; say(''); $('#hud').className = '';
    const N = list.length; let items = (q.mix || list.map((v, i) => ({ k: i, v, tier: 0, c: i }))).map(x => ({ ...x, icon: medals ? icon(TASKS[x.k]) : null })), sel = null; // q.mix 是合到一半的样子，刷新后接着合
    const total = list.reduce((a, b) => a + b, 0), top = medals ? pic('sign0') : icon(t), art = i => medals ? (i.v === total ? top : pic('medal')) : i.tier === 2 ? top : pic(`ic${t.no}${i.tier}`), nm = i => medals ? (i.v === total ? m.names[2] : m.names[0]) : m.names[i.tier];
    tray.innerHTML = `<div class="mg"><div class="mh"><h2>合成${m.names[2]}</h2><p>${medals ? '把六枚纪念章拖到一起' : `材料一共 ${total} ${unit}，两个一样的拖到一起`}</p><div class="chain">${(medals ? [[pic('medal'), m.names[0]], [top, m.names[2]]] : m.names.map((n, i) => [i === 2 ? top : pic(`ic${t.no}${i}`), n])).map(([a, n], i) => `${i ? '<i></i>' : ''}<span><img alt="" src="${a}">${n}</span>`).join('')}</div></div><div class="board" style="--n:${N}">${Array.from({ length: N }, () => '<div class="cell"></div>').join('')}</div></div>`;
    const board = tray.querySelector('.board'), cellsE = [...board.children];
    const draw = pop => { cellsE.forEach(c => c.innerHTML = ''); items.forEach(i => { const b = document.createElement('button'); b.className = `item t${medals ? (i.v > 1 ? 1 : 0) : i.tier}${sel === i ? ' sel' : ''}${pop === i ? ' pop' : ''}`; b.setAttribute('aria-label', `${nm(i)} ${i.v} ${unit}`); b.innerHTML = `<img alt="" draggable="false" src="${art(i)}">${medals && i.icon && i.v === 1 ? `<img alt="" class="em" src="${i.icon}">` : ''}<em>${i.v} ${unit}</em>`; cellsE[i.c].append(b); i.el = b; drag(b, i); }); };
    const join = (a, b) => {
      if (a === b) return; if (!medals && a.tier !== b.tier) { snd.oops(); toast('要两个一样的才能合成'); sel = null; return draw(); }
      items = items.filter(x => x !== a); const eq = `${a.v} + ${b.v} = ${a.v + b.v}`; b.v += a.v; b.tier++; sel = null; q.mix = items.map(({ k, v, tier, c }) => ({ k, v, tier, c })); save(); snd.merge(b.tier); draw(b); const f = document.createElement('strong'); f.className = 'eq'; f.textContent = eq; cellsE[b.c].append(f); burst(b.el);
      if (items.length === 1) setTimeout(done, 900);
    };
    function drag(b, i) {
      let sx, sy, moved, on = false;
      b.onpointerdown = e => { on = true; moved = false; sx = e.clientX; sy = e.clientY; b.setPointerCapture(e.pointerId); b.classList.add('drag'); e.preventDefault(); };
      b.onpointermove = e => { if (!on) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.hypot(dx, dy) > 6) moved = true; b.style.transform = `translate(${dx}px,${dy}px) scale(1.12)`; b.style.pointerEvents = 'none'; const h = items.find(o => o !== i && hit(o, e)); items.forEach(o => o.el.classList.toggle('over', o === h)); };
      const hit = (o, e) => { const r = o.el.getBoundingClientRect(); return e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 14 && e.clientY < r.bottom + 14; };
      b.onpointerup = e => { if (!on) return; on = false; b.classList.remove('drag'); b.style.pointerEvents = ''; const h = items.find(o => o !== i && hit(o, e)); if (moved) { if (h) return join(i, h); return draw(); } b.style.transform = ''; tap(i); };
      b.onpointercancel = () => { on = false; draw(); };
      b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } };
    }
    const tap = i => { snd.tap(); if (sel && sel !== i) return join(sel, i); sel = sel === i ? null : i; draw(); };
    const done = () => { if (view !== id) return; snd.good(); if (!q.log.some(e => e.type === 'merge')) rec(id, 'merge', { total, unit }); const b = items[0]; tray.querySelector('.mg').classList.add('fin'); tray.querySelector('.mh').innerHTML = `<h2>${medals ? '花园招牌做好了' : `${m.names[2]}做好了`}</h2><p class="sum">${medals ? '六枚纪念章，合成一块招牌' : `${list.join(' + ')} = ${total} ${unit}`}</p><button class="go" data-ok>摆进花园</button>`; board.innerHTML = `<div class="final"><span><img alt="" src="${art(b)}">${medals ? `<b>${T.title}</b>` : ''}</span></div>`; tray.querySelector('[data-ok]').onclick = () => install(id, board.querySelector('.final img'), m.names[2]); tray.querySelector('[data-ok]').focus({ preventScroll: true }); };
    draw(); show('tray', true); Scene.frameTo(id); if (items.length === 1) done();
  }
  function burst(el) { const r = el.getBoundingClientRect(), f = $('#float'); for (let i = 0; i < 12; i++) { const d = document.createElement('i'), a = i / 12 * 6.28; d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--x:${Math.cos(a) * 74}px;--y:${Math.sin(a) * 74}px;background:${['#ffb515', '#64ffcc', '#ff866b', '#fff'][i % 4]}`; f.append(d); setTimeout(() => d.remove(), 700); } }

  // ---------- 摆进花园 ----------
  async function install(id, img, name) {
    const q = s.spots[id], t = BY[id]; if (busy) return; busy = true; snd.tap(); rec(id, 'place', { part: name, style: t.style, gift: t.deco }); q.deco = [...DECO0[id]]; q.stage = 'test'; delete q.mix; save();
    const r = img.getBoundingClientRect(), f = img.cloneNode(); f.className = 'fly'; f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; $('#float').append(f); show('tray', false); Scene.frameTo(id === 'sea' ? null : id); await wait(260);
    const p = id === 'sea' ? Scene.toScreen(SIGN.x, SIGN.y, .8) : Scene.toScreen(Math.min(10, t.pin[0]), t.pin[1]); f.style.transform = `translate(${p[0] - r.left - r.width / 2}px,${p[1] - r.top - r.height / 2}px) scale(.45)`; f.style.opacity = .2; await wait(560); f.remove(); $('#tray').innerHTML = '';
    snd.merge(2); Scene.party(Math.min(11, t.pin[0]), Math.min(7.6, t.pin[1]), 40); if (id === 'sea') Scene.setSign(SIGN); await wait(260); Scene.set(id, { deco: q.deco, decoT: performance.now() / 1000 }); setTimeout(() => snd.merge(0), 560);
    if (id !== 'sea') { say(`送你一个${t.deco}，摆在这儿正好！`, 'happy'); await wait(1900); } busy = false; if (view === id) finish(id);
  }
  const stage = $('#stage');
  stage.addEventListener('pointerdown', e => { if (view || busy || teacher) return; const [x, y] = Scene.toGround(e.clientX, e.clientY), t = TASKS.find(t => t.id !== 'fence' && t.id !== 'sea' && Scene.inPoly(t.poly, x, y)); if (t) document.querySelector(`.pin[data-id=${t.id}]`).click(); });

  // ---------- 修好一处 ----------
  async function finish(id) {
    const opened = TASKS.filter(t => t.requires.includes(id) && !locked(t.id).length).map(t => t.id); bar(); const n = fixedCount(); Scene.setRenew(n === 7 ? 1 : n * .125);
    if (id === 'sea') return finale(); if (opened.length) toast(`${opened.map(x => NO[BY[x].no - 1] + BY[x].title).join('、')}可以动工了`);
    quiz(id);
  }
  async function finale() { busy = true; show('tray', false); Scene.frameTo(null); Scene.setNight(1); Scene.go('sea'); snd.big(); for (let i = 0; i < 5; i++) { Scene.party(1 + Math.random() * 10, 1 + Math.random() * 6, 60); await wait(420); } say('全园焕然一新！谢谢你，小师傅！', 'happy'); await wait(2600); busy = false; quiz('sea'); }

  // ---------- 不给提示的小题 ----------
  function quiz(id) {
    const t = BY[id], q = s.spots[id], m = $('#modal'), tr = t.transfer, tries = q.log.filter(e => e.type === 'transfer'); say('');
    m.innerHTML = `<div class="paper"><button class="x" data-x aria-label="先放一放">×</button><small>换个地方，自己试一试</small><p class="ask">${nb(tr.ask)}</p>${numPad(tr.unit, q.draft.tn || '')}<label class="note"><span>我的算法</span><textarea id="tw" rows="2" maxlength="160" placeholder="可以列算式">${esc(q.draft.tw || '')}</textarea></label><p class="fb"></p><button class="go" data-go>写好了</button></div>`; m.className = 'on';
    wirePad(m, v => { q.draft.tn = v; soon(); }); TownVoice.bind(m.querySelector('#tw'), q.draft); m.querySelector('#tw').oninput = e => { q.draft.tw = e.target.value; soon(); };
    m.querySelector('[data-x]').onclick = () => { snd.tap(); if (q.stage === 'test') { q.stage = 'done'; rec(id, 'later', {}); } m.className = ''; close(); };
    m.querySelector('[data-go]').onclick = async () => {
      const v = val(m.querySelector('#n').value); if (v == null) return toast('先填一个数'); const ok = v === tr.answer; rec(id, 'transfer', { value: v, ok, why: m.querySelector('#tw').value.trim(), ...TownVoice.stamp(m.querySelector('#tw')), nth: q.log.filter(e => e.type === 'transfer').length + 1 });
      if (!ok) { snd.oops(); m.querySelector('.fb').textContent = `${v} ${tr.unit}还不对。再读一读题，画个图想想。`; m.querySelector('.paper').classList.remove('miss'); void m.offsetWidth; m.querySelector('.paper').classList.add('miss'); return; }
      q.stage = 'done'; q.draft = {}; save(); snd.big(); m.innerHTML = `<div class="paper win"><div class="medal"><img alt="" src="${pic('medal')}"><img alt="" class="em" src="${icon(t)}"></div><h2>${tr.answer} ${tr.unit}，对了！</h2><p>${NO[t.no - 1]} ${t.title}纪念章归你啦</p><div class="quote">${face('happy')}<p>${talk(t.learn)}</p></div><button class="go" data-ok>${id === 'sea' && window.Town ? '回小镇看看' : fixedCount() === 7 ? '看看花园' : '去修下一处'}</button></div>`;
      m.querySelector('[data-ok]').onclick = () => { snd.tap(); m.className = ''; close(); if (id === 'sea' && window.Town) Town.show(); };
    };
  }

  // ---------- 施工单：占地与用量一起记 ----------
  const stamp = id => { const t = BY[id], a = T.areas[id]; return `${a ? `<span>占地 <b>${a}</b> 平方米</span>` : '<span>围在四周</span>'}${id === 'sea' ? '' : `<span>用${t.repair.material} <b>${t.repair.amount}</b> ${t.repair.unit}</span>`}`; };
  const sheets = list => `<ul class="sheets">${list.map(t => `<li class="${fixed(t.id) ? '' : 'no'}"><b>${NO[t.no - 1]} ${t.title}</b><div>${fixed(t.id) ? stamp(t.id) : '<span>还没修好</span>'}</div></li>`).join('')}</ul>`;
  function orders() { const m = $('#modal'); m.innerHTML = `<div class="paper"><button class="x" data-x aria-label="关上">×</button><h2>施工单</h2>${sheets(TASKS)}</div>`; m.className = 'on'; m.querySelector('[data-x]').onclick = () => { snd.tap(); m.className = ''; }; }

  // ---------- 过程 ----------
  const clock = t => new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
  function timeline(id, tea) {
    const t = BY[id], u = t.steps[0].unit, L = s.spots[id].log.filter(e => !e.preset); if (!L.length) return '<p class="none">这里还没有记录。</p>'; let h = 0;
    const row = (c, k, b, x = '', at) => `<li class="${c}" data-t="${at}"><b>${k}</b><div>${b}${x ? `<q>${esc(x)}</q>` : ''}</div>${tea ? `<time>${clock(at)}</time>` : ''}</li>`;
    return `<ol class="line">${L.map((e, i) => e.type === 'first' ? row('a', '最初的判断', `${e.agree ? '同意艾文，' : '没有照艾文说的，'}写了 <strong>${e.value} ${u}</strong>`, e.why, e.at) : e.type === 'build' ? row(e.ok ? 'ok' : 'bad', '施工', `${t.repair.verb} ${e.value} ${u}。${e.scene}${tea ? ` <button class="lnk" data-play="${i}">看当时的样子</button>` : ''}${tea && !e.ok && mistake(t, e.value) ? `<i>可能是${mistake(t, e.value).why}</i>` : ''}`, '', e.at) : e.type === 'hint' ? row('h', `求助 ${e.n}`, e.text, '', e.at) : e.type === 'tool' ? row('h', '动手', e.cut ? `${cutText({ ...e.cut, ok: true })}${Plan.mini(t, e.cut.line)}` : e.what, '', e.at) : e.type === 'revise' ? row('r', '修改', `${e.from} 改成 <strong>${e.value} ${u}</strong>`, e.why, e.at) : e.type === 'teach' ? row('r', '讲给艾文听', '', e.why, e.at) : e.type === 'transfer' ? row(e.ok ? 'ok' : 'bad', '小题', `第 ${e.nth} 次写 <strong>${e.value} ${t.transfer.unit}</strong>，${e.ok ? '做对了' : '不对'}`, e.why, e.at) : '').join('')}</ol>`;
  }
  const brief = id => { if(TownTalk.turns(s.spots[id]).length)return '已讲解 '+TownTalk.turns(s.spots[id]).length+' / 3 轮'; const f = first(id); if (!f) return fixed(id) ? '已经修好，没有过程记录' : '还没开始'; const L = s.spots[id].log, b = builds(id), a = BY[id].steps[0], hn = L.filter(e => e.type === 'hint').length, tr = L.filter(e => e.type === 'transfer'); return [`先写 ${f.value} ${a.unit}`, b.length > 1 ? `改了 ${b.length - 1} 次` : f.value === a.answer ? '一次做对' : '', hn ? `看了 ${hn} 条提示` : '没有求助', tr.length ? (tr[0].ok ? '小题独立做对' : tr.some(e => e.ok) ? `小题第 ${tr.findIndex(e => e.ok) + 1} 次做对` : '小题还没做对') : '小题还没做'].filter(Boolean).map((x, i, l) => `<span class="nb">${x}${i < l.length - 1 ? '，' : ''}</span>`).join(''); };
  function setTeacher(on) { if (on && view) close(); if (!on && view) sync(view); teacher = on; view = null; ruler(); show('card', on); document.body.classList.toggle('teach', on); if (on) { say(''); overview(); } else { $('#card').innerHTML = ''; syncAll(); Scene.go('home').then(nudge); } Scene.frameTo(null); bar(); pins(); $('#pins').classList.remove('hide'); }
  function overview() {
    view = null; Scene.setHighlight(null); $('#card').innerHTML = `<header class="ch"><span class="no">师</span><div><h2>学习过程</h2><small>点花园里任意一处，看当时怎么想的</small></div></header><div class="cb"><ul class="sum7">${TASKS.map(t => `<li><button data-v="${t.id}" ${first(t.id) ? '' : 'disabled'}><b>${NO[t.no - 1]} ${t.title}</b><span>${brief(t.id)}</span></button></li>`).join('')}${window.Workshop && s.puzzle ? `<li><button data-w><b>拼图工坊</b><span>${Workshop.brief()}</span></button></li>` : ''}${window.Lite ? Lite.places.filter(p => Lite.brief(p.id)).map(p => `<li><button data-l="${p.id}"><b>${p.name}</b><span>${Lite.brief(p.id)}</span></button></li>`).join('') : ''}</ul><p class="none">${s.ruler.uses.length ? `方格尺打开过 ${s.ruler.uses.length} 次` : '没有打开过方格尺'}</p><button class="lnk" data-dl>导出记录</button></div>`;
    $('#card').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { snd.tap(); review(b.dataset.v); });
    $('#card').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { snd.tap(); lite(b.dataset.l); });
    const ws = $('#card [data-w]'); if (ws) ws.onclick = () => { snd.tap(); $('#card').innerHTML = `<header class="ch"><span class="no">拼</span><div><h2>拼图工坊</h2><small>剪一剪，拼一拼</small></div><button class="x" data-x aria-label="回到总览">×</button></header><div class="cb">${Workshop.review()}</div>`; $('#card [data-x]').onclick = () => { snd.tap(); overview(); }; };
    $('#card [data-dl]').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ 场所: T.title, 年级: T.grade, 记录: TASKS.map(t => ({ 任务: t.title, 答案: t.steps[0].answer, 过程: s.spots[t.id].log })), 方格尺: s.ruler.uses, ...(s.puzzle ? { 拼图工坊: s.puzzle.items } : {}), 统一记录: AlvinRecords.all() }, null, 2)], { type: 'application/json' })); a.download = 'Elvin小镇记录.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  }
  function lite(id) { $('#card').innerHTML = `<header class="ch"><span class="no">${Lite.name(id)[0]}</span><div><h2>${Lite.name(id)}</h2><small>看当时怎么想的</small></div><button class="x" data-x aria-label="回到总览">×</button></header><div class="cb">${Lite.review(id)}</div>`; $('#card [data-x]').onclick = () => { snd.tap(); overview(); }; }
  function review(id) {
    if (view && view !== id) sync(view); const t = BY[id]; view = id; Scene.frameTo(id); Scene.setHighlight(id); $('#pins').classList.add('hide');
    $('#card').innerHTML = `<header class="ch"><span class="no">${t.no}</span><div><h2>${t.title}</h2><small>${t.topic}</small></div><button class="x" data-x aria-label="回到总览">×</button></header><div class="cb"><p class="ask">${nb(t.ask)}</p><p class="brief">${brief(id)}</p>${fixed(id) ? `<p class="stamp">${stamp(id)}</p>` : ''}${timeline(id, true)}<details><summary>参考算法</summary><p>${t.solution}</p><p>小题：${t.transfer.ask} ${t.transfer.answer} ${t.transfer.unit}</p></details></div>`;
    $('#card [data-x]').onclick = () => { snd.tap(); say(''); syncAll(); $('#pins').classList.remove('hide'); Scene.frameTo(null); overview(); };
    $('#card').querySelectorAll('[data-play]').forEach(b => b.onclick = async () => { if (busy) return; busy = true; const e = s.spots[id].log[+b.dataset.play]; Scene.setHighlight(null); await Scene.build(id, e.value, e.ok); busy = false; });
  }

  // ---------- 教师端点回来，看当时的样子 ----------
  function look({ place, task, at, type }) {
    past = true; const t0 = place === 'garden' ? BY[task] : null, mark = root => { const kind = { first: 'a', build: ['ok', 'bad'], hint: 'h', tool: 'h', revise: 'r', reason: 'r', quiz: ['ok', 'bad'] }[type] || [], li = [...root.querySelectorAll('.line li')].find(e => e.dataset.t === String(at) && [kind].flat().some(c => e.classList.contains(c))); if (li) { li.classList.add('here'); li.scrollIntoView({ block: 'center' }); } };
    if (place === 'puzzle' && window.Workshop) { teacher = true; Workshop.look(task); mark($('#shop .side')); bar(); return true; }
    if (!t0) { if (!window.Lite) return false; teacher = true; if (!Lite.look(place, task, at, type)) { teacher = false; return false; } mark($('#lite .side')); bar(); return true; }
    const L = s.spots[task].log, log = { quiz: 'transfer', reason: 'revise' }[type] || type, i = L.findIndex(e => e.at === at && (e.type === log || (type === 'reason' && e.type === 'teach'))), e = L[i]; if (!e) return false;
    setTeacher(true); const then = x => s.spots[x].log.filter(r => r.preset || r.at < at).length, was = x => s.spots[x].log.slice(0, then(x)).some(r => r.type === 'place' || r.preset); // 整座花园退回到那一刻
    TASKS.forEach(x => sync(x.id, x.id === task ? i : then(x.id))); const n = TASKS.filter(x => was(x.id)).length; Scene.setRenew(n === 7 ? 1 : n * .125, true); Scene.setNight(was('sea') ? 1 : 0); Scene.setSign(was('sea') ? SIGN : null);
    review(task); mark($('#card')); Scene.setHighlight(e.type === 'first' ? task : null); Scene.place(task); const last = L.slice(0, i).filter(r => r.type === 'build').at(-1);
    if (e.type === 'build') { busy = true; say('艾文施工中，看好啦！'); wait(700).then(() => Scene.build(task, e.value, e.ok)).then(() => { busy = false; say(e.scene, e.ok ? 'happy' : 'puzzle'); }); }
    else say(e.type === 'first' ? t0.alvin.say : e.type === 'hint' ? e.text : ['teach', 'transfer'].includes(e.type) ? t0.learn : last ? last.scene : t0.alvin.say, ['teach', 'transfer'].includes(e.type) ? 'happy' : 'puzzle');
    return true;
  }

  // ---------- 更多 ----------
  function menu() {
    const m = $('#modal'); m.innerHTML = `<div class="paper"><button class="x" data-x aria-label="关上">×</button><h2>更多</h2><button class="row" data-again>再听一次开场</button><button class="row warn" data-reset>从头开始</button></div>`; m.className = 'on'; const off = () => { m.className = ''; };
    m.querySelector('[data-x]').onclick = off; m.querySelector('[data-again]').onclick = () => { off(); intro(); };
    if(player){m.querySelector('[data-reset]').onclick=()=>{off();player.restart()};return}
    m.querySelector('[data-reset]').onclick = () => { m.innerHTML = `<div class="paper"><h2>真的从头开始吗？</h2><p>${DEMO ? '后面四处会回到没修的样子，写过的想法也会清掉。花园和工坊保持修好。' : '修好的地方和写过的想法都会清掉，找不回来。'}</p><div class="pick2"><button data-no>不清</button><button class="warn" data-yes>清掉，从头开始</button></div></div>`; m.querySelector('[data-no]').onclick = off; m.querySelector('[data-yes]').onclick = reset; };
  }
  function reset() {
    try { [KEY, ...OLD].forEach(k => localStorage.removeItem(k)); } catch { /* 忽略 */ } s = blank(); teacher = false; back = null; view = null; busy = false; if (window.Lite) Lite.hide(); if (window.Workshop) Workshop.hide(); AlvinRecords.check(); document.body.classList.remove('teach');
    ['card', 'tray'].forEach(k => show(k, false)); $('#card').innerHTML = $('#tray').innerHTML = ''; $('#modal').className = ''; $('#pins').classList.remove('hide'); say(''); Scene.setHighlight(null); syncAll(); Scene.place('home'); Scene.frameTo(null); ruler(); bar(); pins(); window.Town ? Town.fresh() : intro();
  }
  function intro() {
    const m = $('#modal'); m.innerHTML = `<div class="paper hello">${face('happy')}<div><h1>${T.title}</h1><p>“${T.intro}”</p><button class="go" data-ok>我来教你</button></div></div>`; m.className = 'on'; m.querySelector('[data-ok]').onclick = () => { snd.good(); m.className = ''; s.met = true; save(); nudge(); };
  }

  window.Garden = { get state() { return s; }, save, talk, bar, pins, syncAll, intro, nudge, open, close, toast, snd, setTeacher, fixedCount, pic, face, layout, kit: { esc, nb, numPad, wirePad, words, wireWords, val, speak, soon }, get view() { return view; }, get busy() { return busy; } };
  AlvinRecords.check();
  (async () => {
    await Promise.all([Scene.load('alvin'), Scene.setTheme('farm'), document.fonts ? Promise.race([document.fonts.load('900 20px "Alvin Round"', '花园'), wait(1500)]).catch(() => 0) : 0]);
    bar(); pins(); syncAll(); ruler(); layout(); const go = () => {
      Scene.start(); if (TownLink.look && look(TownLink.look)) return; past = false;
      if (window.Town && Town.boot()) return; if (!s.met) intro(); else if (s.open) open(s.open, true); else nudge();
    };
    const cover = window.Cover && Cover.want(); if (cover) { await Scene.load('cover'); Cover.show(go); } else go();
    $('#boot').className = 'off'; setTimeout(Scene.warm, cover ? 1500 : 60);
  })();
})();
