// 知识点达标、孩子想法的分析、接下来怎么教。达标只由本机按记录算，AI 改不了；AI 的内容老师点了才生成。
const townMindKey='alvin-town-minds',townReportKey='alvin-town-report'
let townBusy='',townMiss=new Set()
const townStore=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
const townName=t=>t.place==='garden'?t.taskName:t.placeName+' · '+t.taskName
const townAt=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Shanghai'})

// ---------- 达标 ----------
const pointState=['还没有记录','快达标','还没达标','已达标']
function pointTask(d,key){
 const t=d.tasks.find(t=>townKey(t)===key)
 if(!t)return null
 const x=townTrail(d,key),five=townSteps(d,key).length?townObserve(t,x):null,quiz=x.quiz.at(-1)
 const tried=t.answer==null?x.list.some(e=>e.type==='build'):!!x.last
 const right=t.answer==null?x.list.some(e=>e.type==='build'&&e.ok):!!x.last?.ok
 return {key,t,x,five,quiz,tried,right,clear:right&&five?.[0].level===3}
}
function pointOf(d,p){
 const all=p.tasks.map(k=>pointTask(d,k)).filter(Boolean),done=all.filter(a=>a.tried)
 const spots=done.flatMap(a=>[{name:townName(a.t),ok:a.right},...(a.quiz?[{name:a.t.taskName+'的小题',ok:a.quiz.ok}]:[])])
 const wrong=spots.filter(q=>!q.ok),right=spots.filter(q=>q.ok),clear=done.filter(a=>a.clear)
 const level=!done.length?0:wrong.length?2:clear.length&&right.length>1?3:1
 const checks=!done.length?[]:[
  {ok:!wrong.length,text:'做过的最后都做对',note:wrong.length?'还没做对：'+wrong.map(q=>q.name).join('、'):right.map(q=>q.name).join('、')},
  {ok:clear.length>0,text:'至少一道题讲清了理由',note:clear.length?clear.map(a=>townName(a.t)).join('、'):'写的话里还看不出为什么这样算'},
  {ok:right.length>1,text:'至少两处做对（题或小题）',note:'做对 '+right.length+' 处'}]
 return {...p,all,done,level,checks}
}
const pointsNow=d=>townPoints.map(p=>pointOf(d,p))
const pointChip=p=>`<span class="point-chip p${p.level}">${pointState[p.level]}</span>`
const pointRule=`<details class="point-rule" data-k="rule"><summary>达标怎么算</summary>
 <p><b>已达标</b>　三条都满足：做过的最后都做对；至少一道题讲清了理由；至少两处做对，题和小题都算。</p>
 <p><b>快达标</b>　做对了，理由还没讲清，或者只做对一处。</p>
 <p><b>还没达标</b>　还有题或小题没做对。</p>
 <p><b>还没有记录</b>　这个知识点的题还没做过，不作判断。</p>
 <p>先写错后来改对、看过提示，都不扣分。对错按题库答案，理由用“五维学习观察”里知识理解这一项的证据等级，都由这台电脑按记录算，不经过 AI。</p></details>`
function pointQuotes(a){
 const said=townSteps(a.t&&townData(),a.key).filter(e=>e.type!=='hint'&&e.words)
 return said.slice(-2).map(e=>`<blockquote><i>${townKind[e.type]}</i>${e.value==null?'':townValue(e)+'　'}“${esc(e.words)}”</blockquote>`).join('')
}
function skillPanel(){
 const d=townData()
 if(!d||!d.records.length)return townPanel()
 const list=pointsNow(d),n=k=>list.filter(p=>p.level===k).length
 return `<div class="points"><header><h2>知识点达标</h2><p>${[[3,'已达标'],[1,'快达标'],[2,'还没达标'],[0,'还没有记录']].map(([k,w])=>`<span class="point-chip p${k}">${w} ${n(k)}</span>`).join('')}</p></header>
 ${pointRule}
 ${list.map(p=>`<details class="point" data-k="${p.id}"><summary><b>${p.name}</b><small>${p.done.length?'做过 '+p.done.length+' / '+p.all.length+' 题':'共 '+p.all.length+' 题'}</small><em class="level l${p.level}">${evidenceLevels[p.level]}</em>${pointChip(p)}</summary>
 ${p.checks.length?`<ul class="point-checks">${p.checks.map(c=>`<li class="${c.ok?'ok':'no'}"><b>${c.text}</b><span>${esc(c.note)}</span></li>`).join('')}</ul>`:'<p class="point-none">这几道题孩子还没做，做过以后再看。</p>'}
 ${p.all.map(a=>`<div class="point-task"><div><b>${esc(townName(a.t))}</b><small>${a.x.list.length?esc(townBrief(a.t,a.x)):a.t.done?'已修好，没有过程记录':'还没做'}</small></div>${a.x.list.length?`<button class="quiet" onclick="seeTown('${a.key}')">看过程 ›</button>`:''}
  ${a.five?`<p class="point-five">${a.five.map((r,i)=>`<span><b>${dimensions[i]}</b><em class="level l${r.level}">${evidenceLevels[r.level]}</em></span>`).join('')}</p>${pointQuotes(a)}`:''}</div>`).join('')}</details>`).join('')}</div>`
}
function seeTown(key){pickTown(key);showClassView('town');scrollTo({top:0})}

