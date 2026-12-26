// Classroom sync only runs on the local class service. A downloaded file and a
// rehearsal never read class credentials, subscribe or submit.
const groupKey='alvin-class-owner-v1'
const group={
 enabled:document.querySelector('meta[name="alvin-class"]')?.content==='ready',
 pupil:!!document.querySelector('meta[name="alvin-pupil"]')?.content,
 seat:location.hash.match(/^#join\.([a-f0-9-]{36})\.([a-f0-9-]{36})$/),
 auth:null,data:null,loading:false,error:'',sending:null,ready:false,ack:'',status:'',retry:false
}
function groupReady(){return group.enabled&&!rehearsal&&!group.pupil}
function currentClass(r=s){return groupReady()&&group.data?.assignment?.id&&group.data.assignment.id===r.batch?group.data:null}
async function groupRequest(op,body={},keepalive=false){
 const auth=group.pupil?{room:group.seat[1],token:group.seat[2]}:group.auth
 const res=await fetch('/api/class',{method:'POST',headers:{'Content-Type':'application/json','X-Alvin':'1'},
  body:JSON.stringify({...auth,op,...body}),keepalive,signal:AbortSignal.timeout(12000)})
 const reply=await res.json()
 if(!res.ok)throw Object.assign(new Error(reply.error||'未同步'),{status:res.status})
 return reply
}
function classError(error){return error.status?error.message:'暂时连不上班级，正在重试。'}
function groupAction(){
 if(!groupReady())return ''
 const label=group.data?esc(group.data.title)+' · '+group.data.roster.length+' 人':group.auth?'班级连接中':'设置班级同步'
 return '<button class="quiet" id="roomButton" onclick="groupSettings()">'+label+' ›</button>'
}
function groupSettings(){
 if(!groupReady())return
 if(group.data)return showLinks()
 if(group.auth)return pop('班级同步','<p>'+esc(group.error||'正在读取班级记录…')+'</p><button onclick="refreshTeacher(true)">重新连接</button> <button onclick="detachRoom()">解除本机关联</button>')
 pop('班级同步',`<div class="room-setup"><p>为每个孩子生成专属入口。发布后，学生讲解、求助与改答会自动回到这台电脑。</p>
 <label>班级名称<input maxlength="28" id="classTitle" value="五年级数学"></label>
 <label>学生代号 <small>每行一人，也可以用逗号隔开</small>
 <textarea id="roster" rows="5" placeholder="例如　甲、乙、丙、丁、戊"></textarea></label>
 <p><button onclick="$('#roster').value='甲、乙、丙、丁、戊'">填入甲至戊五个代号</button></p>
 <small>请用化名。文字记录保存在教师电脑，照片、录音和黑板图留在学生设备。临时试教不加入班级。</small>
 <p role="status" id="groupError"></p><button id="createGroup" class="primary" onclick="createGroup()">创建班级</button></div>`)
}
async function createGroup(){
 if(group.auth||!groupReady())return
 const names=$('#roster').value.split(/[,，、\n]+/).map(n=>n.trim()).filter(Boolean),title=$('#classTitle').value.trim()
 const btn=$('#createGroup'),err=$('#groupError')
 if(!names.length||names.length>60||names.some(n=>n.length>16)||new Set(names).size!==names.length){err.textContent='请填写 1 至 60 个不同代号，每个最多 16 字。';return}
 if(hasCredential(title+names.join(' '))){err.textContent='请勿填入密钥。';return}
 btn.disabled=true
 try{
  localStorage.setItem(groupKey+'-test','1');localStorage.removeItem(groupKey+'-test')
  const data=await groupRequest('create',{names,title})
  group.auth={owner:data.owner,room:data.id}
  group.data=data
  localStorage.setItem(groupKey,JSON.stringify(group.auth))
  dlg.close();teacherStep=0;unitTeacher();msg('班级已建好，请选择课时并发布。')
 }catch(e){err.textContent=e.status?e.message:'请检查本机服务和浏览器存储权限。';btn.disabled=false}
}
function joinURL(seat){
 const d=group.data
 return (d.share||location.origin)+'/student#join.'+d.id+'.'+seat.token
}
function showLinks(){
 const d=group.data
 if(!d)return
 pop('学生入口',`<div class="room-setup"><b>${esc(d.title)} · ${d.roster.length} 人</b>
 <p>${d.share?'同一局域网内可以使用以下入口，请逐个私发。':'当前入口仅在这台电脑上使用。可在不同标签页使用，记录按代号分开。'}</p>
 ${d.assignment&&d.assignment.id!==s.batch?'<button onclick="resumeGroup()">回到本班任务</button>':''}
 <div class="seat-list">${d.roster.map((x,i)=>'<div><b>'+esc(x.name)+'</b><a href="'+esc(joinURL(x))+'" target="_blank" rel="noopener noreferrer">打开 ↗</a><button onclick="copySeat('+i+')">复制链接</button></div>').join('')}</div>
 <p id="groupError" role="status"></p>
 ${d.share?'<button onclick="changeLAN(false)">关闭局域网共享</button>':'<button onclick="lanOptions()">在同一 Wi-Fi 下使用</button>'}
 <div id="lanOptions"></div>
 <p><small>一个入口只给一人使用，下一课沿用原链接。持有链接可查看该代号当前的讲解。不要公开分享。</small></p>
 ${d.past.length?'<button onclick="pastGroups()">历次任务</button>':''}
 <details><summary>班级管理</summary><p>班级凭据保存在当前浏览器，请保留本站数据。</p><button onclick="deleteRoom()">删除班级和同步记录</button></details></div>`)
}
function resumeGroup(){
 const a=group.data?.assignment
 if(!a||!archiveActive())return
 dlg.close()
 s={...newDay(UNIT[a.day-1]),still:s.still,history:s.history,learner:s.learner,batch:a.id,brief:a.brief,assignedAt:new Date(a.created).toLocaleDateString()}
 previewId=a.day;teacherStep=1;save();unitTeacher()
}
async function copySeat(index){
 const value=joinURL(group.data.roster[index])
 try{await navigator.clipboard.writeText(value);$('#groupError').textContent='已复制 '+group.data.roster[index].name+' 的专属链接。'}
 catch{$('#groupError').innerHTML='<input aria-label="学生入口" readonly value="'+esc(value)+'">';$('#groupError input').select()}
}
async function lanOptions(){
 try{
  const {ips}=await groupRequest('addresses')
  $('#lanOptions').innerHTML=ips.length?`<p>只在可信的教学网络开启。局域网使用 HTTP 明文传输，请使用虚构记录。学生端使用本机题库，教师端和密钥设置不会对外开放。</p><select id="lanIP" aria-label="教师电脑地址">${ips.map(ip=>'<option>'+esc(ip)+'</option>').join('')}</select> <button onclick="changeLAN(true)">开启共享</button>`:'<p>未找到可用的局域网地址，请先连接 Wi-Fi。</p>'
 }catch(e){msg(classError(e))}
}
async function changeLAN(start){
 try{group.data.share=(await groupRequest(start?'share':'stop',start?{ip:$('#lanIP').value}:{})).share;showLinks()}
 catch(e){msg(classError(e))}
}
function detachRoom(){
 if(!confirm('解除本机的班级关联？你将不能再从本浏览器读取原班级。'))return
 localStorage.removeItem(groupKey);group.auth=group.data=null;dlg.close();teacherStep=0;unitTeacher()
}
async function deleteRoom(){
 if(!confirm('永久删除本班全部同步记录和历史任务？所有学生入口将失效。'))return
 try{
  await groupRequest('delete');localStorage.removeItem(groupKey);group.data=group.auth=null
  dlg.close();teacherStep=0;unitTeacher();msg('已删除班级，学生设备上的个人记录保留。')
 }catch(e){msg(classError(e))}
}
async function publishClass(day,brief){
 if(group.loading||!group.data)return msg('正在同步班级，请稍后再发。')
 const old=group.data.assignment
 if((old||hasTaskWork())&&!confirm('将现有任务存入历史，给全班发布第 '+numLabel(day)+' 课？'))return
 group.loading=true
 const b=$('#publish-day')
 if(b)b.disabled=true
 try{
  const data=await groupRequest('publish',{previous:old?.id||null,day,brief})
  group.data=data;group.error=''
  publishDay(day,data.assignment)
 }catch(e){msg(classError(e))}
 finally{group.loading=false;if(b)b.disabled=false}
}
async function refreshTeacher(show=false){
 if(!groupReady()||!group.auth||group.loading)return
 const auth=group.auth
 group.loading=true
 try{
  const data=await groupRequest('read',{since:group.data?.version})
  if(group.auth!==auth)return
  const change=!!data.id||!!group.error||data.share!==group.data?.share
  group.error=''
  if(data.id)group.data=data
  else if(group.data)group.data.share=data.share
  if(show)showLinks()
  if(page==='教师'&&change){
   if(teacherStep!==0){
    const open=$('.class-evidence')?.open,scroll=$('.student-list')?.scrollTop
    unitTeacher()
    if(open&&$('.class-evidence'))$('.class-evidence').open=true
    if(scroll&&$('.student-list'))$('.student-list').scrollTop=scroll
    if(data.id)refreshSeat()
   }
   else if($('#roomButton'))$('#roomButton').textContent=group.data.title+' · '+group.data.roster.length+' 人 ›'
  }
 }catch(e){
  group.error=classError(e)
  if(show)msg(group.error)
  if(page==='教师'&&teacherStep===1&&$('#classState'))$('#classState').textContent=group.error
 }finally{group.loading=false}
}
function classSeatRows(room){
 return Object.fromEntries(room.roster.filter(x=>room.rows[x.id]).map(x=>[x.id,factSummary(evidenceFacts(room.rows[x.id].record))]))
}
function classDimensions(room){
 const all=Object.values(room.rows).map(x=>ratedEvidence(x.record,x.assessment))
 if(!all.length)return ''
 return '<details class="class-evidence"><summary>五维观察 · 已收到 '+all.length+' 份</summary><div class="dim-matrix"><b>维度</b><b>充分</b><b>初步</b><b>待核实</b><b>暂无</b>'+
 dimensions.map((label,i)=>'<b>'+label+'</b>'+[3,1,2,0].map(k=>'<span>'+all.filter(a=>a[i].level===k).length+'</span>').join('')).join('')+'</div><small>优先采用已返回的 DeepSeek 评价，其余为本机观察。没有求助或纠错机会不扣分。</small></details>'
}
function classBoard(room,history=false){
 const rows=classSeatRows(room),n=room.roster.length,count=Object.keys(rows).length,done=Object.values(rows).filter(x=>x.confirmed).length
 return `<div class="row group-head"><b>${esc(room.title)}</b>${history?'':progressLabel(room)}</div>
 <div class="completion-summary"><div><strong>${done}</strong> / ${n} 人已完成</div>
 <span>进行中 ${count-done}　·　未开始 ${n-count}　·　求助过 ${Object.values(rows).filter(x=>x.help).length}</span>
 <progress max="${n}" value="${done}" aria-label="任务完成"></progress></div>
 ${history?'':reviewBanner()}
 ${classDimensions(room)}
 <div class="student-list">${room.roster.map((x,i)=>{
  const f=rows[x.id],label=!f?'未开始':f.confirmed?'已完成':'进行中'
  const status=!f?'未收到讲解':room.rows[x.id].assessment?'DeepSeek 已评':f.helpRepair?'求助后改对':f.corrected?'改对了数值':f.demonstration?'看过示范':f.wrong?'数值待核对':f.transfer?'回应了变式':f.help?'向专家求助':'有讲解'
  return '<div class="student-row"><b>'+esc(x.name)+'</b><span class="status-label '+(!f?'idle':f.confirmed?'done':'')+'">'+label+'</span><span>'+status+'</span>'+(f?'<button class="quiet" onclick="seatEvidence('+i+','+history+')">看五维 ›</button>':'<span></span>')+'</div>'
 }).join('')}</div>
 ${history?'':'<div class="step-end"><button class="quiet" onclick="showLinks()">学生入口</button><button class="primary" onclick="showTeacherStep(2)">看明日变式 '+icon('arrow')+'</button></div>'}`
}
function progressLabel(room){
 return '<small id="classState" role="status">'+esc(group.error||('自动同步中 · '+(room.share?'局域网':'本机')))+'</small>'
}
function pastGroups(){
 pop('历次班级任务',group.data.past.map((a,i)=>'<button class="listbtn" onclick="pastGroup('+i+')">'+numLabel(a.day)+'　'+esc(UNIT[a.day-1].name)+'<span>'+esc(new Date(a.created).toLocaleDateString())+' ›</span></button>').join(''))
}
async function pastGroup(index){
 try{
  const prev=await groupRequest('history',{assignment:group.data.past[index].id})
  group.prev={...prev,title:group.data.title,roster:group.data.roster}
  pop(esc(UNIT[prev.assignment.day-1].name),classBoard(group.prev,true))
 }catch(e){msg(classError(e))}
}
function seatEvidence(index,history=false){
 const room=history?group.prev:group.data,seat=room.roster[index],row=room.rows[seat.id]
 if(!row)return
 const rec=row.record
 pop(esc(seat.name)+' · '+esc(UNIT[rec.day-1].name),
  '<small>'+esc(new Date(row.updated).toLocaleString())+'　'+(rec.complete?'已完成':'进行中')+'</small><div '+(history?'':'id="reviewDetails" data-seat="'+seat.id+'"')+'>'+dimensionList(rec,row.assessment)+'</div>'+speechReport(rec)+
  (history?'<button onclick="pastGroup('+group.data.past.findIndex(x=>x.id===room.assignment.id)+')">返回本课</button>':''))
}
// 正在看某个学生时，标题、五维和逐句原话一起换成最新的
function refreshSeat(){
 const id=dlg.open&&$('#reviewDetails')?.dataset.seat,index=group.data.roster.findIndex(x=>x.id===id)
 if(index<0)return
 const open=[...dlg.querySelectorAll('details')].map(e=>e.open),top=dlg.scrollTop
 seatEvidence(index)
 dlg.querySelectorAll('details').forEach((e,i)=>{e.open=!!open[i]})
 dlg.scrollTop=top
}
// Student links have separate local stores. We send committed events only, never
// the text currently being composed, base64 attachments or unrelated history.
function pupilPacket(){
 const d=s.dialogue
 if(!d||(!d.turn&&!s.clues?.length))return null
 return {complete:!!s.complete,built:s.stage===4,responses:s.responses||[],clues:s.clues||[],flagged:d.flagged||'',
  events:d.events.map(e=>({role:e.role,key:e.key,text:e.text||'',action:e.action||'',at:e.at||''}))}
}
function syncStatus(text){
 group.status=text
 const label=$('#syncStatus')
 if(label)label.textContent=text
}
function persistPupil(){
 try{localStorage.setItem(key,JSON.stringify(s))}catch{localOK=false}
}
function pupilChanged(){
 if(!group.pupil||!group.ready||!s.batch||group.conflict)return
 const packet=pupilPacket()
 if(!packet||JSON.stringify(packet)===group.ack)return
 s.localChanges=true
 syncStatus('同步中…')
 if(!group.waiting){
  group.waiting=true
  Promise.resolve().then(()=>{group.waiting=false;flushPupil()})
 }
}
function flushPupil(){
 if(group.sending)return group.sending
 if(!group.ready||!s.localChanges||group.conflict)return
 const student=s,data=pupilPacket()
 if(!data)return
 const payload=JSON.stringify(data)
 group.sending=groupRequest('submit',{assignment:s.batch,base:s.serverRev||0,data},payload.length<18000)
 .then(reply=>{
  if(student!==s)return
  s.serverRev=reply.revision;group.ack=payload
  s.localChanges=JSON.stringify(pupilPacket())!==payload
  persistPupil()
  syncStatus(s.localChanges?'同步中…':s.complete?'已提交给老师':'进度已同步')
  group.retry=false
 }).catch(e=>{
  if(student!==s)return
  group.retry=true
  group.conflict=e.status===409
  syncStatus(e.status?e.message:'未同步 · 稍后重试')
 }).finally(()=>{
  group.sending=null
  if(!group.retry&&s.localChanges)flushPupil()
 })
 return group.sending
}
function studentGate(text,action=''){
 $('header').innerHTML='<b>Elvin小镇</b>'
 main.className='desk teaching-desk'
 main.innerHTML='<section class="join-room"><h2>'+esc(text)+'</h2>'+action+'</section>'
}
function studentStart(){
 if(!group.next?.assignment)return
 const packet=group.next,a=packet.assignment
 endVoice();cancelModel();dlg.close()
 group.ready=false
 if(s.batch!==a.id){
  const history=s.history||[]
  if(s.batch&&s.dialogue){const {history:unused,...prev}=s;history.unshift(prev)}
  const priorArt=s.stage===4&&a.day!==19?{stage:4,tiles:s.tiles,color:s.color,count:s.count,builtDate:s.builtDate}:{}
  s={...newDay(UNIT[a.day-1]),...priorArt,history,brief:a.brief,batch:a.id,learner:packet.id,serverRev:0}
 }
 if(packet.progress&&packet.revision>(s.serverRev||0)&&!s.localChanges){
  const r=packet.progress,d=r.dialogue
  const last=latestAsk(d)
  s={...s,complete:r.complete,clues:r.clues,responses:r.responses,serverRev:packet.revision,
   dialogue:{...makeLesson(unitCard()),...d,used:d.events.filter(e=>e.role==='alvin').map(e=>e.key),
    result:r.responses.at(-1),mode:r.complete?'done':['recap','supplement'].includes(last?.key)?'recap':'talk'}}
 }
 group.ack=s.localChanges?'':JSON.stringify(pupilPacket())
 group.name=packet.name;group.ready=true;group.retry=false;group.conflict=false
 group.status=s.localChanges?'等待同步':s.complete?'已提交给老师':s.serverRev?'进度已同步':'已连接老师'
 group.next=null
 go('学生','work')
}
async function pollPupil(){
 if(!group.pupil||!group.seat||group.checking||group.sending)return
 group.checking=true
 try{
  const next=await groupRequest('task',{revision:s.serverRev||0,assignment:s.batch})
  const a=next.assignment
  if(!a){
   studentGate(next.name+'，等老师发布任务吧','<p>收到任务后会自动显示在这里。</p>')
   return
  }
  if(!group.ready||s.batch!==a.id){
   const waiting=group.next?.assignment?.id===a.id
   group.next=next
   if(!group.ready&&s.batch===a.id)return studentStart()
   if(!group.ready&&waiting)return
   if(group.ready){
    syncStatus('有新任务 · 点击查看')
    if(!s.complete||dlg.open||s.note||liveModel.pending)return
    return studentStart()
   }
   const notice='开始后，老师会收到这次讲解的文字、教具操作和求助过程。照片、录音和黑板原图留在你的设备。老师使用 DeepSeek 评阅时会发送本课讲解文字。'+(liveModel.enabled?'艾文对话也会发送文字。':'')
   studentGate(next.name+'，请来教艾文！','<p>'+esc(next.title)+' · 第 '+numLabel(a.day)+' 课</p><h2>'+esc(UNIT[a.day-1].name)+'</h2><p>'+notice+'</p><button class="primary" onclick="studentStart()">开始讲解 →</button>')
   return
  }
  if(group.conflict){syncStatus('有其他设备的记录 · 点击处理');return}
  if(s.localChanges)return flushPupil()
  if(next.revision>s.serverRev){group.next=next;return studentStart()}
  syncStatus(s.complete?'已提交给老师':s.serverRev?'进度已同步':'已连接老师')
 }catch(e){
  if(group.ready)syncStatus(e.status?e.message:'未连接 · 正在重试')
  else{group.next=null;studentGate(classError(e))}
 }finally{group.checking=false}
}
function pupilStatus(){
 if(group.next?.assignment&&group.next.assignment.id!==s.batch){
  if(!s.complete&&!confirm('老师发布了新任务，打开后本次讲解会保存在本机。继续吗？'))return
  return studentStart()
 }
 if(group.conflict){
  if(!confirm('另一个设备已提交新内容。放弃本页未同步的部分，从老师那里重新读取？'))return
  group.ready=false;s.localChanges=false;s.serverRev=0;pollPupil();return
 }
 pop(esc(group.name)+' · '+esc(group.status),'<p>本课已发送的文字和求助记录会同步给老师。个人入口请不要转发。</p><p>'+(liveModel.enabled?'艾文使用 DeepSeek 对话。':'艾文使用本机题库。')+'</p><button onclick="dlg.close();pollPupil()">检查同步</button>')
}
function startGroup(){
 if(rehearsal)return
 if(group.pupil){
  if(!group.seat)return studentGate('请使用老师给你的专属入口。')
  pollPupil()
  setInterval(pollPupil,3000)
  window.addEventListener('online',pollPupil)
  window.addEventListener('hashchange',()=>location.reload())
  window.addEventListener('pagehide',()=>flushPupil())
 }else if(groupReady()){
  try{group.auth=JSON.parse(localStorage.getItem(groupKey)||'null')}catch{}
  // A single-computer demo can also keep the two views open in separate tabs.
  window.addEventListener('storage',event=>{
   if(page!=='教师'||group.auth||s.batch||event.key!==key||!event.newValue)return
   let latest
   try{latest=JSON.parse(event.newValue);if(!valid(latest)||latest.batch||latest.day!==s.day)return}catch{return}
   s=latest
   if(teacherStep===1)unitTeacher()
  })
  if(group.auth)refreshTeacher()
  setInterval(()=>{if(page==='教师'&&group.auth)refreshTeacher()},3000)
 }
}
