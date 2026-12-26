// Each listening or speaking operation owns its callbacks. A turn never listens while Alvin speaks.
const BrowserMic=window.SpeechRecognition||window.webkitSpeechRecognition
const windowsVoice=document.querySelector('meta[name="alvin-voice"]')?.content
const canRecord=!!(windowsVoice&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.AudioContext&&window.OfflineAudioContext)
const mouth=window.speechSynthesis
const talkVoice={read:false,loop:false,job:null,engine:canRecord?'windows':'',notice:'',draft:null,sendTimer:null,nextTimer:null}
// Only a muted stream can be parked between turns. Each active recorder
// owns its stream until it either returns it or stops it outright.
let idleMic=null,idleMicTimer
function takeMic(){
 const mic=idleMic
 idleMic=null
 clearTimeout(idleMicTimer)
 if(mic?.getAudioTracks().some(t=>t.readyState==='live')){
  mic.getAudioTracks().forEach(t=>t.enabled=true)
  return mic
 }
 mic?.getTracks().forEach(t=>t.stop())
 return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
}
function closeIdleMic(){
 clearTimeout(idleMicTimer)
 idleMic?.getTracks().forEach(t=>t.stop())
 idleMic=null
}
function parkMic(mic){
 closeIdleMic()
 mic.getTracks().forEach(t=>t.enabled=false)
 idleMic=mic
 idleMicTimer=setTimeout(()=>{
  if(idleMic!==mic)return
  closeIdleMic();voicePaint()
 },60000)
 voicePaint()
}
function voiceBar(){
 return '<div class="voice-panel"><div class="voice-row" id="voiceRow"></div><div id="voiceStatus" role="status"></div><button id="micIdle" hidden onclick="endVoice(\'麦克风已关闭。\')">麦克风已静音 · 关闭</button></div>'
}
function voicePaint(){
 const row=$('#voiceRow')
 if(!row)return
 const v=talkVoice,j=v.job,recording=j?.type==='listen',playing=j?.type==='speak'
 const canTalk=!!$('#words')&&!liveModel.pending
 const btn=(id,action,label,attrs='')=>'<button type="button" id="'+id+'" onclick="'+action+'" '+attrs+'>'+label+'</button>'
 const mic=lessonIcon('mic')
 row.innerHTML=(recording?
  btn('finishVoice','finishVoice()',mic+(j.finishing?'听写中…':'说完了'),j.finishing?'disabled':'')+
  btn('cancelVoice',v.loop?'stopConversation()':'endVoice()',v.loop?'结束对话':'取消'):
  (canTalk&&!v.sendTimer?btn('dictate','requestVoice(false)',mic+(playing?'我来说':'语音输入')):'')+
  (playing?btn('stopReading','endVoice()','停止朗读'):'')+
  (v.sendTimer?btn('voiceEdit','endVoice();$(\'#words\').focus()','先修改'):'')+
  (v.loop?btn('endLoop','stopConversation()','结束对话'):canTalk&&!playing?btn('loopVoice','requestVoice(true)','连续对话','title="停顿后自动发送，艾文说完再听你讲"'):'')
 )+(!recording?btn('autoRead','toggleReading()',lessonIcon('speaker')+(v.read?'朗读开':'朗读关'),'aria-label="自动朗读" aria-pressed="'+v.read+'"'):'')
 const status=$('#voiceStatus')
 status.textContent=v.notice
 const idle=$('#micIdle')
 if(idle)idle.hidden=!idleMic||recording||v.loop
 row.classList.toggle('hearing',recording&&!j.finishing)
 const send=$('#sendTalk')
 if(send)send.disabled=recording
 const box=$('#words')
 if(box)box.readOnly=recording
 const seminar=$('.seminar')
 if(seminar)seminar.classList.toggle('speaking',playing)
 const title=$('#voiceTitle')
 if(title){
  title.dataset.original??=title.textContent
  title.textContent=playing?'艾文在说':recording?'轮到你啦':liveModel.pending?'艾文在想':title.dataset.original
 }
}
function inLesson(){
 return page==='学生'&&screen==='work'&&!document.hidden&&!dlg.open&&!!$('#voiceRow')
}
function releaseVoice(){
 const v=talkVoice,j=v.job
 v.job=null
 clearTimeout(v.sendTimer);clearTimeout(v.nextTimer)
 v.sendTimer=v.nextTimer=null
 if(j){clearTimeout(j.limit);j.cancel?.()}
}
function endVoice(note='',keepMic=false){
 releaseVoice()
 if(!keepMic)closeIdleMic()
 talkVoice.loop=false;talkVoice.notice=note
 voicePaint()
}
function stopConversation(){
 talkVoice.read=false
 endVoice('连续对话已结束，麦克风已关闭。')
}
function mathForSpeech(text){
 return text.replace(/(\d)\s*cm[²2]/gi,'$1平方厘米').replace(/(\d)\s*(?:m[²2]|㎡)/gi,'$1平方米')
 .replace(/(\d)\s*[xX*](?=\s*\d)/g,'$1乘以').replace(/[×✕]/g,'乘以').replace(/÷/g,'除以')
 .replace(/[＝=]/g,'等于').replace(/[＋+]/g,'加').replace(/[−－-]/g,'减').replace(/°/g,'度')
 .replace(/(\d)\.(?=\d)/g,'$1点').replace(/[（(]/g,'，括号里，').replace(/[）)]/g,'，再')
 .replace(/，再等于/g,'，等于').replace(/\s+/g,' ').trim()
}
function toggleReading(){
 talkVoice.read=!talkVoice.read
 endVoice()
 if(talkVoice.read&&!liveModel.pending)readAlvin(latestAsk(s.dialogue))
}
function replayLine(button){
 const evt=s.dialogue.events[Number(button.dataset.line)]
 if(evt?.role!=='alvin')return
 endVoice()
 readAlvin(evt)
}
function readAlvin(evt){
 if(!evt||!inLesson())return endVoice()
 releaseVoice()
 const v=talkVoice,j={type:'speak'},text=mathForSpeech(evt.text)
 v.job=j;v.notice='艾文正在说话…';voicePaint()
 const done=()=>{
  if(v.job!==j)return
  releaseVoice();v.notice=''
  if(v.loop&&$('#words')&&!liveModel.pending&&!$('#words').value.trim()&&inLesson()){
   v.notice='轮到你啦，麦克风即将打开'
   v.nextTimer=setTimeout(()=>startListening(),500)
  }else{v.loop=false;if(!$('#words'))closeIdleMic()}
  voicePaint()
 }
 const fail=()=>{if(v.job===j)endVoice('暂时读不出声音，请检查设备的普通话语音包。')}
 j.limit=setTimeout(fail,90000)
 const local=async()=>{
  if(v.job!==j)return
  if(!windowsVoice)return fail()
  const ctl=new AbortController(),audio=new Audio()
  j.cancel=()=>{ctl.abort();audio.onended=audio.onerror=null;audio.pause();audio.removeAttribute('src')}
  try{
   const res=await fetch('/api/voice/speak',{method:'POST',body:text,signal:ctl.signal,headers:{'Content-Type':'text/plain','X-Alvin':'1'}})
   if(!res.ok)throw Error()
   const file=new FileReader()
   file.onload=()=>{
    if(v.job!==j)return
    audio.onended=done;audio.onerror=fail;audio.src=file.result
    audio.play().catch(fail)
   }
   file.onerror=fail;file.readAsDataURL(await res.blob())
  }catch{fail()}
 }
 if(!mouth||!window.SpeechSynthesisUtterance)return local()
 const voices=mouth.getVoices?.()||[]
 const chinese=voices.filter(x=>x.localService!==false&&/^(?:zh[-_](?:CN|Hans)|cmn|zh$)/i.test(x.lang))
 const preferred=chinese.find(x=>/晓晓|Xiaoxiao|Yaoyao|Huihui|慧慧|瑶瑶|Tingting/i.test(x.name))||chinese[0]
 if(!preferred&&(voices.length||windowsVoice))return local()
 try{
  const u=new SpeechSynthesisUtterance(text)
  if(preferred)u.voice=preferred
  u.lang='zh-CN';u.rate=.94;u.pitch=1.12
  u.onend=done;u.onerror=()=>{if(v.job===j){u.onend=u.onerror=null;local()}}
  j.cancel=()=>{u.onend=u.onerror=null;mouth.cancel()}
  mouth.speak(u)
 }catch{local()}
}
function voiceReply(){
 releaseVoice();talkVoice.notice=''
 if(!$('#words')){talkVoice.loop=false;closeIdleMic()}
 voicePaint()
 if(talkVoice.read&&!liveModel.pending&&inLesson())readAlvin(latestAsk(s.dialogue))
}
function voiceSettings(onSelect){
 pop('听写方式',
  (canRecord?'<p>本机听写只在这台电脑上识别声音，不保存原声。</p><button class="primary" id="winMic">使用本机听写</button>':'')+
  (BrowserMic?'<p>浏览器听写可能把声音发送到浏览器的语音服务。请先征得家长或老师同意。</p><button id="webMic">使用浏览器听写</button>':'')+
  '<p>设置在本页有效。请只讲数学，不要说姓名或住址。</p>')
 const choose=engine=>{
  talkVoice.engine=engine
  dlg.close()
  onSelect?.()
 }
 if(canRecord)$('#winMic').onclick=()=>choose('windows')
 if(BrowserMic)$('#webMic').onclick=()=>choose('browser')
}
function requestVoice(loop){
 const box=$('#words')
 if(!box||!inLesson()||liveModel.pending)return
 endVoice('',talkVoice.engine==='windows')
 if(loop&&(box.value.trim()||s.dialogue.pending.length)){
  endVoice('请先发出或清空这段讲解，再开始连续对话。');return
 }
 if(!BrowserMic&&!canRecord){
  box.focus();endVoice('这里不能直接听写。可以在输入框按 Win + H，或改用支持语音的浏览器。');return
 }
 const begin=()=>{
  talkVoice.loop=loop
  talkVoice.read=true
  startListening()
 }
 // Only the optional browser recognizer can transmit audio to a third party.
 if(!talkVoice.engine)return voiceSettings(begin)
 begin()
}
function startListening(){
 const v=talkVoice,box=$('#words')
 if(!inLesson()||!box||liveModel.pending||v.loop&&(box.value.trim()||s.dialogue.pending.length))return endVoice()
 releaseVoice()
 const j={type:'listen',box,before:box.value}
 v.job=j;v.notice='正在打开麦克风…';voicePaint()
 const active=()=>v.job===j&&inLesson()&&$('#words')===box
 const fail=message=>{if(v.job===j)endVoice(message)}
 const status=t=>{if(active()){v.notice=t;$('#voiceStatus').textContent=t}}
 const result=words=>{
  if(!active())return fail('')
  const phrase=words.trim()
  if(!phrase)return fail('没听清，请靠近一点再试。')
  if(hasCredential(phrase))return fail('请只讲数学，不要说出密钥。')
  releaseVoice()
  const full=j.before+phrase
  box.value=full.slice(0,box.maxLength)
  box.scrollTop=box.scrollHeight
  s.note=box.value;v.draft={owner:s,original:box.value}
  save()
  if(full.length>box.maxLength)return endVoice('讲解太长，已保留前面的部分。请检查后分段发送。')
  if(!v.loop)return endVoice('听写好了，检查一下数字和单位再发送。',true)
  const pending=box.value
  v.notice='3 秒后自动发送，点「先修改」可以暂停。'
  v.sendTimer=setTimeout(()=>{
   if(!v.loop||!inLesson()||box!==$('#words')||pending!==box.value||s.dialogue.pending.length)return endVoice()
   sendTalk()
  },3000)
  voicePaint()
 }
 j.limit=setTimeout(()=>fail('等待超时，麦克风已关闭。请再试一次。'),55000)
 if(v.engine==='windows')return captureLocal(j,status,result,fail,active)
 try{
  const r=new BrowserMic()
  let final='',partial='',timer
  r.lang='zh-CN';r.continuous=true;r.interimResults=true;r.maxAlternatives=1
  const clear=()=>{clearTimeout(timer);clearTimeout(j.duration)}
  j.cancel=()=>{clear();r.onresult=r.onstart=r.onend=r.onerror=null;try{r.abort()}catch{}}
  j.stop=()=>{clear();try{r.stop()}catch{fail('听写已停止，请再试一次。')}}
  r.onstart=()=>{
   if(!active()||j.finishing)return
   status('正在听，讲完点「说完了」')
   j.duration=setTimeout(()=>{if(active())finishVoice()},30000)
  }
  r.onresult=e=>{
   if(!active())return
   final='';partial=''
   for(const piece of Array.from(e.results)){
    if(piece.isFinal)final+=piece[0].transcript
    else partial+=piece[0].transcript
   }
   if(!j.finishing)status('正在听 · '+(final+partial).slice(-48))
   clearTimeout(timer)
   if(v.loop&&!j.finishing)timer=setTimeout(()=>{if(active())finishVoice()},1900)
  }
  r.onerror=e=>fail(({'not-allowed':'麦克风没有获准使用，请在浏览器里允许麦克风。','audio-capture':'没有找到麦克风，请检查设备。','no-speech':'没听清，换个安静的地方再试。','network':'听写服务没有连上。可以试试本机听写或 Win + H。','service-not-allowed':'浏览器无法使用听写服务，可以试试 Win + H。'})[e.error]||'这次没能听写，请再试一次或用文字。')
  r.onend=()=>{clear();if(!active())return;if(partial)v.loop=false;result(final+partial)}
  r.start()
 }catch{fail('麦克风没有启动。请检查浏览器的语音和权限设置。')}
}
function finishVoice(){
 const j=talkVoice.job
 if(j?.type!=='listen'||j.finishing)return
 j.finishing=true;talkVoice.notice='正在整理你的话…';voicePaint();j.stop?.()
}
function voiceEdited(box){
 if(talkVoice.loop||talkVoice.job)endVoice()
 if(!box.value)talkVoice.draft=null
 talkVoice.notice='';voicePaint()
}
function voiceBeforeSend(){
 if(talkVoice.job?.type==='listen')return false
 releaseVoice();talkVoice.notice='';voicePaint()
 return true
}
function voiceStamp(entry,spoken=entry.text){
 const draft=talkVoice.draft
 if(draft?.owner===s&&spoken)entry.dictation=spoken===draft.original.trim()?'voice':'edited'
 talkVoice.draft=null
}
window.addEventListener('pagehide',()=>endVoice())
document.addEventListener('visibilitychange',()=>{if(document.hidden)endVoice()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')endVoice()})
document.addEventListener('pointerdown',e=>{
 if(e.target.id==='words'&&talkVoice.sendTimer)endVoice()
 if(e.target.closest?.('.t-tools'))endVoice('',!!e.target.closest('#mic'))
})
document.addEventListener('play',e=>{if(e.target.matches?.('audio')&&e.target.isConnected)endVoice()},true)
mouth?.getVoices?.()

// The Windows path receives at most 30 seconds of microphone audio in memory.
// Only the transcript, after the child's send action, goes into the lesson.
async function captureLocal(j,status,result,fail,active){
 let stream,ctx,rec,interval,stopTimer
 const parts=[],abort=new AbortController()
 const release=(keep=false)=>{
  clearInterval(interval);clearTimeout(stopTimer)
  if(rec?.state==='recording')rec.stop()
  if(stream){
   if(keep)parkMic(stream)
   else stream.getTracks().forEach(t=>t.stop())
   stream=null
  }
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
 }
 j.cancel=()=>{abort.abort();release()}
 j.stop=()=>{if(!rec)return fail('已取消打开麦克风。');release(true)}
 try{
  stream=await takeMic()
  if(!active()){release();return}
  rec=new MediaRecorder(stream)
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
  rec.onerror=()=>fail('麦克风中断了，请再试一次。')
  rec.onstop=async()=>{
   if(!active())return
   release()
   try{
    const decoder=new OfflineAudioContext(1,1,16000)
    const decoded=await decoder.decodeAudioData(await new Blob(parts,{type:rec.mimeType}).arrayBuffer())
    const samples=decoded.getChannelData(0).subarray(0,30*16000)
    if(!samples.some(x=>Math.abs(x)>.005))return fail('没听清，请检查麦克风后再试。')
    const pcm=Int16Array.from(samples,x=>Math.max(-1,Math.min(1,x))*32767)
    if(!active())return
    const res=await fetch('/api/voice/listen',{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/octet-stream','X-Alvin':'1'},body:pcm})
    if(!res.ok)throw Error()
    result((await res.json()).text)
   }catch{fail('本机没能听写，请重试。也可以在右上角「•••」更换听写方式。')}
  }
  rec.start()
  status(talkVoice.loop?'正在听，停顿后会自动发送。':'正在听，讲完点「说完了」')
  stopTimer=setTimeout(()=>{if(active())finishVoice()},30000)
  if(talkVoice.loop){
   ctx=new AudioContext()
   await ctx.resume()
   if(!active()||j.finishing)return
   const analyser=ctx.createAnalyser()
   analyser.fftSize=1024
   ctx.createMediaStreamSource(stream).connect(analyser)
   const frame=new Float32Array(analyser.fftSize)
   const start=Date.now()
   let last=0
   interval=setInterval(()=>{
    if(!active())return
    analyser.getFloatTimeDomainData(frame)
    if(frame.reduce((n,x)=>n+x*x,0)/frame.length>.00024)last=Date.now()
    if(last&&Date.now()-last>1900)finishVoice()
    if(!last&&Date.now()-start>8500)fail('没听清，连续对话已暂停。')
   },100)
  }
 }catch(e){release();fail(e.name==='NotAllowedError'?'请允许使用麦克风，再试一次。':'请检查麦克风是否可用。')}
}
