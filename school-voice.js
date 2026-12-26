// Dictation is an editable draft. Only a confirmed answer carries an input label.
window.TownVoice=(()=>{
 const enabled=!!document.querySelector('meta[name="alvin-voice"]')
 const models=new WeakMap(),owners=new WeakMap()
 let active=null,parked=null,idleTimer
 function numberIn(text){
  // Offer a number only after an explicit result, or when the child said a single quantity.
  const matches=[...text.replace(/\s/g,'').matchAll(/(?:^|等于|答案是|结果是|一共是|所以是|应该是|面积是|需要|就是|一共)([零〇一二两三四五六七八九十百千万点\d.]+)(?=平方|公顷|厘米|米|块|棵|株|个|[，。！？,]|$)/g)]
  const word=matches.at(-1)?.[1]?.replace(/。$/,'')
  if(!word)return ''
  if(/^\d{1,6}(?:\.\d+)?$/.test(word))return word.length<=6?word:''
  const [integer,fraction,...extra]=word.split('点')
  if(!integer||extra.length)return ''
  const digit=c=>'零一二三四五六七八九'.indexOf(c.replace('两','二').replace('〇','零'))
  let n=0,v=0,last=Infinity
  for(const c of integer){
   const k=digit(c),scale=({十:10,百:100,千:1000,万:10000})[c]
   if(k>=0){if(v)return '';v=k;continue}
   if(!scale||scale>=last||(!v&&!(scale===10&&!n)))return ''
   n+=(v||1)*scale;v=0;last=scale
  }
  if(fraction!==undefined&&(!fraction||[...fraction].some(c=>digit(c)<0)))return ''
  const value=String(n+v)+(fraction?'.'+[...fraction].map(digit).join(''):'')
  return value.length<=6?value:''
 }
 function closeIdle(){
  clearTimeout(idleTimer);parked?.getTracks().forEach(t=>t.stop());parked=null
 }
 function parkMic(stream){
  closeIdle()
  stream.getTracks().forEach(t=>t.enabled=false)
  parked=stream;idleTimer=setTimeout(closeIdle,45000)
 }
 function takeMic(){
  if(parked?.getAudioTracks().some(t=>t.readyState==='live')){
   const ready=parked
   clearTimeout(idleTimer);parked=null;ready.getAudioTracks().forEach(t=>t.enabled=true)
   return ready
  }
  closeIdle()
  return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}})
 }
 function end(message='',release=true){
  const j=active
  active=null
  if(j){
   clearTimeout(j.timeout);j.watch.disconnect();j.cancel?.()
   j.paint(message)
   for(const b of j.locked)b.disabled=false
  }
  if(release)closeIdle()
 }
 function finishVoice(){
  if(!active||active.finishing)return
  active.finishing=true;active.paint('正在听写…');active.stop?.()
 }
 function stamp(box){
  const original=models.get(owners.get(box))
  if(!original||!box.value.trim())return {}
  return {dictation:original===box.value.trim()?'voice':'edited'}
 }
 function bind(box,owner=box){
  if(!enabled||!box||owners.has(box))return
  owners.set(box,owner)
  const scope=box.closest('form,.paper,#card,.side')||box.parentElement
  const row=document.createElement('div')
  row.className='dictate'
  row.innerHTML='<button type="button" class="micStart"><svg width="17" height="19" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="7" y="1" width="6" height="13" rx="3"/><path d="M3 10a7 7 0 0 0 14 0M10 17v4M6 21h8"/></svg><b></b></button><button type="button" class="micCancel" hidden>取消</button><small role="status"></small><button class="micNumber" type="button" hidden></button>'
  const label=box.closest('label')||box
  label.after(row)
  const start=row.querySelector('.micStart'),cancel=row.querySelector('.micCancel'),info=row.querySelector('small'),use=row.querySelector('.micNumber')
  const fix=document.createElement('button')
  fix.type='button';fix.className='micFix';fix.hidden=true;row.append(fix)
  function paint(message){
   const j=active?.box===box?active:null
   row.classList.toggle('listening',!!j)
   start.querySelector('b').textContent=j?'说完了':box.tagName==='INPUT'?'语音回答':'语音讲解'
   start.disabled=!!j&&(!j.started||j.finishing)
   cancel.hidden=!j;info.textContent=message
  }
  paint('点一下就能说')
  box.addEventListener('input',()=>{
   if(!box.value.trim())models.delete(owner)
   use.hidden=fix.hidden=true
  })
  cancel.onclick=()=>end('已取消')
  start.onclick=()=>{
   if(active?.box===box)return finishVoice()
   if(active)end('已取消')
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.OfflineAudioContext)return paint('请用本机的 Edge 或 Chrome 打开')
   if(box.value.length>=box.maxLength)return paint('字数已满，先改一改吧')
   window.speechSynthesis?.cancel()
   use.hidden=fix.hidden=true
   const j={box,paint,locked:[...scope.querySelectorAll('[data-go]:enabled,button[type=submit]:enabled,.cpOK:enabled')]}
   active=j
   for(const b of j.locked)b.disabled=true
   const dialog=box.closest('dialog')
   const current=()=>active===j&&box.isConnected&&(!dialog||dialog.open)
   j.watch=new MutationObserver(()=>{if(active===j&&!current())end()})
   j.watch.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']})
   paint('正在打开麦克风…')
   j.timeout=setTimeout(()=>{if(active===j)end('听写超时，请再试一次')},55000)
   const fail=msg=>{if(active===j)end(msg)}
   const result=raw=>{
    if(!current())return
    const phrase=String(raw||'').trim()
    if(!phrase||/sk-[a-z0-9_-]{12,}/i.test(phrase))return fail('没听清，请再说一次数学想法')
    const before=box.value,full=before+(before&&!/[，。 、]$/.test(before)?'，':'')+phrase
    box.value=full.slice(0,box.maxLength)
    models.set(owner,box.value.trim());box.dispatchEvent(new Event('input',{bubbles:true}));box.scrollTop=box.scrollHeight
    end(full.length>box.maxLength?'听写超过字数，末尾已截短，请检查':'听写好了，检查后再提交',false)
    // Homophones are suggestions only. Never silently rewrite a child's explanation.
    const pair=[['鞋边','斜边'],['斜编','斜边'],['平行四边行','平行四边形'],['提形','梯形'],['密扑','密铺']].find(([word])=>phrase.includes(word))
    if(pair&&box.value===full){
     fix.hidden=false;fix.textContent='把“'+pair[0]+'”改为“'+pair[1]+'”'
     fix.onclick=()=>{
      const showNumber=!use.hidden
      box.value=before+full.slice(before.length).replaceAll(pair[0],pair[1])
      box.dispatchEvent(new Event('input',{bubbles:true}))
      use.hidden=!showNumber
      paint('已修改，检查后再提交')
     }
    }
    const field=scope.querySelector('#n'),value=numberIn(phrase)
    if(field&&value&&value!==field.value&&full.length<=box.maxLength){
     use.hidden=false;use.textContent='填入 '+value
     use.onclick=()=>{field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));use.hidden=true;paint('请核对数字和单位')}
    }
   }
   captureSpeech(j,()=>{j.started=true;paint('正在听，最多 30 秒')},result,fail,current,
    {takeMic,parkMic,finishVoice,retry:'本机听写暂时不可用，可以重试或打字'})
  }
 }
 window.addEventListener('pagehide',()=>end())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)end('听写已停止')})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')end('已取消')},true)
 document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-x],[data-help],[data-j],[data-a],#cpTasks,#cpAccount,#cpClose,.ear,.tpin,[data-go],.cpOK'))end()
 },true)
 return {bind,stamp,numberIn}
})()
