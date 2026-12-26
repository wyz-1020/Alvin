// Class summaries are separate from the current child's learning record.
const teacherService=!!document.querySelector('meta[name="alvin-teacher"]')
const focusNames=['动手演示','说清理由','辨析错误']
const dailyDrafts=new Map(),classCache=new Map()
const teachingDay=()=>new Date().toLocaleDateString('zh-CN')
function evidenceFacts(r){
 const c=taskCard(r),events=r.dialogue?.events||[]
 const turns=events.filter(e=>e.role==='kid'&&e.key!=='expertQuery')
 const values=(r.responses||[]).map(Number),wrongIndex=values.indexOf(c.wrong)
 const proof=r.proof?.at(-1)
 const pass=proof?(r.day?correctProof(c,proof):!!proof.ok):null
 // Mark this sequence only when all three actions are visible in order.
 const corrected=wrongIndex>=0&&values.slice(wrongIndex+1).includes(c.answer)
 let helpAfterError=false,seenError=false,helpRepair=false
 if(corrected&&r.clues?.length)for(const e of events){
  if(e.role==='expert'&&seenError)helpAfterError=true
  if(e.role!=='kid'||['expertQuery','change','recheck','revise'].includes(e.key))continue
  const n=extractConclusion(c,e.text)
  if(n===c.wrong&&['open','result'].includes(e.key))seenError=true
  if(n===c.answer&&seenError){helpRepair=helpAfterError;break}
 }
 return {turns,proof,pass,first:turns[0],last:turns.at(-1),
  help:(r.clues||[]).length,demonstration:!!r.clues?.includes(2),
  wrong:wrongIndex>=0,corrected,helpRepair,
  transfer:turns.some(t=>['change','recheck'].includes(t.key)),
  confirmed:!!r.complete}
}
function factSummary(f){
 return {help:f.help>0,demonstration:f.demonstration,wrong:f.wrong,corrected:f.corrected,helpRepair:f.helpRepair,
  transfer:f.transfer,tested:!!f.proof,pass:f.pass===true,confirmed:f.confirmed,spoken:!!f.first}
}
const classFields=['help','demonstration','wrong','corrected','helpRepair','transfer','tested','pass','confirmed','spoken']
function validSummary(item){
 return !!item&&classFields.every(k=>typeof item[k]==='boolean')&&(!item.pass||item.tested)&&(!item.corrected||item.wrong)&&(!item.demonstration||item.help)&&(!item.helpRepair||item.help&&item.corrected)
}
function validLearner(id){return typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)}
function learnerId(){
 if(!validLearner(s.learner)){s.learner=crypto.randomUUID();save()}
 return s.learner
}
function reportKey(day){return key+'-class-v1-'+day}
function classmates(day){
 if(!classCache.has(day)){
  let records={}
  if(!rehearsal)try{
   const data=JSON.parse(localStorage.getItem(reportKey(day))||'{}')
   records=Object.fromEntries(Object.entries(data).filter(([id,row])=>validLearner(id)&&validSummary(row)))
  }catch{}
  classCache.set(day,records)
 }
 return classCache.get(day)
}
function storeClass(day,rows){
 classCache.set(day,rows)
 if(!rehearsal)try{localStorage.setItem(reportKey(day),JSON.stringify(rows))}catch{return false}
 return true
}
function classRows(r=s){
 const room=currentClass(r)
 if(room)return classSeatRows(room)
 const rows=r.day?{...classmates(r.day)}:{}
 const facts=evidenceFacts(r)
 if(facts.first||facts.proof||facts.help||facts.confirmed)rows[r.learner||'this-device']=factSummary(facts)
 return rows
}
function collectStats(r=s){
 const rows=Object.values(classRows(r))
 return {total:rows.length,...Object.fromEntries(classFields.map(k=>[k,rows.filter(item=>item[k]).length]))}
}
function visibleClass(r){
 const room=currentClass(r)
 if(room)return classBoard(room)
 if(groupReady()&&group.data?.assignment)return '<p>本班有新的任务记录。</p><button onclick="resumeGroup()">查看本班任务</button>'
 if(groupReady()&&r.batch&&group.auth&&!group.data)return '<p id="classState">'+esc(group.error||'正在读取班级记录…')+'</p><button onclick="refreshTeacher()">刷新</button>'
 const stats=collectStats(r),rows=Object.entries(classRows(r)),local=r.learner||'this-device'
 const received=stats.total,done=stats.confirmed
 const summary=received?`<div class="completion-summary">
 <div><strong>${done}</strong> / ${received} 份已完成</div>
 <span>进行中 ${received-done}　·　求助过 ${stats.help}　·　改对过 ${stats.corrected}</span>
 <progress aria-label="已完成的记录" max="${received}" value="${done}"></progress></div>
 <div class="student-list">${rows.sort(([a],[b])=>a===local?-1:b===local?1:a.localeCompare(b)).map(([id,row])=>{
  const here=id===local
  const status=row.helpRepair?'求助后改对':row.corrected?'改对了数值':row.wrong?'数值待核对':row.transfer?'已回应追问':row.help?'有求助':row.spoken?'有讲解':'有记录'
  return `<div class="student-row"><b>${here?'本机学生':'学生 · '+esc(id.slice(0,8))}</b>
    <span class="status-label ${row.confirmed?'done':''}">${row.confirmed?'已完成':'进行中'}</span>
    <span>${status}</span>
    ${here?'<button class="quiet" id="showWork" onclick="showWork()">看过程 ›</button>':'<button class="quiet" onclick="showSummary(\''+id+'\')">看摘要 ›</button>'}</div>`
 }).join('')}</div>`:
 '<div class="waiting-work">'+bot(true)+'<div><h3>等孩子来教艾文</h3><p>收到第一条讲解或求助后，这里会显示进度。</p></div></div>'
 return reviewBanner()+summary+`<div class="step-end">
 <div>${r.day?'<button class="quiet" onclick="document.getElementById(\'importRecords\').click()">导入学生摘要</button><input id="importRecords" type="file" hidden multiple accept=".json" onchange="importClass(this)">':''}</div>
 <button class="primary" onclick="showTeacherStep(2)">看明日变式 ${icon('arrow')}</button></div>
 <small class="count-hint">${rehearsal?'临时试教，刷新后清空。':r.day?'只统计本机和已导入的档案，同一份档案计一次。':'这里显示广场演示的本机记录。'}</small>`
}
function showSummary(id){
 const item=classmates(s.day)[id]
 if(!item)return
 pop('学生 · '+esc(id.slice(0,8)),`<p>${item.confirmed?'已完成':'进行中'}　·　${item.spoken?'已记录讲解':'未记录讲解'}</p>
 <p>${item.help?'曾求助专家'+(item.demonstration?'，看过完整示范':''):'未记录到产品内求助'}。</p>
 <p>${item.helpRepair?'求助后改对了数值。':item.corrected?'有改对数值的过程。':item.wrong?'出现过典型错误，建议当面核对。':''}${item.transfer?'回应过变式问题。':'还没有变式讲解。'}</p><small>摘要不包含原话、图片或录音。</small>`)
}
function showWork(){
 pop('本机学生 · '+esc(s.title),`<div id="reviewDetails" data-seat="local">${dimensionList(s,localReview())}</div><div id="assessmentView">${s.day?assessmentPanel():''}</div>${report()}`)
}
function downloadData(data,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function exportSummary(){
 if(!s.day)return
 const f=evidenceFacts(s)
 if(!f.first&&!f.proof&&!f.help)return msg('还没有本课学习记录。')
 const learner=learnerId()
 downloadData({type:'alvin-summary-v1',day:s.day,learner,trial:!!rehearsal,summary:factSummary(f)},
  'Elvin-'+numLabel(s.day)+'-'+learner.slice(0,8)+'.json')
}
function importRow(data,day,trial){
 if(!data||data.day!==day||!!data.trial!==trial||!validLearner(data.learner))return
 let row
 if(data.type==='alvin-summary-v1')row=data.summary
 else if(Array.isArray(data.proof)&&Array.isArray(data.logs)&&validSpeech(data)&&validateDay(data))row=factSummary(evidenceFacts(data))
 if(!validSummary(row)||!row.spoken&&!row.help&&!row.tested)return
 return Object.fromEntries(classFields.map(k=>[k,row[k]]))
}
async function importClass(el){
 const owner=s,day=s.day,rows={...classmates(day)}
 let added=0,updated=0,skip=0
 for(const file of el.files){
  try{
   if(file.size>10*1024*1024)throw Error()
   const data=JSON.parse(await file.text()),item=importRow(data,day,!!rehearsal)
   if(!item||data.learner===owner.learner)throw Error()
   if(rows[data.learner])updated++
   else added++
   rows[data.learner]=item
  }catch{skip++}
 }
 if(s!==owner||!el.isConnected)return
 const saved=storeClass(day,rows)
 unitTeacher()
 msg('新增 '+added+' 份，更新 '+updated+' 份，跳过 '+skip+' 份'+(saved?'':'。存储已满，仅本次可用'))
}
function clearClass(){
 if(confirm('仅清空本课导入的班级摘要？本机学习记录将保留。')){
  storeClass(s.day,{});unitTeacher()
 }
}
function correctProof(c,x){
 return ['string','number'].includes(typeof x.value)&&String(x.value).trim()!==''&&Number(x.value)===verification(c,x.variant).result
}
function proofLine(r,x){
 const item=unitCard(r)?verification(unitCard(r),x.variant):null
 const ok=item?correctProof(unitCard(r),x):x.ok
 return '<p class="line">'+esc(x.time)+'　'+esc(item?.check||checks[x.q]?.[0])+'　作答 '+esc(x.value)+'　'+(ok?'✓ 数值正确':'待复习')+(x.reason?'<br>依据　'+esc(x.reason):'')+'</p>'
}
function teachingPlan(c,focus){
 const steps=['请你边操作边讲，指出图上和算式对应的地方。','能用自己的话讲一讲为什么这样算吗？','请你找出最容易弄错的一步，教我怎样检查。']
 return '我要在'+c.place+'完成今天的任务。'+steps[focus]
}
function dailyEditor(c){
 const plan=dailyDrafts.get(c.id)
 return `<details class="plan-box" ${plan?'open':''}><summary>补充讲解要求 <small id="planSource">${plan?.source||'选填'}</small></summary>
 <div class="teacher-actions"><select id="lessonFocus" aria-label="讲解重点">${focusNames.map((n,i)=>'<option value="'+i+'" '+(i===(plan?.focus||0)?'selected':'')+'>'+n+'</option>').join('')}</select>
 <button id="generatePlan" onclick="generatePlan(${c.id})">${liveModel.enabled&&teacherService?'AI 生成要求':'生成讲解要求'}</button></div>
 <textarea id="lessonBrief" rows="2" maxlength="160" aria-label="讲解要求" placeholder="例如，请用两张纸片边拼边讲。" oninput="editPlan(${c.id})">${esc(plan?.text||'')}</textarea></details>`
}
function editPlan(id){
 dailyDrafts.set(id,{text:$('#lessonBrief').value.trim(),focus:+$('#lessonFocus').value,source:'教师编辑'})
 $('#planSource').textContent='教师编辑'
}
async function teacherRequest(button,payload){
 if(!liveModel.enabled||!teacherService)return {error:'正在使用本机规则'}
 const controller=new AbortController(),label=button.innerText
 button.disabled=true;button.innerText='正在生成…'
 try{return await modelCall(payload,controller)}
 finally{button.disabled=false;button.innerText=label}
}
async function generatePlan(id){
 const btn=$('#generatePlan'),focus=+$('#lessonFocus').value,old=$('#lessonBrief').value
 const res=await teacherRequest(btn,{role:'plan',lesson:id,focus})
 if(!btn.isConnected||+$('#lessonFocus').value!==focus||$('#lessonBrief').value!==old)return
 const ai=res.kind==='plan'
 const text=ai?res.text:teachingPlan(UNIT[id-1],focus)
 const source=ai?'DeepSeek 草稿':'本机草稿'
 dailyDrafts.set(id,{text,focus,source})
 $('#lessonBrief').value=text;$('#planSource').textContent=source
 if(!ai&&liveModel.enabled)msg(res.error+'，已生成本机草稿。')
}
function recommendLocal(stats){
 const n=stats.total
 if(!n)return {pick:0,text:'还没有收到讲解。先换个情境，听孩子说出第一步。'}
 if(stats.wrong>stats.corrected)return {pick:1,text:'有 '+(stats.wrong-stats.corrected)+' 份出现过典型错数，尚未看到改对的记录。建议换个问法，听听孩子卡在哪一步。'}
 if(stats.helpRepair)return {pick:1,text:'有 '+stats.helpRepair+' 份在求助后改对了数值。明天可以先收起提示，听听孩子怎么解释。'}
 if(stats.corrected)return {pick:1,text:'有 '+stats.corrected+' 份改对了数值。换一种问法，看看孩子能否说清当时改了哪一步。'}
 if(stats.demonstration)return {pick:1,text:'有 '+stats.demonstration+' 份看过完整示范。换个条件，让孩子用自己的话讲一遍。'}
 if(stats.confirmed===n&&stats.transfer===n)return {pick:1,text:'收到的 '+n+' 份记录均已完成，也都回应过变式。明天可以让孩子比较两种解法。'}
 return {pick:0,text:'收到 '+n+' 份记录，已有 '+stats.confirmed+' 份完成。先用相近的问题，请孩子说清算式里每个量的意思。'}
}
function suggestedCheck(r=s){
 const stats=collectStats(r)
 return r.suggestion?.stamp===JSON.stringify(stats)&&[0,1].includes(r.suggestion.pick)?r.suggestion:recommendLocal(stats)
}
function chosenCheck(r=s){
 return [0,1].includes(r.variant)&&r.variantStamp===JSON.stringify(collectStats(r))?r.variant:suggestedCheck(r).pick
}
function verifyPanel(c){
 const recommended=suggestedCheck(),chosen=chosenCheck(),selected=chosen===recommended.pick
 const old=checks[s.lesson??recommendedSquare()]
 const item=c?verification(c,chosen):{check:old[1],review:old[3]}
 const room=currentClass(),needs=room?Object.values(room.rows).filter(x=>ratedEvidence(x.record,x.assessment)[3].level===2).length:0
 const ai=c&&teacherService&&liveModel.enabled&&collectStats().total>0
 const label=!c?'课堂建议':!selected?'教师选题':recommended.ai?'DeepSeek 推荐':'根据完成情况推荐'
 const why=!c?old[4]:selected?recommended.text:'已换到另一道同课变式。可以先请学生说说新题和原题哪里不同。'
 return `<div class="variant-intro"><small>${label}</small><p>${esc(why)}</p></div>
 ${needs?'<p class="notice">'+needs+' 份变式讲解还要核对依据。可以请孩子先解释原题和新题哪些条件不同。</p>':''}
 <article class="tomorrow"><small>${icon('book')} 明天可以这样问</small>
 <p id="tomorrowQuestion">${esc(item.check)}</p>
 <details><summary>参考解法与追问</summary><p>${esc(item.review)}</p>${c?'<p><b>追问</b>　'+esc(variantPrompt(c,chosen))+'</p>':''}</details></article>
 <div class="step-end"><div class="question-actions">
 <button class="quiet" onclick="${c?'chooseVariant('+(1-chosen)+')':'switchSquare()'}">${selected||!c?'换一题':'回到推荐题'}</button>
 ${ai?'<button class="quiet" id="suggestCheck" onclick="recommendAI()">AI 推荐</button>':''}</div>
 <button id="copyQuestion" class="primary" onclick="copyQuestion()">复制题目</button></div>`
}
async function copyQuestion(){
 const node=$('#tomorrowQuestion')
 try{await navigator.clipboard.writeText(node.textContent);msg('已复制题目，不含参考解法。')}
 catch{
  if(!node.isConnected)return
  const range=document.createRange(),selection=window.getSelection()
  range.selectNodeContents(node);selection.removeAllRanges();selection.addRange(range)
  msg('题目已选中，请手动复制。')
 }
}
function switchSquare(){s.lesson=((s.lesson??recommendedSquare())+1)%checks.length;save();unitTeacher()}
function chooseVariant(n){s.variant=n;s.variantStamp=JSON.stringify(collectStats());save();unitTeacher()}
async function recommendAI(){
 const button=$('#suggestCheck'),owner=s,stats=collectStats()
 const res=await teacherRequest(button,{role:'recommend',lesson:s.day,stats})
 if(!button.isConnected||s!==owner)return
 if(res.kind!=='recommend')return msg(res.error+'，保留已有推荐。')
 s.suggestion={ai:true,text:res.text,pick:res.pick,stamp:JSON.stringify(stats)}
 delete s.variant;delete s.variantStamp;save();unitTeacher()
}
function turnLabel(t){
 return t?.text||t?.files?.map(f=>f.kind).join('、')||'尚未观察'
}
function assessmentPanel(){
 const f=evidenceFacts(s),latest=s.observation
 const ai=teacherService&&liveModel.enabled&&f.turns.some(t=>t.text)
 const current=latest&&latest.turn===f.turns.length&&latest.help===f.help&&latest.tests===s.proof.length
 return `<div class="observations"><div class="row"><b>孩子是怎样改讲的</b><small>${f.turns.length} 次表达</small></div>
 <p><b>首次</b>　${esc(turnLabel(f.first))}</p>
 <p><b>求助</b>　${f.help?'共 '+f.help+' 次'+(f.demonstration?'，含完整示范':''):'未记录到产品内求助'}</p>
 ${f.turns.length>1?'<p><b>最近</b>　'+esc(turnLabel(f.last))+'</p>':''}
 <p>${f.helpRepair?'出现典型错数后向专家求助，随后改为正确数值。':f.corrected?'出现典型错数后改为正确数值。':''}${f.transfer?'已回应变式，请核对理由。':'尚未看到变式讲解。'}</p>
 ${ai?'<button id="askAssessment" onclick="assessAI()">AI 分析这次讲解</button><small>发送本课最多十条讲解文字、求助层级和以往课堂作答结果（如有）。</small>':'<small>'+(teacherService&&liveModel.enabled?'收到文字讲解后可以分析原话。':'本机记录汇总。连接 DeepSeek 后，可以结合讲解原话辅助分析。')+'</small>'}
 ${current?'<div class="notice"><b>DeepSeek 观察 · 供教师复核</b><p>原话　“'+esc(latest.quote)+'”</p>'+esc(latest.text)+'</div>':''}
 <label>教师复核与下次追问<textarea rows="2" maxlength="350" oninput="s.teacherNote=this.value;save()" placeholder="写下课堂上需要核对的一步…">${esc(s.teacherNote||'')}</textarea></label>
 </div>`
}
async function assessAI(){
 const btn=$('#askAssessment'),owner=s,f=evidenceFacts(s)
 const words=f.turns.map(t=>t.text).filter(Boolean)
 const turns=words.length>10?[words[0],...words.slice(-9)]:words
 const output=await teacherRequest(btn,{role:'analysis',lesson:s.day,turns,help:s.clues,proof:f.pass})
 if(s!==owner||!btn.isConnected||!dlg.open)return
 if(output.kind!=='analysis'||!turns.some(t=>t.includes(output.quote)))return msg(output.error||'没有找到对应原话，请核对逐句记录。')
 s.observation={quote:output.quote,text:output.text,turn:f.turns.length,help:f.help,tests:s.proof.length}
 save();$('#assessmentView').innerHTML=assessmentPanel()
}

// Only the connected teacher view submits observations. A pupil link never
// carries an owner token. Imported summaries have no text to assess.
const reviewQueue={running:false,timer:null,errors:new Map(),local:null}
function localReviewEvents(){
 const events=(s.dialogue?.events||[]).filter(e=>['kid','expert','alvin'].includes(e.role)&&e.key!=='expertQuery'&&
  !(e.role==='alvin'&&['recap','done','supplement'].includes(e.key)))
 // Empty text keeps the original student turn numbering in a long session.
 return events.map((e,i)=>({role:e.role,key:e.key,text:i<4||i>=events.length-26?(e.text||'').slice(0,250):''}))
}
function localReviewKey(){
 return JSON.stringify([s.day,localReviewEvents()])
}
function localReview(){
 return reviewQueue.local?.key===localReviewKey()?reviewQueue.local.value:null
}
function reviewTargets(){
 if(rehearsal||!teacherService||group.pupil)return []
 const hasText=r=>r.dialogue?.events?.some(e=>e.role==='kid'&&e.key!=='expertQuery'&&e.text?.trim())
 const room=currentClass()
 if(room)return room.roster.flatMap(({id})=>{
  const row=room.rows[id]
  if(!row||!hasText(row.record))return []
  return [{id,key:room.assignment.id+'-'+id+'-'+row.revision,value:row.assessment,
   payload:{role:'five',lesson:row.record.day,...group.auth,seat:id,assignment:room.assignment.id,revision:row.revision}}]
 })
 if(!s.day||s.batch||!hasText(s)||group.data?.assignment)return []
 return [{id:'local',key:localReviewKey(),value:localReview(),payload:{role:'five',lesson:s.day,events:localReviewEvents()}}]
}
function reviewBanner(){
 const rows=reviewTargets()
 if(!rows.length)return ''
 const done=rows.filter(x=>x.value).length
 const error=rows.find(x=>!x.value&&reviewQueue.errors.has(x.key))
 const status=done===rows.length?'已收到全部评价':!liveModel.enabled?'未连接 · 未评阅的记录显示本机观察':
  error?reviewQueue.errors.get(error.key)+' 暂用本机观察。':'正在评阅 · 先显示本机观察'
 const action=!liveModel.enabled&&done<rows.length?'<a class="btn" href="/connect">连接 DeepSeek</a>':
  error?'<button class="quiet" onclick="retryReviews()">重试未完成的评价</button>':''
 return '<div class="review-banner" role="status"><div><b>DeepSeek 五维评价　'+done+' / '+rows.length+'</b><small>'+esc(status)+'</small></div>'+action+'</div>'
}
function retryReviews(){
 reviewQueue.errors.clear()
 unitTeacher()
}
function scheduleReviews(){
 if(page!=='教师'||teacherStep!==1||rehearsal||!teacherService||group.pupil)return
 const panel=dlg.open?$('#reviewDetails'):null
 if(panel?.dataset.seat){
  const id=panel.dataset.seat
  const row=id==='local'?{record:s,assessment:localReview()}:currentClass()?.rows[id]
  if(row){
   const open=Array.from(panel.querySelectorAll('details'),el=>el.open)
   panel.innerHTML=dimensionList(row.record,row.assessment)
   panel.querySelectorAll('details').forEach((el,i)=>el.open=!!open[i])
  }
 }
 if(!liveModel.enabled||reviewQueue.running||reviewQueue.timer)return
 if(!reviewTargets().some(x=>!x.value&&!reviewQueue.errors.has(x.key)))return
 reviewQueue.timer=setTimeout(runNextReview,650)
}
async function runNextReview(){
 reviewQueue.timer=null
 if(page!=='教师'||teacherStep!==1||!liveModel.enabled||reviewQueue.running)return
 const job=reviewTargets().find(x=>!x.value&&!reviewQueue.errors.has(x.key))
 if(!job)return
 reviewQueue.running=true
 try{
  const out=await modelCall(job.payload,new AbortController())
  if(!reviewTargets().some(x=>x.key===job.key))return
  if(out.kind==='five'&&out.ratings?.length===5){
   if(job.id==='local')reviewQueue.local={key:job.key,value:out}
   else currentClass().rows[job.id].assessment=out
  }else reviewQueue.errors.set(job.key,out.error||'暂时没有收到五维评价。')
 }catch{
  reviewQueue.errors.set(job.key,'暂时未能读取评价。')
 }finally{
  reviewQueue.running=false
  if(page==='教师'&&teacherStep===1){
   const open=$('.class-evidence')?.open,scroll=$('.student-list')?.scrollTop
   unitTeacher()
   if(open&&$('.class-evidence'))$('.class-evidence').open=true
   if(scroll&&$('.student-list'))$('.student-list').scrollTop=scroll
  }
 }
}
