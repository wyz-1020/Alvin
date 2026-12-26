'use strict'
;(()=>{
const $=s=>document.querySelector(s)
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const when=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
const clock=t=>new Date(t).toLocaleTimeString('zh-CN',{hour12:false})
const dim=['知识理解','表达能力','反思纠错','知识迁移','AI 协作能力']
const levels=['暂无证据','初步表现','需要核实','证据充分']
const badge=(x,k='')=>`<em class="badge ${k}">${esc(x)}</em>`
const voiceTag=v=>v?badge(v==='voice'?'语音输入':'语音后编辑','info'):''
const label=x=>badge(x,x==='证据较充分'||x==='迁移有证据'?'good':x==='需再核实'?'warn':x==='尚无证据'||x==='尚在操作'?'':'info')
let data,tab=location.hash==='#books'?'books':'feedback',student='',runId='',topic='',picked='',planPoint='',loading=false,noticeTimer,follow=true
const root=$('#content')
/* textbook-panel */
function note(message){clearTimeout(noticeTimer);$('#notice').hidden=false;$('#notice').textContent=message;noticeTimer=setTimeout(()=>$('#notice').hidden=true,3500)}
async function post(op,body={}){
 const res=await fetch('/api/desk',{method:'POST',headers:{'Content-Type':'application/json','X-Alvin':'1'},body:JSON.stringify({op,...body}),signal:AbortSignal.timeout(op==='bookGenerate'?80000:10000)})
 if(res.status===401){location.reload();throw Error('登录已过期')}
 const obj=await res.json()
 if(!res.ok)throw Error(obj.error||'保存未成功，请重试')
 return obj
}
function accept(d){
 if(data&&d.version<data.version)return false
 $('#sync').textContent='同步正常 · '+clock(Date.now())
 $('#ai').textContent=d.connected?'DeepSeek 已连接':'连接 DeepSeek'
 $('#disconnect').hidden=!d.connected
 if(!d.students){
  if(data&&data.connected!==d.connected){data.connected=d.connected;return true}
  return false
 }
 data=d
 return true
}
async function refresh(){
 if(loading)return
 loading=true
 try{
  if(accept(await post('read',{since:data?.version}))){
   if(tab==='feedback'||tab==='books'&&!booksPanel.isConnected)display()
   else if(tab==='books')updateBooks()
   else if(tab==='assign'&&$('#published'))$('#published').innerHTML=published()
   else if(tab==='plan'&&$('#overview'))$('#overview').innerHTML=overview()
  }
 }catch(e){$('#sync').textContent='连接中断 · 重试中'}finally{loading=false}
}
const runs=id=>data.runs.filter(r=>r.student===id).sort((a,b)=>b.updated-a.updated)
const pupil=id=>data.students.find(x=>x.id===id)?.name||''
const answered=id=>data.extra.filter(x=>x.answers[id]?.length)
const latestRun=()=>runs(student).find(r=>r.id===runId)||runs(student)[0]
function display(){
 if(!data)return
 $('#ai').target=tab==='books'?'_blank':'_self'
 document.querySelectorAll('nav [data-page]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.page===tab)))
 if(tab==='books'){materials();return}
 const keep=new Set([...root.querySelectorAll('details[open]')].map(el=>el.dataset.keep))
 const left=$('.rail')?.scrollLeft||0,side=$('.side')?.scrollLeft||0
 root.innerHTML=tab==='feedback'?feedback():tab==='assign'?assignment():plan()
 root.querySelectorAll('details').forEach(el=>{if(el.dataset.keep&&keep.has(el.dataset.keep))el.open=true})
 if($('.rail'))$('.rail').scrollLeft=left
 if($('.side'))$('.side').scrollLeft=side
}
function feedback(){
 const latest=data.runs.filter(r=>r.records.length).sort((a,b)=>b.updated-a.updated)[0]
 if(!student||follow)student=latest?.student||data.students[0].id
 const r=latestRun()
 const nav=data.students.map(p=>{
  const last=runs(p.id)[0],n=Object.keys(last?.reports||{}).length
  return `<button class="${p.id===student?'selected':''}" data-person="${p.id}"><i>${p.id}</i>${p.name}
   <small>${last?.records.length?n+' 份报告 · '+last.records.length+' 条过程':'暂无游戏记录'}${answered(p.id).length?' · 已交 '+answered(p.id).length:''}</small></button>`
 }).join('')
 const select=r?`<select id="round" aria-label="游戏轮次">${runs(student).map(a=>`<option value="${a.id}" ${r.id===a.id?'selected':''}>${a.demo?'路演':'正式'} · ${when(a.created)}${a.archived?' · 已归档':' · 进行中'}</option>`).join('')}</select>`:''
 const topics=data.points.map(p=>{
  const x=r?.skills.topics.find(a=>a.id===p.id)
  return `<button data-topic="${p.id}" class="${p.id===topic?'selected':''}"><b>${p.name}</b>${label(x?.status||'尚无证据')}<span>${x?.n?'已尝试 '+x.n+' 题 · '+x.reasons+' 题有理由':''}</span></button>`
 }).join('')
 const recent=r?.records.at(-1),key=recent?recent.place+'.'+recent.task:''
 const extra=answered(student)
 const answers=extra.length?`<section><h2>额外任务 · 已交 ${extra.length} 份</h2>${extra.map(x=>`<details data-keep="e${x.id}"><summary>${esc(x.title)}</summary><p>${esc(x.question)}</p>${answerLines(x.answers[student])}</details>`).join('')}</section>`:''
 return `<div class="layout"><aside class="side"><h2>学生名单</h2><button data-follow="yes" class="${follow?'selected':''}">跟随最新作答</button>${nav}</aside>
 <div class="stack"><section><div class="row"><div><h1>${pupil(student)}的数学学习</h1><small>${r?.records.length?'最近更新 '+when(r.updated)+'　·　'+Object.keys(r.reports).length+' 份建筑报告':'从第一次提交想法开始自动记录'}</small></div>${select}</div>
 ${recent?`<div class="latest"><b>最近作答 · ${esc(recent.taskName)}</b>${label(r.skills.byKey[key].status)} <span>${esc(r.skills.byKey[key].cause)}</span><button data-jump="${key}">${r.reports[key]?'查看建筑报告':'查看作答过程'} ↓</button></div>`:''}
 <div class="topics">${topics}</div>
 <details data-keep="rules"><summary>如何判断掌握情况？</summary><p>每道题有三轮讲解，分别看知识理解、算理理解、知识迁移。每项分为仍需支持、部分掌握、基本掌握、熟练掌握。缺少可判断的依据时显示暂无证据。三项均达到基本掌握、同知识点没有待核实的错误时，才会显示证据较充分。</p><p>算理和变式各答一次。学生讲清大意即可继续。专家自动补讲的内容不计入学生答案，相关维度需再验证。主动求助和改答本身不扣分。未作答、未提供变式或单纯完成建筑，均不能证明掌握。AI 判断供老师复核，施工演示使用正确解法，不计入孩子的作答。额外任务单列，由教师查看原话。</p></details></section>
 ${work(r)}${answers} </div></div>`
}
function work(r){
 const keys=r?.skills.byKey||{}
 const available=data.tasks.filter(t=>!topic||t.point===topic).sort((a,b)=>(keys[b.key]?.time||0)-(keys[a.key]?.time||0))
 const p=data.points.find(x=>x.id===topic)
 if(!r?.records.length&&!topic)return '<section class="empty"><b>等待孩子开始修建</b>请从学生端登录，提交第一个想法。上方可以先查看 7 个知识点的任务。</section>'
 const t=available.find(t=>t.key===picked)||available[0],x=keys[t.key],report=r?.reports[t.key]
 const menu=available.map(a=>`<button class="choice ${t.key===a.key?'selected':''}" data-task="${a.key}"><small>${a.placeName} · ${r?.reports[a.key]?'已出报告':keys[a.key]?'进行中':'未开始'}</small>${esc(a.name)}</button>`).join('')
 const list=(r?.records||[]).filter(e=>e.place===t.place&&e.task===t.task)
 const sub=report?'建筑测评报告':x?'学习过程记录':'任务预览'
 const head=`<section id="currentWork"><div class="row"><h2>${p?p.name:'建筑与学习过程'}</h2>${topic?'<button class="quiet" data-topic="">全部题目</button>':'<small>共 18 题 · 最近有记录的排在前面</small>'}</div>
 <div class="rail">${menu}</div><div class="row"><h2>${esc(t.name)} · ${sub}</h2>${x?label(x.status):''}</div><p class="muted">${t.placeName}　/　${t.topic}</p><p>${esc(t.question)}</p><p class="focus">观察目标　${esc(t.target)}</p>`
 if(!x)return head+'<p class="muted">尚未收到这道题的作答。</p></section>'
 if(x.lesson)return head+lessonReport(r,t,x,report,list)
 const result=v=>v==null?'未提供':esc(v)+esc(t.unit)
 const check=x.quizFirst===null?(t.quiz?'尚未作答':'本题没有变式'):x.transfer?(x.quizFirst?'首次答对':'改后答对'):'仍需核实'
 const why=x.misconception?'最初的错误可能与“'+x.misconception+'”有关，可结合原话确认。':''
 return head+`<div class="stats"><div><small>第一次</small><b>${t.answer==null?'动手剪拼':result(x.first)}</b></div><div><small>提示与改答</small><b>${x.hints} 次提示 · ${Math.max(0,x.tries-1)} 次改答</b></div><div><small>最近结果</small><b>${t.answer==null?(x.right?'已拼合并讲解':'操作中'):result(x.latest)+(x.corrected?' · 改对':'')}</b></div><div><small>变式验证</small><b>${check}</b></div></div>
 <div class="callout"><strong>${esc(x.cause)}</strong>${esc(why)}${x.helped?'孩子在提示后有新的作答。':''}${x.clear?'记录里有关键数学关系的解释，请核对原话。':''}</div>
 ${x.reason?'<blockquote>孩子的解释　“'+esc(x.reason)+'”</blockquote>':''}
 <details data-keep="sol${t.key}"><summary>查看题库依据与变式</summary><p>${esc(t.solution)}</p>${t.quiz?'<p>'+esc(t.quiz.ask)+'　参考答案 '+esc(t.quiz.answer)+esc(t.quiz.unit)+'</p>':''}</details>
 ${report?reportDetail(r,report):'<p class="muted">学生还在操作，修好这一处后会自动生成测评报告。</p>'}
 <hr class="sep"><h3>下一步可以怎么问</h3><p>${esc(report?.next||data.practice[t.point][1])}</p>
 <div class="actions"><button class="secondary" data-practice="${t.point}">发布同知识点变式</button><button class="primary" data-plan="${t.point}">调整课堂教学</button></div>
 <hr class="sep"><h3>过程证据 · ${list.length} 条</h3><ol class="trail">${list.map(a=>`<li><time>${clock(a.at)}</time><b>${esc(a.typeName)}</b><div>${voiceTag(a.dictation)}${a.type==='quiz'?esc(a.question)+'<br>':''}${a.value!=null&&a.type!=='hint'?'<strong>'+esc(a.value)+esc(a.unit)+'</strong>　':''}${a.ok==null?'':badge(a.ok?'正确':'需核对',a.ok?'good':'warn')} ${esc(a.note)}${a.words?'<q>'+esc(a.words)+'</q>':''}</div></li>`).join('')}</ol></section>`
}
function lessonReport(r,t,x,report,list){
 const dims=['知识理解','算理理解','知识迁移'],names=['暂无证据','仍需支持','部分掌握','基本掌握','熟练掌握']
 const helps=list.filter(e=>e.type==='expert'),earlier=list.filter(e=>['first','revise'].includes(e.type))
 const tag=report?.source==='ai'?'DeepSeek 评阅':report?.source==='error'?'本机观察 · 模型暂未返回':data.connected&&!r.archived?'本机观察 · AI 评阅中':'本机观察'
 const trace=dims.map((name,i)=>{
  const a=x.turns[i],given=list.filter(e=>e.round===i+1&&['expert','retry'].includes(e.type))
  if(!a&&!given.length)return ''
  return `<div class="lrTurn">
    <small>第 ${i+1} 轮 · ${name}　${a?clock(a.at):'正在讲解'}　${a?.source==='ai'?'AI 追问':a?.source==='local'?'本机追问':''}</small>
    <p><b>艾文</b>　${esc(a?.question||given.at(-1).question)}</p>
    ${given.map(e=>e.type==='retry'?`<div class="lrAttempt"><small>${clock(e.at)}　${voiceTag(e.dictation)} 本次尝试</small><p>${esc(e.words)}</p><b>艾文追问</b>　${esc(e.note)}</div>`:`<div class="lrTip">${badge(e.source==='ai'?'AI 专家':'本机提示','info')}　${esc(e.words)}<p>${esc(e.note)}</p></div>`).join('')}
    ${a?`<blockquote><b>${pupil(r.student)}</b>　${voiceTag(a.dictation)} ${esc(a.answer)}</blockquote>${a.support?`<div class="lrTip lrSupport">${badge('专家自动补讲','warn')}　仅供学习，未计入学生作答<p>${esc(a.support)}</p></div>`:''}`:'<small>等待孩子提交想法</small>'}
   </div>`
 }).join('')
 const transfer=report?.transfer||t.transfer
 const gap=x.facts?.find(f=>!f.quote)
 const facts=x.facts?`<section class="lrFacts"><h3>算理理解 · 已说明 ${x.facts.filter(f=>f.quote).length} / ${x.facts.length} 项</h3>
  ${x.facts.map(f=>`<details data-keep="fact${t.key}-${esc(f.name)}"><summary>${badge(f.status,!f.quote?'warn':f.status==='提示后说明'?'info':'good')} ${esc(f.name)}</summary>
  ${f.quote?'<blockquote>'+esc(f.quote)+'</blockquote>':'<p class="muted">原话中没有这项证据，可在课堂核实。</p>'}</details>`).join('')}
  <small>点开每项查看学生原话。同一句话可以说明多个要点。</small>
  ${gap?'<p class="focus">下一步关注　'+esc(gap.name)+'</p>':''}</section>`:''
 const steps=facts+`<h3>三轮教学实录</h3>${trace}`
 const info=`<div class="row"><strong>${pupil(r.student)}　·　已完成 ${x.turns.length} / 3 轮　·　${x.turns.filter(a=>a.support).length} 次专家补讲　·　${helps.length} 次主动求助</strong>${report?badge(tag,report.source==='ai'?'good':'info'):badge('进行中')}</div>`
 if(!report)return info+steps+'<p class="muted">完成三轮后会在这里生成一份完整报告。</p></section>'
 const ratings=report.ratings.map((v,i)=>`<div class="lrGrade"><b>${dims[i]}</b> ${badge(names[v.level],['','warn','warn','info','good'][v.level])}<p>${esc(v.note)}</p><small>${i===1&&x.facts?'依据 · 前两轮学生讲解':'依据 · 第 '+(i+1)+' 轮回答'}</small></div>`).join('')
 const old=earlier.length?`<details><summary>本次讲解前的尝试</summary>${earlier.map(a=>`<p>${esc(a.value)}${esc(a.unit)}　${esc(a.words)}</p>`).join('')}</details>`:''
 const tools=list.filter(e=>e.type==='tool'||e.type==='build')
 return info+`<div class="lrGrades">${ratings}</div>
 <p class="callout"><strong>综合分析 · ${when(report.created)}</strong>${esc(report.summary)}</p>
 ${report.source==='error'&&data.connected&&!r.archived?`<button class="secondary" data-retry="${t.key}">重新评阅</button>`:''}
 ${steps}${old}
 ${tools.length?`<details><summary>操作与剪拼记录</summary>${tools.map(e=>`<p>${clock(e.at)}　${esc(e.note)}</p>`).join('')}</details>`:''}
 <details><summary>核对原题解法与变式</summary><p>${esc(t.solution)}</p><p>${esc(transfer.ask)}　${esc(transfer.method)}</p></details>
 <hr class="sep"><h3>建议课堂验证</h3><p>${esc(data.practice[t.point][1])}</p><p class="muted">可追问　${esc(report.next)}</p>
 <div class="actions"><button class="secondary" data-practice="${t.point}">发布同知识点变式</button><button class="primary" data-plan="${t.point}">调整课堂教学</button></div></section>`
}
function reportDetail(r,b){
 const source=b.source==='ai'?'DeepSeek 分析 · 供复核':b.source==='error'?'本机观察 · AI 暂未返回':data.connected&&!r.archived?'本机观察 · AI 评阅中':'本机观察'
 return `<article><div class="row"><h3>旧版五维记录</h3>${badge(source,b.source==='ai'?'good':'info')}</div>
 <small>${when(b.created)} 生成${b.revision>1?' · 已根据补答更新':''}　·　展开查看依据和追问</small>
 ${b.ratings.map((a,i)=>`<details data-keep="${b.id}-${i}"><summary>${dim[i]} ${badge(levels[a.level],['','info','warn','good'][a.level])}</summary><p>${esc(a.note)}</p>${(a.turns||[]).map(n=>b.evidence[n-1]).filter(Boolean).map(e=>'<blockquote>'+esc(e.value)+esc(e.unit)+' '+esc(e.words)+'</blockquote>').join('')}<p class="focus">建议追问　${esc(a.ask||b.next)}</p></details>`).join('')}
 ${b.source==='error'&&data.connected&&!r.archived?`<button class="secondary" data-retry="${b.key}">重新评阅</button>`:''}</article>`
}

function answerLines(list){
 return list.map((a,i)=>`<blockquote><small>第 ${i+1} 次提交 · ${when(a.at)}</small><p>${voiceTag(a.resultVoice)} ${esc(a.result)}</p>${voiceTag(a.whyVoice)} ${esc(a.why)}</blockquote>`).join('')
}
function published(){
 if(!data.extra.length)return '<p class="empty">发布后可以在这里查看提交情况和修改记录。</p>'
 return data.extra.map(t=>{
  const people=data.students.filter(p=>!t.to||t.to===p.id)
  return `<article><div class="row"><h3>${esc(t.title)}</h3>${badge(Object.keys(t.answers).length+' / '+people.length+' 已交','info')}</div>
  <small>${t.to?pupil(t.to):'全班'} · ${when(t.created)}</small><p>${esc(t.question)}</p>
  ${people.map(p=>t.answers[p.id]?`<details data-keep="${t.id}${p.id}"><summary>${p.name} · 已交 ${t.answers[p.id].length} 次</summary>${answerLines(t.answers[p.id])}</details>`:`<p class="muted">${p.name} · 待提交</p>`).join('')}</article>`
 }).join('')
}
function assignment(){
 return `<div class="dual"><section><h1>发布额外任务</h1><p class="muted">学生登录小镇后，在「额外任务」里作答。不会改变建筑进度。</p>
 <form id="assignForm"><label>发给<select name="to"><option value="">全班</option>${data.students.map(p=>`<option value="${p.id}">${p.name} · ${p.id}</option>`).join('')}</select></label>
 <label>选用变式<select id="template"><option value="">自己出题</option>${data.points.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></label>
 <label>任务名称<input name="title" maxlength="60" required placeholder="例如　给花园留一扇门"></label>
 <label>题目<textarea name="question" rows="6" maxlength="800" placeholder="写清条件，邀请孩子解释理由。" required></textarea></label>
 <button class="primary">发布任务</button></form></section>
 <section><h2>已发布任务</h2><div id="published">${published()}</div></section></div>`
}
function fill(id,to){
 const form=$('#assignForm').elements
 if(to!==undefined)form.to.value=to
 $('#template').value=id
 form.title.value=id?data.points.find(p=>p.id===id).name+' · 换个情境':''
 form.question.value=id?data.practice[id][1]:''
}
function priorities(){
 const entries=data.students.map(p=>({p,r:runs(p.id).find(r=>r.records.length)}))
 return data.points.map(pt=>{
  const list=entries.map(({p,r})=>({p,x:r?.skills.topics.find(t=>t.id===pt.id)})).filter(a=>a.x?.n)
  const names=s=>list.filter(a=>a.x.status===s).map(a=>a.p.name)
  return {...pt,n:list.length,miss:names('需再核实'),reason:names('理由待补'),check:names('待换题验证'),ready:names('证据较充分')}
 }).sort((a,b)=>b.miss.length-a.miss.length||b.reason.length-a.reason.length||b.check.length-a.check.length||b.n-a.n)
}
function overview(){
 return priorities().map(p=>`<button class="choice ${p.id===planPoint?'selected':''}" data-select="${p.id}"><b>${p.name}</b><small>${p.n?p.n+' 人尝试 · '+p.miss.length+' 人需核实 · '+p.reason.length+' 人待补理由':'尚无作答'}</small></button>`).join('')
}
function plan(){
 const list=priorities(),p=list.find(x=>x.id===planPoint)||list[0]
 planPoint=p.id
 const [action,question,solution]=data.practice[p.id]
 const groups=[['再检查做法',p.miss],['补讲理由',p.reason],['换题验证',p.check],['可请来示范',p.ready]]
 const intro=!p.n?'还没有学生尝试，可先用变式了解起点。':p.miss.length?'先请学生画图或复述条件，再核对不同做法。':p.reason.length?'先收集两种解释，让同桌指出关键一步。':'先独立完成变式，再互相解释理由。'
 return `<div class="dual"><section><h1>课堂调整</h1><p class="muted">每人取最近有作答的一轮，含路演记录。先看仍有错误的知识点，再看需要补讲理由的知识点。</p><div class="stack" id="overview">${overview()}</div></section>
 <div class="stack"><section><h2>${p.name} · 明天怎么教</h2>
 <div class="callout">${groups.filter(([,names])=>names.length).map(([s,names])=>`<p>${s}　${names.join('、')}</p>`).join('')||'暂无分组'}<small>分组依据当前备课时的记录，重新选择知识点可更新。</small></div>
 <h3>课堂变式</h3><p>${esc(question)}</p><details><summary>查看参考答案</summary><p>${esc(solution)}</p></details>
 <form id="planForm"><label>我的教学安排<textarea name="body" maxlength="1600" rows="6" required>${esc([intro,action,question].join('\n'))}</textarea></label>
 <div class="actions"><button class="primary">保存课堂调整</button><button type="button" class="secondary" data-practice="${p.id}">用变式布置任务</button></div></form></section>
 <section><h2>已保存的课堂调整</h2>${data.plans.map(a=>`<details data-keep="${a.id}"><summary>${esc(a.point)} · ${when(a.created)}</summary><p>${esc(a.body)}</p></details>`).join('')||'<p class="muted">仅教师可见</p>'}</section></div></div>`
}
document.addEventListener('change',e=>{
 if(e.target.id==='round'){follow=false;runId=e.target.value;picked='';display()}
 if(e.target.id==='template')fill(e.target.value)
})
document.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!b||b.type==='submit'&&b.form)return
 const d=b.dataset
 try{
  if(b.id==='exit'){await post('logout');location.replace('/');return}
  if(b.id==='disconnect'){
   await post('disconnect')
   await refresh()
   note('已断开模型，继续保留本机观察')
   return
  }
  if(!data)return
  if(d.page){if(tab===d.page)return;tab=d.page;if(tab==='plan')planPoint='';history.replaceState(null,'',location.pathname+(tab==='books'?'#books':''))}
  else if(d.person||d.follow){follow=!!d.follow;student=d.person||'';runId=topic=picked=''}
  else if('topic' in d){topic=d.topic;picked='';follow=false}
  else if(d.jump){topic='';picked=d.jump;display();$('#currentWork')?.scrollIntoView();return}
  else if(d.task){picked=d.task;follow=false}
  else if(d.select||d.plan){tab='plan';planPoint=d.select||d.plan}
  else if(d.practice){
   const to=tab==='feedback'?student:''
   tab='assign';display();fill(d.practice,to);window.scrollTo(0,0);return
  }else if(d.retry){b.disabled=true;accept(await post('retry',{run:latestRun().id,key:d.retry}))}
  else return
  display()
  if(d.page||d.plan)window.scrollTo(0,0)
 }catch(err){b.disabled=false;note(err.message)}
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const form=e.target,btn=form.querySelector('.primary'),values=Object.fromEntries(new FormData(form))
 const assign=form.id==='assignForm'
 btn.disabled=true
 try{
  if(!assign)values.point=data.points.find(p=>p.id===planPoint).name
  const d=await post(assign?'assign':'plan',values)
  accept(d)
  if(form.isConnected)display()
  note(assign?'已发布，学生可在小镇查看':'已保存课堂调整')
 }catch(err){note(err.message)}finally{btn.disabled=false}
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
refresh()
setInterval(refresh,2200)
})()