// ---------- 孩子是怎么想的 ----------
const mindParts=[['think','当时怎么想'],['slip','错在哪一步'],['mend','怎么改过来的']]
// 发给模型的步骤：不带姓名和时间。返回的序号对应 own 里的第几条
function townSend(d,key,cap=60){
 let own=0
 const all=townSteps(d,key).map(e=>e.type==='hint'?e:{...e,n:++own})
 const kept=all.length<=cap?all:[...all.slice(0,2),...all.slice(-(cap-2))]
 return {steps:kept.map(e=>e.type==='hint'?{type:'hint'}:{type:e.type,value:e.value,words:e.words}),own:kept.filter(e=>e.type!=='hint')}
}
const townTurn=e=>`<a class="mind-from" href="${townLook(e.look)}"><b>${townKind[e.type]}</b><span>${[e.value==null?'':townValue(e),e.words?'“'+esc(e.words)+'”':''].filter(Boolean).join('　')||'没有写文字'}</span><em>看当时 ›</em></a>`
const townFind=(d,r)=>{const e=townSteps(d,r.key).filter(e=>e.type!=='hint')[r.n-1],[place,task]=r.key.split('.');return e&&{...e,look:{place,task,at:e.at,type:e.type}}}
function townMind(d,t){
 const key=townKey(t),saved=townStore(townMindKey)[key],fresh=saved?.mark===townMark(d,key),busy=townBusy===key
 if(!townSteps(d,key).some(e=>e.type!=='hint'))return ''
 return `<section class="town-mind"><header><h3>孩子是怎么想的</h3>${fresh?'<small class="ai-tag">AI 建议，请老师核对</small>':''}</header>
 ${fresh?mindParts.map(([id,name])=>{const p=saved.parts[id];return `<div class="mind"><b>${name}</b><div><p>${esc(p.text)}</p>${p.turns.map(n=>townFind(d,{key,n})).filter(Boolean).map(townTurn).join('')}</div></div>`}).join(''):''}
 ${townAsk('askMind()',busy?'AI 正在分析…':fresh?'再分析一次':saved?'有新记录，再请 AI 分析':'请 AI 分析孩子的想法',busy,townMiss.has(key)&&!fresh,'根据下面的记录说明，每条都附上孩子的原话或那一步。')}</section>`
}
// 所有新按钮都走这里：没连 AI 时说明怎样打开，失败时可以再试
function townAsk(call,label,busy,failed,hint){
 if(!teacherService)return ''
 if(!liveModel.enabled)return `<div class="town-ai"><button class="off" onclick="modelPanel()">连接 AI 后可用</button><small>没有 AI 时，记录、达标和本机观察照常能看。</small></div>`
 return `<div class="town-ai"><button ${townBusy||townAsking?'disabled':''} onclick="${call}">${failed&&!busy?'再试一次':label}</button><small ${failed&&!busy?'class="miss" role="status"':''}>${failed&&!busy?'这次没有收到 AI 的内容。记录和达标不受影响，可以再试。':hint}</small></div>`
}
async function askMind(){
 const d=townData(),key=townPick
 if(!d||!key||townBusy||!liveModel.enabled)return
 const [place,task]=key.split('.'),mark=townMark(d,key),{steps,own}=townSend(d,key,30)
 townBusy=key;townMiss.delete(key);renderTown()
 const out=await modelCall({role:'townmind',place,task,steps},new AbortController(),45000)
 townBusy=''
 if(out.kind==='mind'&&mindParts.every(([id])=>out.parts?.[id])){
  const parts=Object.fromEntries(mindParts.map(([id])=>[id,{text:out.parts[id].text,turns:out.parts[id].turns.map(n=>own[n-1]?.n).filter(Boolean)}]))
  try{localStorage.setItem(townMindKey,JSON.stringify({...townStore(townMindKey),[key]:{mark,parts,created:out.created}}))}catch{townMiss.add(key)}
 }else townMiss.add(key)
 renderTown()
}

