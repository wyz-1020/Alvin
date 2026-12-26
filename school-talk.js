// A single conversation panel for the garden, workshop, and satellite locations.
window.TownTalk=(()=>{
 const player=window.CampusPlayer
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const titles=['讲讲做法','说说为什么','换题试试']
 const turns=q=>q.log.filter(x=>x.type==='talk')
 const requests=q=>q.log.filter(x=>x.type==='expert')
 const isActive=q=>!!player?.lessons&&(!['done','test','merge'].includes(q.stage)||turns(q).length>0)
 function history(q){
  let previous=''
  return q.log.filter(x=>['talk','expert','retry'].includes(x.type)).map(e=>{
   const opening=e.question===previous?'':'<p><b>艾文 · 第 '+e.round+' 轮</b>　'+esc(e.question)+'</p>'
   previous=e.question
   if(e.type==='expert')return opening+'<p class="ttGiven"><b>'+(e.source==='ai'?'AI 专家':'本机提示')+'</b>　'+esc(e.text)+'</p>'
   const reply=e.support?'<p class="ttGiven"><b>数学专家补讲</b>　'+esc(e.text)+'</p>':e.type==='retry'?'<p><b>艾文</b>　'+esc(e.text)+'</p>':''
   return opening+'<p class="ttMine"><b>我</b>　'+esc(e.why)+'</p>'+reply
  }).join('')
 }
 const draft=new WeakMap()
 function mount({e,key,q,head,top='',close,done,next,nextLabel='返回',speak,onHelp,prepare}){
  const l=player.lessons[key],answers=turns(q),round=answers.length+1,hints=requests(q).filter(x=>x.round===round)
  const complete=round===4
  const last=round===1?q.log.filter(x=>x.type==='retry'&&x.round===round).at(-1):null
  const expert=answers.at(-1)?.support&&q.expertPage===round-1?answers.at(-1):null
  const active=expert?expert.round:round
  const progress=titles.map((title,i)=>`<span class="${i+1===active?'now':i+1<active?'ok':''}">${i+1<active?(answers[i]?.support?'✦':'✓'):i+1} ${title}</span>`).join('')
  e.innerHTML=head+`<div class="cb ttBody"><div class="ttProgress">${progress}</div>${top}<div class="ttPanel"></div></div><div class="cf"><button type="button" class="go" data-go disabled></button></div>`
  if(close)e.querySelector('[data-x]').onclick=close
  const panel=e.querySelector('.ttPanel'),btn=e.querySelector('[data-go]'),alive=()=>panel.isConnected
  const restore=()=>mount({e,key,q,head,top,close,done,next,nextLabel,speak,onHelp,prepare})
  if(prepare&&active>=3){
   e.querySelectorAll('#plan,#cut,.ttBody > .ttPast').forEach(el=>el.style.display='none')
  }else if(prepare)prepare(active)
  if(expert){
   panel.innerHTML=`<div class="ttExpert" role="status"><div class="ttTop"><strong>数学专家来帮忙</strong><button type="button" class="ttPlay">听讲解</button></div>
    <small>第 ${expert.round} 轮 · ${expert.round===2?'一起弄懂这个道理':'一起看看这道新题'}</small>
    <p>${esc(expert.text)}</p></div>
    <details class="ttPast"><summary>回看问题和我的回答</summary><p>${esc(expert.question)}</p><p class="ttMine">${esc(expert.why)}</p></details>`
   panel.querySelector('.ttPlay').onclick=()=>Garden.kit.speak(expert.text.replaceAll('＝','='))
   if(speak)speak(2,null,'我们一起听听数学专家怎么讲吧！')
   btn.disabled=false
   btn.textContent=complete?'和艾文一起建造':'继续第三轮'
   btn.onclick=()=>{
    btn.disabled=true
    delete q.expertPage
    if(complete)return done()
    Garden.save();restore()
   }
   return
  }
  if(complete){
   const quiz=answers[1].explain?.correction?l.correction:l.quiz
   panel.innerHTML=`<div class="ttSuccess"><b>三轮讲解完成 · 修好啦！</b><p>我来复述一下，咱们一起核对吧。</p><p>${esc(l.solution)}</p><p>换一道题　${esc(quiz.method)}</p></div><details class="ttPast"><summary>回顾我教艾文的三轮对话</summary>${history(q)}</details>`
   btn.disabled=false;btn.textContent=nextLabel;btn.onclick=next
   return
  }
  const prompt=round===1?{text:l.first,source:'bank'}:round===2?{text:l.probe,source:'bank'}:hints.length?{text:hints[0].question,source:q.talkPrompt?.source||'local'}:
   q.talkPrompt?.round===round?q.talkPrompt:null
  if(!prompt){
   panel.innerHTML='<div class="ttQuestion" role="status">艾文正在想你刚才的讲法…</div>'
   btn.textContent='等艾文想一想…'
   player.coach({mode:'ask',key,round}).then(res=>{
    if(!alive()||turns(q).length!==round-1)return
    q.talkPrompt={...res,round};Garden.save();restore()
   }).catch(()=>{if(alive()){panel.textContent='上轮回答已保留。请检查本机连接后重试。';btn.textContent='重新请艾文提问';btn.disabled=false;btn.onclick=restore}})
   return
  }
  const current=hints.map((h,i)=>`<div class="ttGiven"><b>${h.source==='ai'?'AI 专家':'本机提示'} · ${i+1}</b><p>${esc(h.text)}</p></div>`).join('')
  const past=round>1||last?`<details class="ttPast"><summary>回看前面的讲解</summary>${history({log:q.log.filter(a=>a.round<round||a.type==='retry')})}</details>`:''
  const before=q.log.filter(x=>x.type==='first'||x.type==='revise').at(-1)
  panel.innerHTML=`<div class="ttQuestion"><div class="ttTop"><strong>艾文 · 第 ${round} 轮</strong><small>${prompt.source==='ai'?'DeepSeek 追问':round===1?'今天的委托':round===2?'我想弄明白':'本机追问'}</small><button type="button" class="ttPlay">听题</button></div><p>${esc(last?.text||prompt.text)}</p></div>
  ${before&&round===1&&!last?`<small>上次试答了 ${esc(before.value)}。这次可以重新讲一遍。</small>`:''}
  ${past}${current}
  ${last?`<div class="ttRetry" role="status"><small>这一轮再想想 · ${last.judge==='ai'?'AI 追问':'本机追问'}</small><p>刚才我说　${esc(last.why)}</p><button type="button" data-edit>修改刚才的回答</button></div>`:''}
  <label class="note"><span>${['我的讲解','我来讲讲为什么','我的新办法'][round-1]}</span><textarea id="why" maxlength="400" rows="3" placeholder="可以用语音，也可以写下答案和理由。"></textarea></label>
  <div class="ttHelper"><button type="button" data-expert>${hints.length>=3?'本轮已获 3 条提示':hints.length?'再问 AI 专家':'求助 AI'}</button><small>${player.connected?'专家提示不占轮次':'未连接模型 · 可用本机提示'}</small></div>
  <div class="ttAsk" hidden><label>想请专家帮你看看哪一步？<input maxlength="120" placeholder="可以不填，直接获取提示"></label><button type="button" data-hint>给我提示</button></div>
  <small class="ttNotice" role="status"></small>`
  const box=panel.querySelector('#why'),more=panel.querySelector('[data-expert]'),ask=panel.querySelector('.ttAsk'),field=ask.querySelector('input'),hint=ask.querySelector('button'),notice=panel.querySelector('.ttNotice')
  const memo=draft.get(q)||{text:''};draft.set(q,memo)
  box.value=memo.text;box.oninput=()=>{memo.text=box.value}
  panel.querySelector('.ttPlay').onclick=()=>Garden.kit.speak(last?.text||prompt.text)
  if(last){
   panel.querySelector('[data-edit]').onclick=()=>{if(!box.value){box.value=last.why;box.dispatchEvent(new Event('input'))}box.focus()}
   requestAnimationFrame(()=>{if(alive())panel.querySelector('.ttQuestion').scrollIntoView({block:'nearest'})})
  }
  btn.disabled=false;btn.textContent=last?'再讲给艾文听':'讲给艾文听'
  TownVoice.bind(box,memo)
  // Keep speaking and asking for help within reach even when the diagram scrolls.
  const micRow=panel.querySelector('.dictate'),controls=document.createElement('div')
  controls.className='ttControls'
  if(micRow){
   controls.append(micRow)
   box.addEventListener('input',()=>{if(box.value&&document.activeElement!==box)box.scrollIntoView({block:'nearest'})})
  }
  controls.append(panel.querySelector('.ttHelper'))
  btn.before(controls)
  if(speak)speak(round,last?.text,prompt.text)
  more.disabled=hints.length>=3
  more.onclick=()=>{if(btn.disabled)return;ask.hidden=!ask.hidden;if(!ask.hidden)ask.scrollIntoView({block:'nearest'})}
  const invalid=s=>/sk-[a-z0-9_-]{12,}/i.test(s)
  hint.onclick=async()=>{
   if(btn.disabled||hint.disabled)return
   const asked=field.value.trim()||'请给我一个思路'
   if(invalid(asked)){notice.textContent='请只填写数学问题。';return}
   hint.disabled=btn.disabled=more.disabled=true
   const mic=controls.querySelector('.micStart');if(mic)mic.disabled=true
   notice.textContent='正在请专家帮忙…'
   try{
    const res=await player.coach({mode:'help',key,round,question:prompt.text,asked})
    if(!alive())return
    q.log.push({type:'expert',at:Date.now(),round,question:prompt.text,why:asked,text:res.text,source:res.source})
    if(onHelp)onHelp()
    Garden.save();restore()
    const tips=e.querySelectorAll('.ttPanel > .ttGiven')
    tips[tips.length-1]?.scrollIntoView({block:'nearest'})
   }catch{
    hint.disabled=btn.disabled=more.disabled=false;if(mic)mic.disabled=false
    notice.textContent='暂时没收到提示，请稍后再试。'
   }
  }
  btn.onclick=async()=>{
   const why=box.value.trim()
   if(!why||invalid(why)){notice.textContent='请先说说你的想法。';box.focus();return}
   const prev=btn.textContent,locked=[...e.querySelectorAll('button:enabled,textarea:enabled,input:enabled')]
   locked.forEach(b=>b.disabled=true);btn.textContent='艾文正在听你的讲解…'
   let res
   try{res=await player.respond({key,round,question:prompt.text,why,...TownVoice.stamp(box)})}
   catch(err){
    locked.forEach(b=>b.disabled=false);btn.textContent=prev
    notice.textContent='这次没有完成核对，回答已留在输入框。请检查连接或刷新进度。'
    notice.scrollIntoView({block:'nearest'});return
   }
   q.log.push(res.entry);draft.delete(q)
   if(res.entry.type==='talk'){
    delete q.talkPrompt
    if(res.entry.support){
     q.expertPage=round
     Garden.save()
     if(alive())restore()
     return
    }
    Garden.snd.good()
    if(res.complete){
     if(alive())return done()
     location.reload();return
    }
   }
   Garden.save()
   if(alive())restore()
  }
 }
 return {mount,isActive,turns,history}
})()
