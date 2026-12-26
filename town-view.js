// 完成情况里的“小镇修复过程”。小镇页面把记录抄在同一浏览器里，这里只读。对错只按题库里的答案判断。
const townBoardKey='alvin-town-records',townReviewKey='alvin-town-reviews'
let classView='lesson',townPick='',townFollow=true,townAsking=''
const townWait=new Set()
function townData(){
 try{
  const d=JSON.parse(localStorage.getItem(townBoardKey))
  return d&&d.v===1&&Array.isArray(d.records)&&Array.isArray(d.tasks)?d:null
 }catch{return null}
}
const townSaved=()=>{try{return JSON.parse(localStorage.getItem(townReviewKey))||{}}catch{return {}}}

function townHome(){
 if(rehearsal||connectedStudent)return ''
 if(document.querySelector('meta[name="alvin-teacher"]'))return townBase()
 return location.protocol==='file:'?townData()?.from||'Alvin-Town.html':''
}
// 回到孩子刚才用的那一版：正常版或路演版
const townBase=()=>location.protocol==='file:'?townData()?.from||'Alvin-Town.html':/\/town-demo$/.test(townData()?.from||'')?'/town-demo':'/town'
const townLook=e=>esc(townBase()+'#look='+[e.place,e.task,e.at,e.type].join('.'))

const townTime=t=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Shanghai'})

const townDims=rows=>rows.map((r,i)=>`<details><summary><b>${dimensions[i]}</b><span class="level l${r.level}">${evidenceLevels[r.level]}</span></summary><p>${esc(r.note)}</p>${r.quotes.map(q=>'<blockquote>'+q.text+'</blockquote>').join('')}<p><b>可以追问</b>　${esc(r.ask)}</p></details>`).join('')

// AI 建议：老师点了才发，结果存在本机，记录有变化就提示重新看
const townMark=(d,key)=>townSteps(d,key).length+'-'+(townTrail(d,key).list.at(-1)?.at||0)
function townAdvice(d,key){
 const saved=townSaved()[key],own=townSteps(d,key).filter(e=>e.type!=='hint')
 return saved&&saved.mark===townMark(d,key)?saved.ratings.map(r=>({...r,ask:r.ask||'可以再讲讲你的想法吗？',quotes:r.turns.map(n=>own[n-1]).filter(Boolean).map(townQuote)})):null
}
// 题目下面一行看五项，点一项跳到依据
function townGlance(d,t,x){
 if(!townSteps(d,townKey(t)).some(e=>e.type!=='hint'))return ''
 const ai=townAdvice(d,townKey(t))
 return `<div class="town-glance"><span>${ai?'AI 建议':'本机观察'}</span>${(ai||townObserve(t,x)).map((r,i)=>`<button onclick="showTownDim(${i})"><b>${dimensions[i]}</b><em class="level l${r.level}">${evidenceLevels[r.level]}</em></button>`).join('')}</div>${townAction(d,townKey(t),ai)}`
}
function townAction(d,key,ai){
 if(!teacherService||!liveModel.enabled)return ''
 const busy=townAsking===key,late=townWait.has(key)&&!ai&&!busy
 return `<div class="town-ai"><button id="townAsk" ${townAsking?'disabled':''} onclick="askTown()">${busy?'AI 正在看…':ai?'再请 AI 看一次':townSaved()[key]?'有新记录，请 AI 再看':'请 AI 看看这段过程'}</button><small>${late?'这次没有收到 AI 建议，先看本机观察。':'点了才会发送这道题、参考答案和孩子写的话。'}</small></div>`
}
function showTownDim(i){
 const row=document.querySelectorAll('.town-rubric details')[i]
 row.open=true;row.scrollIntoView({block:'center',behavior:'smooth'})
}
function townReview(d,t,x){
 const key=townKey(t),steps=townSteps(d,key),ai=townAdvice(d,key)
 if(!steps.some(e=>e.type!=='hint'))return ''
 const local='<h3>五维学习观察</h3><small>本机观察 · 暂无证据不扣分</small>'+townDims(townObserve(t,x))
 return `<div class="rubric town-rubric">${ai?'<h3>五维学习观察</h3><small class="ai-tag">AI 建议 · 供老师参考，对错仍以题库为准</small>'+townDims(ai):local}</div>
 ${ai?'<details class="town-local"><summary>看本机观察</summary><div class="rubric">'+local+'</div></details>':''}`
}
async function askTown(){
 const d=townData(),key=townPick
 if(!d||!key||townAsking||!liveModel.enabled)return
 const [place,task]=key.split('.'),mark=townMark(d,key)
 townAsking=key;townWait.delete(key);renderTown()
 const out=await modelCall({role:'town',place,task,steps:townSteps(d,key).map(({type,value,words})=>type==='hint'?{type}:{type,value,words})},new AbortController())
 townAsking=''
 if(out.kind==='five'&&out.ratings?.length===5){
  try{localStorage.setItem(townReviewKey,JSON.stringify({...townSaved(),[key]:{mark,ratings:out.ratings,created:out.created}}))}catch{townWait.add(key)}
 }else townWait.add(key)
 renderTown()
}

