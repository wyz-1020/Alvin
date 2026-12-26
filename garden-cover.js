// 封面：小镇全部修好以后的样子。只是展示，不读也不改孩子的存档；点“开始”就整个拆掉，动画也跟着停。
window.Cover = (() => {
  const IN = 'alvin-in', seen = () => { try { return sessionStorage.getItem(IN) === '1'; } catch { return false; } }, mark = () => { try { sessionStorage.setItem(IN, '1'); } catch { /* 忽略 */ } };
  const want = () => !TownLink.look && (location.hash === '#cover' || !seen());
  const art = n => Scene.src('cover', n), M = window.GARDEN_SPRITES.cover;
  const part = (n, x = '') => { const [w, h, l, t] = M[n]; return `<img class="${n}" alt="" draggable="false" src="${art(n)}" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px;${x}">`; };
  const cloud = (x, y, s, t, d) => `<i class="cloud" style="top:${y}%;--s:${s};animation-duration:${t}s;animation-delay:-${d}s"><svg viewBox="0 0 220 90"><path d="M40 84a28 28 0 0 1-3-56 44 44 0 0 1 82-10 34 34 0 0 1 56 18 25 25 0 0 1 7 48z"/></svg></i>`;
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const GLINT = [[655, 1052], [700, 1098], [768, 1072], [790, 1122], [845, 1108], [985, 1062], [1000, 1096], [930, 1128], [1098, 948], [1140, 915], [268, 520], [300, 536]], SMOKE = [[882, 418], [1262, 660], [1394, 712]], FLY = [[330, 380, '#ff8fb0'], [610, 700, '#ffc24a'], [1010, 520, '#7fb2ff'], [1330, 860, '#ff8fb0']];
  function html() {
    return `<div class="sun"></div>${cloud(0, 6, 1.25, 95, 10)}${cloud(0, 20, .8, 130, 78)}${cloud(0, 38, 1, 110, 52)}${cloud(0, 60, .7, 150, 120)}${cloud(0, 72, 1.1, 120, 95)}
    <div class="view"><div class="cam"><div class="isle"><img class="base" alt="修好以后的Elvin小镇" draggable="false" src="${Scene.src('farm', 'town_new')}">
      ${part('millback')}${part('seaback')}<div class="plane"><div class="spin"><div class="flat">${part('blades')}</div></div></div>${part('boat')}
      ${GLINT.map(([x, y], i) => `<i class="glint" style="left:${x}px;top:${y}px;animation-delay:-${(i * .7) % 3}s"></i>`).join('')}
      ${SMOKE.map(([x, y], j) => many(3, i => `<i class="smoke" style="left:${x}px;top:${y}px;animation-delay:-${i * 1.6 + j * .5}s"></i>`)).join('')}
      ${FLY.map(([x, y, c], i) => `<i class="fly" style="left:${x}px;top:${y}px;color:${c};animation-delay:-${i * 3.1}s"><b></b><b></b></i>`).join('')}</div></div></div>
    ${many(9, i => `<i class="petal" style="left:${4 + i * 11.5}%;animation-duration:${11 + i % 4 * 2.3}s;animation-delay:-${i * 2.7}s"></i>`)}
    <div class="pal"><span class="arm"><img alt="" draggable="false" src="${art('arm')}"></span><img class="body" alt="艾文" draggable="false" src="${art('body')}"></div>
    <div class="top"><h1 aria-label="Elvin小镇">${[...'Elvin小镇'].map((c, i) => `<span class="${i > 4 ? 'b' : 'a'}" data-c="${c}" style="--i:${i}">${c}</span>`).join('')}<svg class="bud" viewBox="0 0 90 62"><path class="st" d="M45 60C45 42 46 34 45 26"/><path d="M45 32C30 34 12 26 7 6 28 2 44 14 45 32Z"/><path d="M45 32C46 14 62 2 83 6 78 26 60 34 45 32Z"/></svg></h1><p>让孩子当老师，让思考看得见</p></div>
    <button class="desk" data-desk>教师端</button><div class="foot"><button class="start" data-start>开始</button><small>作者　金炜熙、王音子</small></div>`;
  }
  let el = null;
  function show(go) {
    el = document.createElement('section'); el.id = 'cover'; el.setAttribute('aria-label', '封面'); el.innerHTML = html(); document.body.insertBefore(el, document.getElementById('boot'));
    const fit = () => { const k = Math.min(innerWidth * .97 / 1470, innerHeight * .775 / 1090); el.style.setProperty('--k', k.toFixed(4)); el.style.setProperty('--u', Math.min(innerWidth / 1440, innerHeight / 860).toFixed(4)); };
    fit(); addEventListener('resize', fit);
    const off = then => { if (!el) return; const e = el; el = null; mark(); if (location.hash === '#cover') history.replaceState(null, '', location.pathname + location.search); removeEventListener('resize', fit); removeEventListener('keydown', key); then(); e.classList.add('off'); setTimeout(() => e.remove(), 420); };
    const key = e => { if (e.key === 'Enter' && !e.target.closest('button')) off(go); };
    addEventListener('keydown', key);
    el.querySelector('[data-start]').onclick = () => { off(go); Garden.snd.good(); };
    el.querySelector('[data-desk]').onclick = () => { if (TownLink.served) { mark(); return TownLink.back(); } off(() => { go(); document.querySelector('#modal').className = ''; document.querySelector('#bar [data-a=teacher]').click(); }); };
  }
  return { want, show, get on() { return !!el; } };
})();
