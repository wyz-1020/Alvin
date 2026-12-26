// Only the locally served student page carries this marker. Standalone HTML stays offline.
window.CampusPlayer=(()=>{
 const meta=document.querySelector('meta[name="elvin-player"]')
 if(!meta)return null
 const student=meta.content,demo=!!window.GARDEN_DEMO
 let lessons={},connected=false,checking=false
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const store='elvin-pending-'+student+(demo?'-demo':'')
 let run='',revision=0,queued='',sent='',sending=null,timer,blocked='',status='已同步',extra=[],dialog,ready=false
 async function post(op,data={},leaving=false){
  const body=JSON.stringify({op,student,demo,...data})
  const res=await fetch('/api/player',{method:'POST',headers:{'Content-Type':'application/json','X-Alvin':'1'},
   body,keepalive:leaving&&body.length<15000,signal:AbortSignal.timeout(['coach','respond'].includes(op)?18000:11000)})
  const p=await res.json()
  if(!res.ok){
   if([401,409].includes(res.status)){blocked=p.error;show('请刷新')}
   throw Error(p.error)
  }
  return p
 }
 const pending=()=>extra.filter(x=>!x.answer?.length).length
 function show(value){
  status=value
  const label=document.getElementById('cpStatus'),count=document.getElementById('cpCount')
  if(label)label.textContent=status
  if(count){count.textContent=pending()?String(pending()):'';count.hidden=!pending()}
 }
 function buttons(){
  return '<button type="button" id="cpTasks" onclick="CampusPlayer.tasks()">额外任务<span id="cpCount" '+(pending()?'':'hidden')+'>'+(pending()||'')+'</span></button>'+
   '<button type="button" id="cpAccount" onclick="CampusPlayer.account()">'+esc(meta.dataset.name)+'<small id="cpStatus">'+esc(status)+'</small></button>'
 }
 function persist(){
  try{if(queued)localStorage.setItem(store,JSON.stringify({run,revision,queued}));else localStorage.removeItem(store)}catch{}
 }
 async function flush(leaving=false){
  if(checking)return
  if(sending)return sending
  if(!queued||blocked)return
  const body=queued;show('同步中')
  sending=post('sync',{state:JSON.parse(body),run,revision},leaving).then(r=>{
   run=r.run;revision=r.revision;sent=body
   if(queued===body)queued=''
   persist();show(queued?'同步中':'已同步')
  }).catch(e=>{show(blocked?'请刷新':'待重试')}).finally(()=>{
   sending=null
   if(queued&&!blocked){clearTimeout(timer);timer=setTimeout(()=>flush(),body===queued?3000:60)}
  })
  return sending
 }
 function save(s){
  if(!ready||blocked)return
  // Keep unsubmitted typing off the server. Preserve the expected draft shape for the game.
  const body=JSON.stringify(s,(k,v)=>k==='draft'?(typeof v==='string'?'':{}):v)
  if(body===queued||(!queued&&body===sent))return
  queued=body;persist();show('同步中');clearTimeout(timer);timer=setTimeout(()=>flush(),110)
 }
 function modal(title,html){
  if(!dialog){
   dialog=document.createElement('dialog');dialog.className='cpWindow';document.body.appendChild(dialog)
   dialog.addEventListener('keydown',e=>e.stopPropagation())
  }
  dialog.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" aria-label="关闭" id="cpClose">×</button></header>'+html+'<p id="cpError" role="alert"></p>'
  dialog.querySelector('#cpClose').onclick=()=>dialog.close()
  if(!dialog.open)dialog.showModal()
 }
 const error=e=>dialog.querySelector('#cpError').textContent=e.message||'请检查网络后重试。'
 async function refresh(){
  if(blocked||!ready)return
  try{
   const r=await post('inbox'),old=extra[0]?.key
   extra=r.extra;connected=r.connected;show(status)
   document.querySelectorAll('.ttHelper small').forEach(el=>el.textContent=connected?'专家提示不占轮次':'未连接模型 · 可用本机提示')
   if(old!==extra[0]?.key&&extra.length)window.Garden?.toast('老师发来了一份额外任务')
  }catch{}
 }
 async function tasks(){
  await refresh()
  modal('老师的额外任务',extra.length?extra.map((x,i)=>'<button class="cpItem" data-extra="'+i+'"><span><b>'+esc(x.title)+'</b><small>'+esc(new Date(x.created).toLocaleDateString())+'</small></span><em>'+(x.answer?.length?'已提交 ›':'去完成 ›')+'</em></button>').join(''):'<p>老师还没有发布新任务，先去修小镇吧。</p>')
  const shown=extra
  dialog.querySelectorAll('[data-extra]').forEach(b=>b.onclick=()=>answer(shown[Number(b.dataset.extra)]))
 }
 function answer(x){
  const prev=x.answer?.at(-1)
  modal(x.title,'<p class="cpQuestion">'+esc(x.question)+'</p><form><label>我的答案<input name="result" maxlength="220" required value="'+esc(prev?.result)+'"></label>'+
   '<label>我为什么这样想<textarea required name="why" maxlength="800" rows="4" placeholder="你用了哪些条件？请把做法讲给艾文。">'+esc(prev?.why)+'</textarea></label>'+
   '<button class="cpOK">'+(prev?'提交新想法':'交给老师')+'</button></form>')
  for(const box of dialog.querySelectorAll('input,textarea'))TownVoice.bind(box)
  dialog.querySelector('form').onsubmit=async e=>{
   e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true
   try{
    extra=(await post('answer',{key:x.key,result:f.elements.result.value,why:f.elements.why.value,
     resultVoice:TownVoice.stamp(f.elements.result).dictation,whyVoice:TownVoice.stamp(f.elements.why).dictation})).extra
    show(status);dialog.close();window.Garden.toast('已提交，老师可以看到你的想法了')
   }catch(err){error(err);b.disabled=false}
  }
 }
 async function leave(op){
  try{
   if(sending)await sending
   if(queued)await flush()
   if(queued&&!blocked)throw Error('正在等待同步，请稍后重试。')
   await post(op,{run,revision})
   location.reload()
  }catch(e){error(e)}
 }
 function account(){
  modal(meta.dataset.name+' · '+student,'<p>游戏进度 '+esc(status)+'。老师可以看到你提交的答案、思路和改答过程。</p>'+
   (blocked?'<p>'+esc(blocked)+'</p><button class="cpOK" onclick="location.reload()">重新读取</button>':'')+
   '<button class="cpItem" id="cpTeacher">打开教师端 ↗</button><button class="cpItem" id="cpExit">退出学生账号</button>')
  dialog.querySelector('#cpExit').onclick=()=>leave('logout')
  dialog.querySelector('#cpTeacher').onclick=()=>window.open('/','_blank','noopener')
 }
 function restart(){
  modal('开始新一轮？','<p>这轮的修建过程和评价会保留在教师端，新一轮从头开始。已交的额外任务不会丢失。</p><button class="cpOK" id="cpRestart">保留这轮记录，重新开始</button>')
  dialog.querySelector('#cpRestart').onclick=()=>leave('restart')
 }
 async function load(){
  try{
   const packet=await post('load')
   run=packet.run;revision=packet.revision;extra=packet.extra;lessons=packet.lessons;connected=packet.connected
   let state=packet.state
   if(state)sent=JSON.stringify(state)
   try{
    const prev=JSON.parse(localStorage.getItem(store))
    if(prev&&prev.run===run&&prev.revision===revision){queued=prev.queued;state=JSON.parse(queued);timer=setTimeout(()=>flush(),400)}
    else if(prev)localStorage.removeItem(store)
   }catch{}
   ready=true
   window.addEventListener('pagehide',()=>flush(true))
   window.addEventListener('online',()=>flush())
   window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
   document.addEventListener('visibilitychange',()=>{if(document.hidden)flush(true);else refresh()})
   setInterval(()=>{if(!document.hidden)refresh()},3000)
   return state
  }catch(e){
   document.querySelector('#boot').innerHTML='<div><p>读取进度失败，请重新登录。</p><button onclick="location.reload()">重新读取</button></div>'
   throw e
  }
 }
 async function coach(params){
  if(sending)await sending
  if(queued)await flush()
  if(queued||blocked)throw Error('请等待同步后重试')
  return post('coach',{...params,run,revision})
 }
 async function respond(params){
  if(checking)throw Error('正在核对回答')
  Garden.save()
  if(sending)await sending
  if(queued)await flush()
  if(queued||blocked||!run)throw Error('请等待进度同步后重试')
  checking=true
  try{
   const result=await post('respond',{...params,run,revision})
   revision=result.revision;sent=''
   return result
  }finally{checking=false}
 }
 return {load,save,tasks,buttons,account,restart,coach,respond,get lessons(){return lessons},get connected(){return connected}}
})()
