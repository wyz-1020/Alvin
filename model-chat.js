// The local server injects only a mode, never the DeepSeek credential.
// The file:// build remains fully offline, including at startup.
const modelTag=document.querySelector('meta[name="alvin-service"]')
const liveModel={enabled:modelTag?.content==='active',pending:null}
function modelButton(){
 const label=liveModel.enabled?'DeepSeek 已连接':modelTag?'连接 DeepSeek':'离线演示'
 return `<button class="model-pill ${liveModel.enabled?'online':''}" onclick="modelPanel()"><i></i>${label}</button>`
}
function modelDetails(){
 if(!modelTag)return `<h3>当前使用离线题库</h3><p>双击小镇文件夹里的 <b>启动艾文AI.cmd</b>，再从本机页面连接 DeepSeek。</p>
 <p>本机服务已启动时，可直接打开下方入口。原文件和本机网站各自保存进度，可在设置里导出和导入记录。</p><a class="btn primary" href="http://127.0.0.1:17643/" target="_blank" rel="noopener noreferrer">打开本机 AI 版　↗</a>`
 return `<h3>${liveModel.enabled?'已启用 DeepSeek Flash':'当前使用离线题库'}</h3>
 <p>开启后，艾文会接着孩子的话追问和试讲。专家可以回答孩子自己的问题。每次只发送本课题目信息、相关教具操作与最近十条相关文字。请使用匿名示例，调用会消耗 API 额度。</p>
 <p>语音输入会生成讲解文字。本机听写在这台电脑上处理，浏览器听写可能使用在线语音服务。黑板图、照片和录音附件只留在本机。服务不可用时，当前问题由本机题库接手。</p>
 <p>教师打开完成情况后，DeepSeek 自动评阅本课新增或更新的记录，每份最多发送 30 条师生和专家对话文字。使用学生代号，避免在对话中包含个人信息。推荐题只附本课统计数。另选综合分析时附最多十条讲解文字、求助层级与最近课堂数值是否正确。</p>
 ${liveModel.enabled?'<button id="stopAI" onclick="disconnectAI()">断开并使用离线题库</button> ':''}
 <a class="btn primary" href="/connect">${liveModel.enabled?'更换密钥':'测试并连接 DeepSeek'}　→</a>`
}
function modelPanel(){pop('艾文的对话设置',modelDetails())}
async function disconnectAI(){
 const button=$('#stopAI')
 button.disabled=true
 try{
  const response=await fetch('/api/disconnect',{method:'POST',headers:{'Content-Type':'application/json','X-Alvin':'1'},body:'{}',signal:AbortSignal.timeout(5000)})
  if(!response.ok&&response.status!==401)throw Error()
  cancelModel()
  liveModel.enabled=false
  dlg.close();draw();msg('已切回离线题库')
 }catch{button.disabled=false;button.innerText='未能断开，点这里重试'}
}
function refreshModelButton(){
 const el=$('.model-pill')
 if(el)el.outerHTML=modelButton()
}
function buildConversation(r,entries){
 return {lesson:taskCard(r).id,square:r.day?null:r.id,brief:r.brief||'',
  history:entries.filter(e=>['kid','alvin','expert'].includes(e.role)&&(e.text||e.action)).slice(-10)
   .map(e=>({role:e.role,text:e.text.slice(0,650),action:e.role==='kid'?(e.action||'').slice(0,80):''}))}
}
async function modelCall(request,controller,wait=21000){
 const timer=setTimeout(()=>controller.abort(),wait)
 try{
  const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Alvin':'1'},body:JSON.stringify(request),signal:controller.signal})
  const data=await response.json()
  if(response.status===401){liveModel.enabled=false;refreshModelButton()}
  if(!response.ok)return {error:data.error||'模型暂时不可用。'}
  if(typeof data.text!=='string'||!data.text.trim())return {error:'没有收到有效回复。'}
  return data
 }catch{return {error:controller.signal.aborted?'已结束等待。':'暂时连不上本机服务。'}}
 finally{clearTimeout(timer)}
}
function cancelModel(){
 const job=liveModel.pending
 if(!job)return
 job.controller.abort()
 job.reply.source='offline'
 liveModel.pending=null
 save()
}
function useLocalReply(){
 cancelModel()
 teachScreen();voiceReply()
}
function thinkingPane(){
 return `<div class="confirm-box ai-wait" role="status"><b>艾文正在想你刚才的讲法<span>…</span></b>
 <button onclick="useLocalReply()">先用本机回复</button></div>`
}
async function askAlvin(r,d,kid,reply){
 const job={reply,controller:new AbortController()}
 liveModel.pending=job
 // The in-memory local answer is a recovery point on reload. Never include it in the prompt.
 reply.source='offline'
 teachScreen()
 const payload={role:'alvin',goal:reply.key,...buildConversation(r,d.events.slice(0,-1))}
 const response=await modelCall(payload,job.controller)
 if(liveModel.pending!==job)return
 liveModel.pending=null
 if(s!==r||s.dialogue!==d||d.events.at(-1)!==reply)return
 if(response.error){
  reply.note=response.error
 }else if(response.kind==='ask'){
  if(d.mode==='recap'){
   d.mode='talk';reply.key='detail'
   d.extra=(d.extra||0)+1
   if(d.extra>=2)d.stuck=1
  }
  reply.text=response.text
  reply.source='model'
 }else if(response.kind==='recap'&&d.mode==='recap'){
  reply.text=response.text
  reply.source='model'
 }
 save()
 if(page==='学生'&&screen==='work'){teachScreen();voiceReply()}
}
function sendWithModel(d,kid){
 const last=latestAsk(d)
 if(!liveModel.enabled)return false
 if(!kid.text){
  last.source='offline'
  last.note='附件留在本机，配一句文字就能请 DeepSeek 追问。'
  return false
 }
 if(d.mode==='recap'&&d.extra>=2){
  last.source='offline';last.note='已经多问了两轮，我们一起对照课本方法试讲。'
  return false
 }
 askAlvin(s,d,kid,last)
 return true
}
function expertOnline(c,d,ask,names,parts){
 const owner=s
 pop('专家小屋',`<small>DeepSeek · 可继续提问</small><p class="notice">${esc(ask.text)}</p>
 <div id="helpHistory" aria-live="polite"></div>
 <label for="helpQuery">想请专家帮你想哪一步？</label>
 <textarea id="helpQuery" rows="2" maxlength="300" placeholder="可以输入自己的问题，或直接选择下面的帮助。"></textarea>
 <div class="hint-row">${names.map((n,i)=>`<button data-clue="${i}">${n}</button>`).join('')}</div>
 <p id="tip" role="status">选择上面的帮助方式，就会把问题交给专家。</p>
 <button id="goBack" class="primary">回去教艾文</button>`)
 const info=$('#tip'),query=$('#helpQuery'),history=$('#helpHistory'),choices=[...dlg.querySelectorAll('[data-clue]')]
 let pending
 dlg.addEventListener('close',()=>pending?.abort(),{once:true})
 choices.forEach((b,i)=>b.onclick=async()=>{
  if(pending)return
  const question=query.value.trim()
  if(hasCredential(question)){info.innerText='请不要在讲解里输入密钥。';return}
  choices.forEach(btn=>{btn.disabled=true;btn.setAttribute('aria-pressed',btn===b)})
  query.disabled=true;pending=new AbortController()
  info.innerText='专家正在看这一步…'
  const payload={...buildConversation(owner,d.events),role:'expert',goal:ask.key,level:i,query:question}
  const result=await modelCall(payload,pending)
  pending=null
  if(owner!==s||s.dialogue!==d||!dlg.open||!info.isConnected)return
  const answer=result.error?parts[i]:result.text,source=result.error?'offline':'model'
  const label=source==='model'?'DeepSeek':'本机提示'
  history.innerHTML+=`<div>${question?'<b>我问　</b>'+esc(question)+'<br>':''}<b>${label} · ${names[i]}</b><br>${esc(answer)}</div>`
  history.scrollTop=history.scrollHeight
  query.disabled=false;query.value=''
  choices.forEach(btn=>btn.disabled=false)
  info.innerText=result.error?result.error+' 已提供本机提示。':'可以接着问，也可以回去教艾文。'
  ;(s.clues??=[]).push(i)
  if(question)pushSpeech(d,'kid','expertQuery',question)
  pushSpeech(d,'expert',ask.key,'求助专家 · '+names[i]+'　'+answer,{source})
  log('求助专家 · '+names[i]+' · '+label)
  updateTalk()
 })
 $('#goBack').onclick=()=>dlg.close()
}
function hasCredential(text){return /sk-[a-zA-Z0-9_-]{12,}/.test(text)}
function responseOrigin(e){
 if(e.source==='model')return ' · DeepSeek'
 if(e.source==='offline')return ' · 本机回复'
 return ''
}
