function chatEvent(e,compact=false,index=-1){
 const alvin=e.role==='alvin',own=e.role==='kid'
 if(!alvin&&!own)return `<div class="t-help">${e.role==='expert'?icon('star'):icon('cube')}<span>${esc(e.text)}${responseOrigin(e)}</span></div>`
 const stamp=(e.at&&compact?' · '+esc(e.at):'')+responseOrigin(e)+(own&&e.dictation?(e.dictation==='edited'?' · 听写后修改':' · 语音输入'):'')+(own&&e.files?.some(f=>f.formula)?' · 已核对算式':'')
 const replay=alvin&&!compact&&index>=0?'<button type="button" class="replay" aria-label="朗读这句话" data-line="'+index+'" onclick="replayLine(this)">'+lessonIcon('speaker')+'听一听</button>':''
 return `<div class="t-bubble ${own?'mine':'theirs'}">
 ${alvin?bot(e.key==='recap'||e.key==='done'):''}
 <div class="t-body"><small>${own?(compact?'小老师':'我 · 小老师'):'艾文'}${stamp}${replay}</small>
 <div class="t-words">${esc(e.text)}${(e.files||[]).map(speechMedia).join('')}${e.action?`<small class="t-move">教具 · ${esc(e.action)}</small>`:''}${e.note?`<small class="t-move">${esc(e.note)}</small>`:''}</div>
 </div></div>`
}
function speechReport(rec){
 const d=rec.dialogue
 if(!d)return ''
 const times=d.events.filter(e=>e.role==='kid'&&e.key!=='expertQuery').length
 const asked=d.events.filter(e=>e.role==='alvin'&&['how','deeper','repair','detail','change','recheck','result'].includes(e.key)).length
 return `<div class="t-history"><b>${dialogueState(rec)}</b>　${times} 次表达 · ${asked} 次追问
 ${d.flagged?'<p class="notice">希望在课堂讨论　'+esc(d.flagged)+'</p>':''}
 <details open><summary>逐句回看</summary>
 <div class="t-record">${d.events.map(e=>chatEvent(e,true)).join('')}</div></details>
 ${challengeReport(rec)}
 <small>复述由孩子确认。请对照原话、作品与课堂表现，判断孩子能否自己解释。</small></div>`
}
function challengeReport(rec){
 if(!Array.isArray(rec.challenges)||!rec.challenges.length||!unitCard(rec))return ''
 const types=challengeData(unitCard(rec))
 return '<details><summary>挑战追问 · '+rec.challenges.length+' 次</summary>'+rec.challenges.filter(t=>t&&types[t.i]).map(t=>
  '<h4>'+esc(types[t.i][0])+'</h4><p>第一次讲　'+esc(t.first)+'</p><p>艾文 · '+(t.ai?'DeepSeek':'本机')+'　'+esc(t.ask)+'</p><p>补充　'+esc(t.reply||'待补充')+'</p>').join('')+'</details>'
}
function tutorDiary(){
 pop('我和艾文的教学日记',`<h3>${esc(s.title)}</h3>${s.day?'<button onclick="exportSummary()">导出本课摘要</button> <small>只含匿名编号、课次和统计标记</small>':''}${speechReport(s)}<details><summary>操作记录</summary>${records(s.logs)}${evidence()}</details>`)
}
function tutorHint(){
 if(liveModel.pending)return
 const c=taskCard(),d=s.dialogue,ask=latestAsk(d),names=['一点提示','同类例子','完整示范']
 const extension=['change','recheck'].includes(ask.key)
 const parts=extension?['在原图上标出变化的条件，再想想哪些量还和以前一样。',c.example,c.reasoning]:[c.hint,c.example,c.solution]
 if(liveModel.enabled)return expertOnline(c,d,ask,names,parts)
 pop('专家小屋',`<p>带着这个问题想一想</p><div class="notice">${esc(ask.text)}</div><p>选需要的帮助。看完以后，试试用自己的话教艾文。</p>
 <div class="hint-row">${names.map((name,i)=>`<button data-clue="${i}">${name}</button>`).join('')}</div>
 <p id="tip" aria-live="polite"></p><button id="goBack" class="primary">回去教艾文</button>`)
 dlg.querySelectorAll('[data-clue]').forEach((b,i)=>b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return
  dlg.querySelectorAll('[data-clue]').forEach(n=>n.setAttribute('aria-pressed',n===b))
  ;(s.clues??=[]).push(i)
  $('#tip').innerText=parts[i]
  pushSpeech(d,'expert',ask.key,'求助专家 · '+names[i]+'　'+parts[i])
  log('求助专家 · '+names[i]+' · '+parts[i])
  updateTalk()
 })
 $('#goBack').onclick=()=>dlg.close()
}
function talkForm(c,d){
 if(liveModel.pending)return thinkingPane()
 if(s.complete)return `<div class="confirm-box"><b>今天的讲解已收进成长日记</b><div><button onclick="challenge()">去挑战屋</button> <button class="primary" onclick="go('学生')">回小镇 ${icon('arrow')}</button></div></div>`
 if(d.mode==='recap')return `<div class="confirm-box"><b>小老师，请检查我的讲法</b><div><button id="revise" onclick="reviseTalk()">我再补充</button> <button class="primary" id="accept" onclick="acceptTalk()">讲清楚啦！ ${icon('arrow')}</button></div></div>`
 if(d.mode==='tiles')return `<div class="confirm-box"><b>在图上点格子，先给左上角四块砖配色。</b><div><button onclick="undo()">撤销</button> <button onclick="repeatTiles()">重复铺排</button> <button id="inspect" class="primary" onclick="finish()">验收广场</button></div></div>`
 if(d.mode==='count')return `<form id="countBricks" class="confirm-box" onsubmit="tryBrickCount(event)"><b>每块砖底 ${sets[s.id][0]/6} 米，高 ${sets[s.id][1]/6} 米，和广场同向且相似。</b><div><input type="number" aria-label="地砖数" min="1" required> 块　<button class="primary">去铺砖</button></div></form>`
 const first=!d.turn,amend=d.mode==='revise'
 const label=first?'讲给艾文听':amend?'补充讲解':'回答艾文'
 return `<div class="composer">
 ${d.turn&&latestAsk(d).key==='result'?'<button class="t-invite" onclick="attemptAlvin()">让艾文先试算</button>':''}
 ${d.stuck&&!d.flagged&&d.mode==='talk'?'<button class="t-invite" onclick="markForClass()">记下来，带到课堂问</button>':''}
 <div id="draftFiles"></div>
 <label for="words" class="sr-only">我的讲解</label>
 <textarea id="words" rows="3" maxlength="1000" placeholder="${first?'我先看图，我的办法是……':amend?'我想补充的是……':'我的理由是……也可以画给艾文看。'}" oninput="voiceEdited(this);s.note=this.value;save()">${esc(s.note||'')}</textarea>
 <div class="t-compose-actions">
 <div class="t-tools"><button id="chalk" onclick="chalk()">${lessonIcon('pen')}黑板</button><label class="btn" tabindex="0" role="button" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.querySelector('input').click()}">${lessonIcon('photo')}照片<input hidden type="file" accept="image/*" onchange="takePhoto(this)"></label><button id="mic" onclick="voiceNote()">${lessonIcon('mic')}录音</button></div>
 <button id="sendTalk" class="primary" onclick="sendTalk()">${label} ${lessonIcon('send')}</button>
 </div></div>`
}
function lessonIcon(key){
 if(key==='speaker')return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>'
 const paths={pen:'M4 20l1-5L17 3l4 4L9 19l-5 1M14 6l4 4M12 20h9',mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3M9 21h6',photo:'M4 4h16v16H4zM4 17l5-5 4 4 3-3 4 4M16 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',send:'M3 3l18 9-18 9 3-9-3-9M6 12h9'}
 return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}
function tryBeginning(){
 endVoice()
 const box=$('#words'),start=STARTERS[taskCard().id-1]
 if(!box.value.trim()){s.note=start;box.value=start;save()}
 box.focus()
}
function markForClass(){
 const d=s.dialogue
 if(!d.flagged){
  d.flagged=latestAsk(d).text
  pushSpeech(d,'event','flag','小老师想把这个问题带到课堂上讨论。')
  log('申请课堂讨论 · '+d.flagged)
 }
 go('学生');msg('已记下这个问题。你可以随时回来接着讲。')
}
function updateTalk(){
 const list=$('#conversation')
 if(!list)return
 const d=s.dialogue
 list.innerHTML=d.events.map((e,i)=>e===liveModel.pending?.reply?'':chatEvent(e,false,i)).join('')+
 (!d.turn&&d.events.length===1?`<div class="open-starter"><button onclick="tryBeginning()">${lessonIcon('pen')}帮我起个头</button><span>也可以先画一画，再讲给我听。</span></div>`:'')
 list.scrollTop=list.scrollHeight
}
function teachScreen(){
 rememberInvite()
 const c=taskCard(),d=s.dialogue??=makeLesson(c)
 const memory=recallLesson()
 const building=['tiles','count'].includes(d.mode)
 const withArt=(c.id===19||!s.day)&&s.stage===4&&s.count
 const step=s.complete||building?3:d.mode==='recap'||d.mode==='revise'?2:d.turn?1:0
 const labels=['我先讲','艾文追问','艾文试讲']
 if(c.id===19||!s.day)labels.push('铺广场')
 main.classList.add('teaching')
 main.innerHTML=`<div class="t-nav">
 <button onclick="go('学生')">‹　回小镇</button>
 <div class="t-steps">${labels.map((name,i)=>`<span class="${i===step?'now':i<step?'passed':''}"><i>${i<step?'✓':i+1}</i>${name}</span>`).join('')}</div>
 <button onclick="diary()">${icon('time')}成长日记</button>
 </div>
 <div class="lesson-desk">
 <section class="experiment">
 <div class="paper-top"><span class="lesson-id">${s.day?'第 '+numLabel(c.id)+' 课':'小镇委托'}</span><span>${icon('place')}${c.place}</span></div>
 <h1>${esc(c.name)}</h1><p class="t-problem">${esc(c.task)}</p>
 ${s.brief?'<p class="today-brief"><b>今日委托</b>　'+esc(s.brief)+'</p>':''}
 ${building||withArt?tiles():`<div class="t-aid" id="aid">${aidGraphic(c,d)}</div>
 <div class="t-lab"><span>${icon('cube')}数学教具</span><div id="aidControls">${aidButtons(c,d)}</div></div>`}
 <div id="feedback" role="status"></div>
 ${memory?'<button class="recall-btn" onclick="recallDiary()">'+icon('time')+esc(memory.line)+'</button>':''}
 ${s.complete?`<div class="t-contribution">${icon('flag')}<span>${c.project}</span></div>`:''}
 </section>
 <section class="seminar">
 <div class="t-banner"><span><i></i><span id="voiceTitle">${s.complete?'艾文的课堂笔记':step===2?(d.mode==='revise'?'艾文在听':'听听艾文怎么讲'):building?'一起建造广场':'艾文在听'}</span></span>
 ${building||s.complete?'<button onclick="challenge()">挑战屋</button>':'<button id="askExpert" onclick="tutorHint()">'+icon('star')+'求助专家</button>'}</div>
 <div id="conversation" role="log" tabindex="0" aria-label="我和艾文的对话" aria-live="polite"></div>
 ${voiceBar()}
 ${talkForm(c,d)}</section></div>`
 if(liveModel.pending&&$('#askExpert'))$('#askExpert').disabled=true
 updateTalk();draftFiles();save();voicePaint()
}
function sendTalk(){
 if(liveModel.pending||!voiceBeforeSend())return
 const d=s.dialogue,c=taskCard()
 if(s.complete||!['talk','revise'].includes(d.mode))return
 const spoken=$('#words').value.trim(),text=inkText(spoken,d.pending)
 if(hasCredential(text))return msg('请不要在讲解里输入密钥。')
 if(!text&&!d.pending.length){msg('先写一句，或者用黑板、照片、录音讲给我听。');$('#words').focus();return}
 const files=d.pending.splice(0)
 s.note=''
 nextQuestion(s,c,text,files)
 const entry=d.events.findLast(e=>e.role==='kid')
 voiceStamp(entry,spoken)
 if(d.action){entry.action=d.action;d.action=''}
 log('讲解 · 第 '+d.turn+' 次 · '+(text||files.map(f=>f.kind).join('、')))
 if(!sendWithModel(d,entry)){teachScreen();voiceReply()}
 if(matchMedia('(max-width:850px)').matches)$('#conversation').scrollIntoView({block:'nearest'})
}
function attemptAlvin(){
 endVoice()
 const d=s.dialogue
 if(d.mode!=='talk'||latestAsk(d).key!=='result')return
 if(s.note?.trim()||d.pending.length)return msg('还有讲解没发出，请先发送或清空。')
 pushSpeech(d,'event','try','小老师邀请艾文试算')
 recap(d,taskCard());log('邀请艾文试算');teachScreen();voiceReply()
}
function reviseTalk(){
 const d=s.dialogue
 d.mode='revise';pushSpeech(d,'alvin','revise','我再听一遍。你想帮我改哪一步，或加上什么？')
 log('孩子选择补充讲解');teachScreen();voiceReply();$('#words').focus({preventScroll:true})
}
function acceptTalk(){
 const d=s.dialogue
 if(d.mode!=='recap')return
 pushSpeech(d,'event','confirm','小老师确认了艾文的复述')
 s.answered=true
 log('孩子确认复述 · 讲解完成')
 if(!s.day){
  d.mode='count';s.stage=3
  pushSpeech(d,'alvin','count','广场量好了！那需要多少块这样的砖呢？')
 }else if(s.day===19&&s.stage!==4){
  d.mode='tiles';s.stage=3;s.count=true
  pushSpeech(d,'alvin','tiles','请你给四格样片配上两种颜色，再用这个图案铺满广场。')
 }else finishTalk()
 draw();voiceReply()
}
function tryBrickCount(e){
 e.preventDefault()
 const v=Number(e.target.elements[0].value)
 log('地砖数作答 · '+v)
 if(v!==36)return mistake('tile','先算出一块砖能盖多大面积，再按每行的块数检查一遍。')
 s.count=true;s.dialogue.mode='tiles'
 pushSpeech(s.dialogue,'alvin','tiles','一共 36 块。教我用四格花纹把广场铺满吧！')
 draw()
}
function finishTalk(){
 const d=s.dialogue
 s.complete=true;d.mode='done'
 pushSpeech(d,'alvin','done',s.stage===4&&(!s.day||s.day===19)?'广场铺好啦！回小镇看看你的作品吧。':'谢谢你，小老师！我把咱们今天的讲解记下来了。')
 log('本次教学结束')
}