// 页面
const townKind={first:'初想',build:'施工结果',hint:'求助',revise:'修改',reason:'理由',quiz:'小题',tool:'动手'}
function townLine(t,e){
 const cls=['build','quiz'].includes(e.type)?e.ok?'ok':'bad':e.type
 const why=e.type==='build'&&!e.ok&&t.mistakes.find(m=>m.value===e.value)
 const body={
  first:()=>`<i>${typeof e.value==='string'?'选的':'写的数'}</i><strong>${townValue(e)}</strong><small>${esc(e.note)}</small>`,
  build:()=>(e.value==null?'':`<i>照着做</i><strong>${townValue(e)}</strong>`)+`<p>${esc(e.note)}</p>${why?'<small>可能是'+esc(why.why)+'</small>':''}`,
  hint:()=>`<p>第 ${esc(e.value)} 条提示：${esc(e.note)}</p>`,
  revise:()=>`<strong>${esc(e.note)}</strong>`,
  reason:()=>`<small>${esc(e.note)}</small>`,
  quiz:()=>`<small class="q">${esc(e.question)}</small><i>写的数</i><strong>${townValue(e)}</strong><em>${e.ok?'做对了':'不对'}</em>`,
  tool:()=>`<p>${esc(e.note)}</p>`}[e.type]()
 return `<li class="${cls}"><a href="${townLook(e)}"><b>${townKind[e.type]}</b><div>${body}${e.words?'<q><i>孩子原话</i>'+esc(e.words)+'</q>':''}</div><time>${townTime(e.at)}</time><span class="go">看当时 ›</span></a></li>`
}
function townPanel(){
 const d=townData()
 if(!d||!d.records.length)return `<div class="waiting-work">${bot(true)}<div><h3>等孩子来修小镇</h3><p>孩子在小镇写下第一个想法后，这里会按场所列出全部过程。</p>${townHome()?`<a class="btn primary" href="${esc(townHome())}">去小镇</a>`:''}</div></div>`
 const latest=townKey(d.records.at(-1)),has=k=>d.records.some(e=>townKey(e)===k)
 if(townFollow||!has(townPick))townPick=latest
 const places=[...new Map(d.tasks.map(t=>[t.place,t.placeName]))]
 const nav=places.map(([id,name])=>{
  const list=d.tasks.filter(t=>t.place===id),fixed=list.filter(t=>t.done).length
  if(!list.some(t=>has(townKey(t))))return `<p class="town-none"><b>${esc(name)}</b><small>${fixed===list.length?'已修好':'还没去过'}</small></p>`
  return `<h3>${esc(name)}<small>修好 ${fixed} / ${list.length}</small></h3>`+list.map(t=>{const k=townKey(t),x=townTrail(d,k)
   return `<button ${has(k)?'':'disabled'} aria-pressed="${k===townPick}" onclick="pickTown('${k}')"><b>${t.no}　${esc(t.taskName)}</b><small>${townBrief(t,x)}</small></button>`}).join('')}).join('')
 const t=d.tasks.find(t=>townKey(t)===townPick),x=townTrail(d,townPick)
 return `<div class="town-board"><nav class="town-list" aria-label="小镇任务">${nav}</nav>
 <article class="town-task"><header><div><small>${esc(t.placeName)}</small><h2>${t.no}　${esc(t.taskName)}</h2></div><span class="status-label ${t.done?'done':''}">${t.done?'已修好':'还在修'}</span></header>
 <p class="town-ask">${esc(t.question)}</p>
 ${townMind(d,t)}
 ${townGlance(d,t,x)}
 <details class="town-key"><summary>参考答案</summary><p>${esc(t.solution)}</p></details>
 <ol class="town-line">${x.list.map(e=>townLine(t,e)).join('')}</ol>
 ${townReview(d,t,x)}</article></div>`
}
function pickTown(key){townPick=key;townFollow=false;renderTown()}
function renderTown(){
 const box=$('#townProcess')
 if(!box)return
 const open=[...box.querySelectorAll('.rubric details')].map(e=>e.open),list=box.querySelector('.town-list')?.scrollTop,key=box.dataset.key
 const kept=[...box.querySelectorAll('details[data-k][open]')].map(e=>e.dataset.k)
 box.innerHTML=townViews[classView]();box.dataset.key=townPick
 for(const k of kept){const e=box.querySelector('details[data-k="'+k+'"]');if(e)e.open=true}
 if(key===townPick)box.querySelectorAll('.rubric details').forEach((e,i)=>{e.open=!!open[i]})
 if(list)box.querySelector('.town-list').scrollTop=list
}
function classTabs(){
 if(!townHome())return ''
 return `<div class="class-views" role="group" aria-label="选择看哪里的过程">${[['town','小镇修复过程'],['skill','知识点达标'],['report','接下来怎么教'],['lesson',s.day?'第 '+numLabel(s.day)+' 课讲解':'广场讲解']].map(([id,name])=>
  `<button aria-pressed="${classView===id}" onclick="showClassView('${id}')">${name}</button>`).join('')}</div>`
}
function showClassView(id){
 classView=id
 if(id==='town')townFollow=!townPick
 if(teacherOnly)history.replaceState(null,'',location.pathname+location.search+'#'+(townViews[id]?id:'town'))
 unitTeacher()
}
// 小镇有记录、每日一课还没有时，先看小镇
function townArrive(){
 if(!townHome()||!townData()?.records.length||teacherStep)return
 teacherStep=1;classView='town'
}
function openTown(hash){
 if(!townHome())return false
 const key=hash.split('=')[1]||''
 townPick=/^[a-z]+\.[a-z]+$/.test(key)?key:'';townFollow=!townPick
 const view=hash.slice(1).split('=')[0]
 classView=townViews[view]?view:'town';page='教师';screen='home';teacherStep=1;previewId=s.day||1
 history.replaceState(null,'',location.pathname+location.search+(teacherOnly?'#'+classView:'')) // 刷新后还在教师端
 draw()
 const now=$('.town-list [aria-pressed=true]'),list=$('.town-list')
 if(now)list.scrollTop=now.offsetTop-list.offsetTop-list.clientHeight/2
 return true
}
window.addEventListener('storage',e=>{if(e.key===townBoardKey||e.key===null)renderTown()})
window.addEventListener('pageshow',e=>{if(e.persisted)renderTown()})
// 从小镇过程去连接 DeepSeek，连好后回到原处
const deskBefore=()=>{try{return sessionStorage.getItem('alvin-desk')}catch{return ''}}
window.addEventListener('pagehide',()=>{try{sessionStorage.setItem('alvin-desk',page==='教师'&&teacherStep===1&&townViews[classView]?classView:'')}catch{}})
