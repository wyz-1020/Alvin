// The selected lesson is a preview. Only publication changes the active task.
let previewId=0,teacherStep=0
const unitCard=(rec=s)=>UNIT[rec.day-1]
const numLabel=n=>String(n).padStart(2,'0')
function validateDay(rec){
 if(rec.day==null)return true
 return Number.isInteger(rec.day)&&!!unitCard(rec)&&(!rec.responses||Array.isArray(rec.responses))&&(!rec.clues||Array.isArray(rec.clues))
}
function selectCard(id){
 if(!UNIT[id-1])return
 previewId=id;teacherStep=0
 if(dlg.open)dlg.close()
 unitTeacher()
}
function unitMap(){
 pop('单元知识图谱',`<p>按先修关系选课。点课名查看，发布后才会改变学生任务。</p>`+
 weeks.map((name,w)=>'<h3>第 '+(w+1)+' 周 · '+name+'</h3>'+UNIT.slice(w*5,w*5+5).map(c=>
 `<button class="listbtn" onclick="selectCard(${c.id})">${numLabel(c.id)}　${c.name}<span>${c.pre.length?'先修 '+c.pre.map(numLabel).join(' / '):'起点'} ›</span></button>`).join('')).join(''))
}
const teacherSteps=['发布任务','完成情况','明日变式']
function showTeacherStep(step){
 teacherStep=step
 unitTeacher()
 $('#step'+step)?.focus()
}
function unitTeacher(){
 const active=unitCard(),c=teacherStep===0?(UNIT[(previewId||s.day||1)-1]||UNIT[0]):active
 const title=c?'第 '+numLabel(c.id)+' 课　'+esc(c.name):'广场快速演示'
 main.className='desk teaching-desk'
 main.innerHTML=`<div class="course-bar">
  <h1>五年级数学 <span>多边形的面积与有趣的密铺</span></h1>
  <div class="room-actions">${groupAction()}<button class="quiet" onclick="teacherMore()">更多 <span aria-hidden="true">•••</span></button></div>
 </div>
 <section class="lesson-sheet">
  <div class="teacher-steps" role="group" aria-label="教学步骤">${teacherSteps.map((item,i)=>
   `<button id="step${i}" aria-pressed="${teacherStep===i}" onclick="showTeacherStep(${i})"><span>0${i+1}</span>${item}</button>`).join('')}</div>
  <div class="step-body">
   ${teacherStep===1?classTabs():''}${teacherStep===0?lessonPublisher(c):teacherStep===1&&townViews[classView]&&townHome()?'<div id="townProcess">'+townViews[classView]()+'</div>':`<div class="lesson-heading"><h2>${title}</h2><button class="quiet" onclick="publishedTask()">查看原题</button></div>
    ${teacherStep===1?visibleClass(s):verifyPanel(active)}`}
  </div>
 </section>`
 scheduleReviews()
}
function lessonPublisher(c){
 const active=c.id===s.day&&(s.assignedAt||s.dialogue?.turn||s.complete)
 return `<div class="lesson-heading">
 <label class="lesson-select"><select id="day" aria-label="选择课时" onchange="selectCard(+this.value)">
 ${weeks.map((w,i)=>`<optgroup label="第 ${i+1} 周 · ${w}">${UNIT.slice(i*5,i*5+5).map(q=>`<option value="${q.id}" ${q.id===c.id?'selected':''}>第 ${numLabel(q.id)} 课　${q.name}</option>`).join('')}</optgroup>`).join('')}</select></label>
 <div class="lesson-arrows"><button class="quiet" onclick="selectCard(${c.id-1})" ${c.id===1?'disabled':''}>‹ 上一课</button><button class="quiet" onclick="selectCard(${c.id+1})" ${c.id===UNIT.length?'disabled':''}>下一课 ›</button></div></div>
 <div class="lesson-prompt"><div class="task-copy">
 <small>${icon('place')}${esc(c.place)}</small>
 <p>${esc(c.task)}</p>
 <button class="quiet more-lesson" onclick="lessonNotes(${c.id})">查看备课提示　›</button>
 </div><div class="lesson-figure">${unitDiagram(c.id)}</div></div>
 ${dailyEditor(c)}
 <div class="step-end">
 <a class="quiet" href="#practice-${numLabel(c.id)}" target="_blank" rel="noopener" title="打开原题，不影响正式记录">临时试教 ↗</a>
 <button id="publish-day" class="primary" onclick="publishDay(${c.id})">${groupReady()&&group.auth?'全班':''}${active?'重新发布':'发布'}第 ${numLabel(c.id)} 课 ${icon('arrow')}</button></div>`
}
function publishedTask(){
 const c=unitCard()
 if(!c)return pop('广场快速演示',figure(...sets[s.id],0))
 pop(esc(c.name),'<p>'+esc(c.task)+'</p>'+unitDiagram(c.id)+(s.brief?'<p class="notice">'+esc(s.brief)+'</p>':''))
}
function teacherMore(){
 pop('教学工具',`<button class="listbtn" onclick="archive()">历史任务 <span>›</span></button>
 <button class="listbtn" onclick="materials()">上传教材 <span>内置资源 ›</span></button>
 <button class="listbtn" onclick="unitMap()">单元知识图谱 <span>20 课 ›</span></button>
 <button class="listbtn" onclick="download()">导出本机完整记录 <span>↓</span></button>
 ${s.day&&Object.keys(classmates(s.day)).length?'<button class="listbtn" onclick="dlg.close();clearClass()">清空第 '+numLabel(s.day)+' 课导入的摘要 <span>›</span></button>':''}
 <button class="listbtn" onclick="classicMode()">广场快速演示 <span>›</span></button>`)
}
function lessonNotes(id){
 const c=UNIT[id-1]
 pop('备课提示',`<small>${esc(c.source)}</small><h3>${esc(c.goal)}</h3>
 <p>${esc(c.solution)}</p><p>如果孩子答 ${c.wrong} ${c.unit}，可能${esc(c.misconception)}可以先问「${esc(c.hint)}」</p>
 <p class="notice">观察重点　${esc(c.evidence)}</p>
 <details class="ulist"><summary>艾文怎样追问</summary><p>${openQuestion(c)}</p><p>${TEACH_PLANS[id-1][2]}</p><p>${TEACH_PLANS[id-1][3]}</p><p>${changedQuestion(c)}</p></details>
 <details class="ulist"><summary>专家提示与挑战</summary><p>${esc(c.example)}</p>${challengeData(c).map(x=>'<p><b>'+x[0]+'</b>　'+x[1]+'<br>'+x[2]+'</p>').join('')}</details>
 <p>小镇建设　${esc(c.project)}</p>`)
}
function hasTaskWork(){
 return !!(s.complete||s.answered||s.logs.length||s.proof.length||s.note||s.dialogue?.pending.length||s.media?.length||s.tiles.length)
}
function archiveActive(approved=false){
 const {history,undo,...rest}=s
 if(hasTaskWork()){
  if(!approved&&!confirm('把当前学习记录存入历史，再发布新任务？'))return false
  history.unshift({...rest,date:new Date().toLocaleDateString()})
 }
 return true
}
function classicMode(){
 squareDraft={id:s.day?0:s.draft,title:s.day?fresh().title:s.custom??s.title}
 editSquare()
}
function newDay(c){
 return {...fresh(),day:c.id,title:c.name,responses:[],clues:[]}
}
// Recall only a completed, related lesson from this learner's local history.
function recallLesson(rec=s){
 const c=unitCard(rec)
 if(!c)return null
 const past=rec.history?.find(old=>old.complete&&c.pre.includes(old.day)&&old.dialogue?.turn)
 if(!past)return null
 const prior=unitCard(past)
 return {past,title:prior.name,line:'上次你教我「'+prior.name+'」，今天还能用上吗？'}
}
function recallDiary(){
 const memory=recallLesson()
 if(!memory)return
 pop('艾文记得的那堂课','<h3>'+esc(memory.title)+'</h3><p>'+esc(unitCard(memory.past).task)+'</p>'+speechReport(memory.past))
}
function publishDay(id,batch=null){
 if(group.pupil)return
 const draft=dailyDrafts.get(id)
 if(hasCredential(draft?.text||''))return msg('请先从任务中移除密钥。')
 if(!batch&&page==='教师'&&groupReady()&&group.auth)return publishClass(id,draft?.text||'')
 if(!archiveActive(!!batch))return
 const c=UNIT[id-1],art=s.stage===4&&id!==19?{tiles:s.tiles,color:s.color,builtDate:s.builtDate,stage:4,count:true}:{}
 s={...newDay(c),...art,still:s.still,history:s.history,learner:s.learner,
    batch:batch?.id,brief:batch?.brief||draft?.text||'',briefSource:draft?.text?draft.source:'原课任务',assignedAt:teachingDay()}
 dailyDrafts.delete(id)
 previewId=id
 roamReset();log('教师发布 · '+numLabel(id)+' '+c.name)
 if(page==='教师'){teacherStep=1;classView='lesson';unitTeacher();msg(batch?'全班任务已发布，请从学生入口打开各自任务。':'任务已发布，学生可在小镇找到艾文。')}
 else go('学生')
}
// Keep access to already submitted work saved by the previous version.
function previousLesson(){
 const c=unitCard()
 main.innerHTML=`<div class="bar"><button onclick="go('学生')">‹　回小镇</button><button onclick="challenge()">挑战屋</button></div>
 <section><small>已提交的讲解</small><h2>${c.name}</h2><p>${c.task}</p>${c.id===19?tiles():unitDiagram(c.id)}<p>${esc(s.explanation||'')}</p>${evidence()}
 <button onclick="diary()">成长日记</button> <button class="primary" onclick="publishDay(${c.id})">再教一遍</button></section>`
}
function validateMosaic(){
 const first=[0,1,6,7].map(i=>s.tiles[i])
 if(new Set(first).size<2)return feedback('第一组试试两种颜色吧。再点一块就能换色。')
 if(!Array.from({length:36},(_,i)=>s.tiles[i]===first[i%2+2*(Math.floor(i/6)%2)]).every(Boolean))
  return feedback('砖都铺上了，花纹还没对齐。检查前四格，再试试重复铺排。')
 s.builtDate=new Date().toDateString();s.undo=[];s.stage=4
 log('验收 · 36 块覆盖，2 × 2 双色图案重复 9 次。配色 '+(s.color+1)+' · 样片 '+first.join(''))
 finishTalk();draw();msg('广场铺好啦！回小镇看看你的作品吧。')
}
function challengeData(c){
 return [['十万个为什么',c.why,c.reasoning],['小小艾文',c.simple,c.evidence],['艾文出错啦','我算出 '+c.wrong+' '+c.unit+'。你能找到问题吗？',c.misconception+c.solution]]
}
function unitChallenges(){
 pop('挑战屋',challengeData(unitCard()).map(([name],i)=>`<button class="listbtn" onclick="unitChallenge(${i})">${name}<span>${s.practice.includes(i)?'讲过了':'试一试'} ›</span></button>`).join(''))
}
function unitChallenge(i){
 const c=unitCard(),[name,q,solution]=challengeData(c)[i]
 const owner=s
 pop(name,`<details><summary>回顾原题</summary><p>${esc(c.task)}</p>${unitDiagram(c.id)}</details><p>${esc(q)}</p>
 <div id="challengeChat" aria-live="polite"></div><textarea id="explain" maxlength="600" aria-label="挑战讲解" placeholder="用自己的话讲给我听"></textarea>
 <button class="primary" id="teachMore">讲给艾文听</button><div id="answer"></div>`)
 const box=$('#explain'),btn=$('#teachMore'),chat=$('#challengeChat'),out=$('#answer')
 const rounds=s.challenges??=[]
 let turn=rounds.findLast(t=>t.i===i&&!t.reply)
 const controller=new AbortController()
 dlg.addEventListener('close',()=>controller.abort(),{once:true})
 function follow(){
  chat.innerHTML='<p>我说　'+esc(turn.first)+'</p><p class="notice">艾文 · '+(turn.ai?'DeepSeek':'本机追问')+'　'+esc(turn.ask)+'</p>'
  btn.innerText='补充后看参考';btn.disabled=box.disabled=false;box.value='';box.focus()
 }
 if(turn)follow()
 btn.onclick=async()=>{
  const text=box.value.trim()
  if(!text||hasCredential(text)){out.innerText='请写一句自己的数学想法。';return}
  out.innerText=''
  if(turn){
   turn.reply=text
   if(!s.practice.includes(i))s.practice.push(i)
   log('挑战 · '+name+' · 补充讲解')
   btn.hidden=box.hidden=true
   out.innerText='我的补充　'+text+'\n\n'+(i===1?'检查一下　':'参考思路　')+solution
   return
  }
  btn.disabled=box.disabled=true;btn.innerText='艾文在想…'
  const response=liveModel.enabled?await modelCall({role:'alvin',goal:'detail',lesson:c.id,
   history:[{role:'alvin',text:name+'。'+q},{role:'kid',text}]},controller):null
  if(!btn.isConnected||!dlg.open||owner!==s||controller.signal.aborted)return
  const ai=response?.kind==='ask'
  const base=[TEACH_PLANS[c.id-1][3],'我还不懂，你能用身边的东西摆给我看，讲清第一步吗？',c.hint+' 我算错的是哪一步？'][i]
  turn={i,first:text,ask:ai?response.text:'你说“'+text.slice(0,22)+'”。'+base,ai}
  rounds.push(turn);log('挑战 · '+name+' · 首次讲解');follow()
 }
}
function unitBook(){
 const c=unitCard()
 pop('知识手册',`<h3>${c.name}</h3><p>${c.goal}</p>${unitDiagram(c.id)}<p>${c.hint}</p>
 <h3>回忆一下</h3><p>${c.pre.map(id=>UNIT[id-1].goal).join('。')||'每格有多大？数过的地方别重复数。'}</p>
 <h3>小镇建设清单</h3>${weeks.map((w,i)=>'<p>第 '+(i+1)+' 周 · '+w+'　'+new Set([s,...s.history].filter(r=>r.complete&&unitCard(r)?.week===i+1).map(r=>r.day)).size+' / 5 次讲解</p>').join('')}`)
}
