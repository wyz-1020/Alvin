'use strict'
const {catalog,bank}=require('./town-service.cjs')
const {townPoints}=require('./town-points.js')
const collect=require('./garden-records.js')
const {townSteps,townTrail,townObserve}=require('./town-evidence.js')
const tutor=require('./school-tutor.cjs')
const reasoning=require('./school-reason.cjs')
const {randomUUID}=require('node:crypto')

// The question, correct value and task labels always come from the installed unit.
const tasks=[]
function add(place,label,t,index){
 const key=place+'.'+t.id,b=bank.get(key),point=townPoints.find(p=>p.tasks.includes(key))
 tasks.push({key,place,placeName:label,index,task:t.id,name:t.title,point:point.id,topic:point.name,
  question:b.ask,answer:b.answer,unit:b.unit,solution:b.solution,quiz:b.quiz||null,
  words:t.words||[],hints:t.hints||[t.hint].filter(Boolean),mistakes:b.why||[]})
}
catalog.GARDEN_TASKS.tasks.forEach((t,i)=>add('garden',catalog.GARDEN_TASKS.title,t,i))
catalog.WORKSHOP_SETS.forEach((t,i)=>add('puzzle','拼图工坊',t,i))
catalog.LITE_PLACES.filter(p=>p.on).forEach(p=>p.items.forEach((t,i)=>add(p.id,p.name,t,i)))
function item(s,t){
 if(t.place==='garden')return s.spots[t.task]
 return (t.place==='puzzle'?s.puzzle:s.lite?.[t.place])?.items[t.index]
}
function invalid(){throw Object.assign(Error('记录格式不正确，请刷新后再试。'),{status:400})}
function read(s){
 if(!s||s.v!==2||!s.spots||typeof s.spots!=='object')invalid()
 for(const t of tasks){
  const q=item(s,t)
  if(!q&&t.place!=='garden')continue
  if(!q||!Array.isArray(q.log)||q.log.length>1000)invalid()
  let answered=0,helps=0,question='',quiz=null
  const spec=tutor.lesson(t)
  for(const e of q.log){
   if(!e||typeof e.type!=='string'||!Number.isSafeInteger(e.at)||e.at<0||e.at>8640000000000000)invalid()
   if(e.why!=null&&(typeof e.why!=='string'||e.why.length>2000))invalid()
   if(e.type==='talk'||e.type==='expert'||e.type==='retry'){
    if(e.preset||e.round!==answered+1||answered>=3||!['bank','ai','local'].includes(e.source)||
       typeof e.question!=='string'||!e.question.trim()||e.question.length>380||
       typeof e.why!=='string'||e.why.length>400||/sk-[a-z0-9_-]{12,}/i.test(e.why))invalid()
    // An unfinished second round can move to the new opening without
    // overwriting previously asked questions or expert hints.
    const upgraded=answered===1&&e.question===spec.probe
    if(answered===0&&e.question!==spec.first||answered===2&&!e.question.includes(quiz.ask)||question&&question!==e.question&&!upgraded)invalid()
    if(e.type==='expert'&&e.explain)invalid()
    if(e.type==='expert'||e.type==='retry'){
     if(e.type==='expert'&&++helps>3||typeof e.text!=='string'||!e.text.trim()||e.text.length>200)invalid()
     question=e.question
    }else{
     if(!e.why.trim())invalid()
     if(answered===1)quiz=tutor.quizFor(t,[null,e])
     answered++;helps=0;question=''
    }
   }
   if(e.value!=null&&!Number.isFinite(e.value)&&!bank.get(t.key).pick?.includes(e.value))invalid()
  }
  const finishing=q.expertPage===3&&q.log.some(e=>e.type==='talk'&&e.round===3&&e.support)
  if((answered||helps)&&((['done','test'].includes(q.stage)||finishing)!==(answered===3)))invalid()
 }
 const records=collect(s,{GARDEN_TASKS:catalog.GARDEN_TASKS,Workshop:{SETS:catalog.WORKSHOP_SETS},
  Lite:{places:catalog.LITE_PLACES.filter(p=>p.on),peek:id=>s.lite?.[id]}})
 for(const r of records)if(!['string','number'].includes(typeof r.note)||typeof (r.words||'')!=='string')invalid()
 return records
}
function advance(run,state){
 const records=read(state),d={records},now=Date.now()
 const prev=run?.records||[]
 if(prev.length>records.length||prev.some((x,i)=>JSON.stringify(x)!==JSON.stringify(records[i]))){
  throw Object.assign(Error('有更新的记录，请刷新后继续。'),{status:409})
 }
 const reports={...run?.reports}
 for(const t of tasks){
  const q=item(state,t),x=townTrail(d,t.key)
  if(!q||!x.list.length||(!['done','test'].includes(q.stage)&&q.expertPage!==3))continue
  const {turns}=tutor.dialogue(records,t)
  if(turns.length){
   if(turns.length===3&&!reports[t.key])reports[t.key]=tutor.report(t,turns,now,randomUUID())
   continue
  }
  const done=t.place==='puzzle'?x.reasons.length&&x.list.some(e=>e.type==='build'):
    x.last?.ok&&x.list.some(e=>e.type==='build'&&e.value===t.answer)&&
    (t.place!=='garden'||q.log.some(e=>e.type==='place'))
  if(!done)continue
  const old=reports[t.key]
  if(old&&old.count===x.list.length)continue
  const steps=townSteps(d,t.key),evidence=steps.filter(e=>e.type!=='hint')
  const ratings=townObserve(t,x).map(({level,note,ask})=>({level,note,ask}))
  reports[t.key]={key:t.key,created:old?.created||now,updated:now,count:x.list.length,
   id:old?.id||randomUUID(),revision:(old?.revision||0)+1,ratings,evidence,source:'local',
   first:x.first?.value??null,final:x.last?.value??null,attempts:x.tries.length,hints:x.hints.length,
   fixed:!!x.fixed,transfer:x.quiz.at(-1)?.ok??null,reason:x.reasons.at(-1)?.words||x.first?.words||'',
   next:ratings.find(r=>r.level===2)?.ask||ratings.find(r=>r.level===1)?.ask||t.quiz?.ask||'换一个例子，再讲讲你是怎么想的。'}
 }
 const changed=!run||prev.length!==records.length||Object.keys(reports).length!==Object.keys(run.reports).length
 return {id:run?.id||randomUUID(),created:run?.created||now,updated:changed?now:run.updated,records,reports,state,revision:(run?.revision||0)+1}
}
function requestFor(run,key){
 const r=run.reports[key]
 if(r?.kind==='lesson')return {role:'schoolTutor',mode:'grade',t:tasks.find(x=>x.key===key),turns:r.turns}
 const [place,task]=key.split('.')
 const steps=townSteps(run,key).map(({type,value,words})=>type==='hint'?{type}:{type,value,words})
 return {role:'town',place,task,steps}
}
// Reopen the unverified tail of an unfinished older lesson. Preserve the actual text
// and timestamps, and never reclassify a historical completed report.
function revisit(run,probe){
 if(run.archived)return run
 const state=structuredClone(run.state)
 let changed=false
 for(const t of tasks){
  const q=item(state,t)
  if(!q||q.stage==='done'||q.stage==='test'||run.reports[t.key])continue
  const last=q.log.filter(e=>e.type==='talk').at(-1)
  if(!last||last.judge||q.log.some(e=>e.round>last.round))continue
  const decision=probe(t,last.round,last.why)
  if(!decision.hard)continue
  Object.assign(last,{type:'retry',judge:'local',reason:decision.reason,text:decision.text})
  q.talkPrompt={round:last.round,source:last.source,text:last.question}
  changed=true
 }
 return changed?{...run,state,records:read(state),revision:run.revision+1}:run
}
// Finish a pending sequence of old follow-ups once, without inventing a
// student message. Retain the old question and each answer at its original time.
function resumeOnce(run,probe){
 if(run.archived||!run.records.some(e=>e.type==='retry'&&e.round>1))return run
 const state=structuredClone(run.state)
 let changed=false
 for(const t of tasks){
  const q=item(state,t)
  if(!q||run.reports[t.key]||['done','test'].includes(q.stage))continue
  const {turns,retries,helps}=tutor.dialogue(run.records,t)
  const round=turns.length+1,prior=retries.filter(r=>r.round===round)
  if(round<2||round>3||!prior.length)continue
  const last=q.log.filter(e=>e.type==='retry'&&e.round===round).at(-1)
  // A hint obtained after an attempt is still part of this unfinished round.
  if(!last||q.log.some(e=>e.type==='expert'&&e.at>last.at))continue
  const quiz=tutor.quizFor(t,turns),tips=helps.filter(h=>h.round===round)
  // Preserve the record of older voice attempts while also crediting speech
  // such as “宽就刚好是它的高” that the former parser missed.
  if(round===2)for(const row of prior.slice(0,-1)){
   if(row.judge!=='local'||row.reason!=='explain'||!row.explain)continue
   const extra=reasoning.explain(t,row.words,[],{first:turns[0]}).explain.hits
   const original=q.log.find(e=>e.at===row.at&&e.type==='retry')
   if(original?.explain)original.explain.hits=[...new Set([...row.explain.hits,...extra])]
  }
  const result=probe(t,round,last.why,prior.slice(0,-1),{first:turns[0],helps:tips,quiz})
  Object.assign(last,{type:'talk',previousPrompt:last.text,reason:result.reason,judge:'local',
   text:result.pass?'':reasoning.demonstration(t,round,quiz)})
  if(result.explain){
   if(result.pass&&last.explain)result.explain.hits=[...new Set([...last.explain.hits,...result.explain.hits])]
   last.explain=result.explain
   if(t.key==='garden.lawn'&&(tips.length||!result.pass))last.explain.correction=true
  }
  if(!result.pass){last.support=true;q.expertPage=round}
  delete q.talkPrompt
  changed=true
 }
 if(!changed)return run
 const updated=advance({...run,records:[]},state)
 return {...run,...updated}
}
module.exports={tasks,advance,requestFor,item,revisit,resumeOnce}