// ---------- 接下来怎么教 ----------
const reportMark=d=>d.records.length+'-'+(d.records.at(-1)?.at||0)
function reportPanel(){
 const d=townData()
 if(!d||!d.records.length)return townPanel()
 const saved=townStore(townReportKey),r=saved.report,old=r&&saved.mark!==reportMark(d),busy=townBusy==='report',list=pointsNow(d)
 const task=k=>d.tasks.find(t=>townKey(t)===k)
 return `<div class="town-report"><header><h2>接下来怎么教</h2>${r?`<button class="quiet" onclick="print()">打印或存成 PDF</button>`:''}</header>
 ${townAsk('askReport()',busy?'AI 正在写…':r?'重新写一份':'请 AI 写一份',busy,townMiss.has('report'),r?old?'写完以后孩子又有新记录，可以重新写一份。':'孩子有新记录以后，可以重新写一份。':'根据知识点达标和孩子的过程记录来写。点了才会发送题目和孩子写的话，不带姓名。')}
 ${r?`<p class="ai-tag">AI 建议，请老师核对　<span>${townAt(saved.created)}</span></p>
 <div class="part"><h3>孩子现在的情况</h3><p>${esc(r.now)}</p></div>
 <div class="part"><h3>最需要补的</h3>${r.needs.length?r.needs.map(n=>`<div class="need"><p><b>${esc(townPoints.find(p=>p.id===n.point).name)}</b>${esc(n.why)}</p>${n.refs.map(q=>{const e=townFind(d,q);return e?`<p class="need-from"><small>${esc(townName(task(q.key)))}</small>${townTurn(e)}</p>`:''}).join('')}</div>`).join(''):'<p>做过的知识点都已达标，先不用补。</p>'}</div>
 <div class="part"><h3>下节课怎么教</h3><p><b>活动</b>　${esc(r.activity)}</p><p><b>可以这样问</b></p><ol>${r.questions.map(q=>'<li>'+esc(q)+'</li>').join('')}</ol></div>
 <div class="part"><h3>可用的练习</h3>${r.practice.map(q=>{const t=task(q.key);return t?`<div class="practice"><p><b>${esc(townName(t))}</b><small>${esc(q.why)}</small></p><p>${esc(t.question)}</p><p class="key">参考答案　${esc(t.solution)}</p></div>`:''}).join('')}</div>
 <div class="part"><h3>下次看什么</h3><p>${esc(r.watch)}</p></div>`:''}
 <div class="part report-points"><h3>知识点达标</h3><small>本机按记录算</small><table><tbody>${list.map(p=>`<tr><th>${p.name}</th><td>${pointChip(p)}</td><td>${p.done.length?'做过 '+p.done.length+' / '+p.all.length+' 题':'还没做过'}</td><td>${esc(p.checks.filter(c=>!c.ok).map(c=>c.note)[0]||(p.level===3?'三条都满足':''))}</td></tr>`).join('')}</tbody></table></div></div>`
}
async function askReport(){
 const d=townData()
 if(!d||townBusy||!liveModel.enabled)return
 const mark=reportMark(d),sent=new Map(),tasks=[]
 for(const t of d.tasks){
  const key=townKey(t),s=townSend(d,key,10)
  if(!s.own.length)continue
  sent.set(key,s.own);tasks.push({place:t.place,task:t.task,steps:s.steps.map(e=>e.words?{...e,words:e.words.slice(0,120)}:e)})
 }
 townBusy='report';townMiss.delete('report');renderTown()
 const out=await modelCall({role:'townreport',levels:Object.fromEntries(pointsNow(d).map(p=>[p.id,p.level])),tasks},new AbortController(),75000)
 townBusy=''
 if(out.kind==='report'){
  const {now,activity,questions,practice,watch}=out,needs=out.needs.map(n=>({...n,refs:n.refs.map(q=>({key:q.key,n:sent.get(q.key)?.[q.n-1]?.n})).filter(q=>q.n)}))
  try{localStorage.setItem(townReportKey,JSON.stringify({mark,created:out.created,report:{now,needs,activity,questions,practice,watch}}))}catch{townMiss.add('report')}
 }else townMiss.add('report')
 renderTown()
}
const townViews={town:townPanel,skill:skillPanel,report:reportPanel}
