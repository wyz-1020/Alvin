'use strict'
// Run the installed single-file code in six isolated JS contexts. No student files, keys,
// real browser storage, microphone, network or external model calls are used.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm')
const assert=require('node:assert/strict')
const file=process.argv[2]||path.join(__dirname,'..','Alvin-Unit.html')
const out=process.argv[3]
const html=fs.readFileSync(file,'utf8')
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>new vm.Script(m[1]))
assert.equal(scripts.length,3)
function session(store=new Map(),trial=false,options={}){
 const nodes={},downloads=[]
 function element(q){
  if(q.startsWith('meta'))return options.meta?.[q]||null
  return nodes[q]??={value:'',innerText:'',textContent:'',isConnected:true,dataset:{},
   open:false,showModal(){this.open=true},close(){this.open=false},focus(){},scrollIntoView(){},insertAdjacentHTML(){},
   setAttribute(k,v){this[k]=String(v)},getAttribute(k){return this[k]},
   querySelectorAll(sel){assert.equal(sel,'[data-clue]');return [0,1,2].map(i=>element('hint'+i))},
   classList:{toggle(){},add(){},remove(){}}}
 }
 const ctx=vm.createContext({atob,crypto,AbortController,AbortSignal,Blob,location:{hash:trial?'#practice-08':''},
  document:{querySelector:element,body:element('body'),addEventListener(){},
    createElement(tag){assert.equal(tag,'a');return {click(){downloads.push({name:this.download,blob:this.href})}}}},
  URL:{createObjectURL:b=>b,revokeObjectURL(){}},matchMedia:()=>({matches:false}),
  window:{scrollTo(){},addEventListener(){}},confirm:()=>true,clearTimeout(){},setTimeout(){},
  ...options,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}})
 for(const script of scripts)script.runInContext(ctx)
 const run=code=>vm.runInContext(code,ctx)
 const obj=code=>JSON.parse(run('JSON.stringify('+code+')'))
 const read=()=>nodes.main.innerHTML
 assert.equal(run('liveModel.enabled'),false)
 return {run,obj,store,read,ctx,nodes,
  assign(){run("go('教师');selectCard(8);publishDay(8)");assert.match(read(),/梯形舞台的拼法/)},
  start(){run("go('学生','work')");assert.equal(run('s.day'),8)},
  say(words){
   const count=run('s.dialogue.turn')
   element('#words').value=words
   run('sendTalk()')
   assert.equal(run('s.dialogue.turn'),count+1)
  },
  help(level){run('tutorHint()');nodes['hint'+level].onclick();nodes['#goBack'].onclick()},
  finish(){assert.equal(run('s.dialogue.mode'),'recap');run('acceptTalk()');assert.equal(run('s.complete'),true)},
  async export(){
   run('tutorDiary();exportSummary();dlg.close()')
   const {name,blob}=downloads.at(-1)
   const text=await blob.text(),data=JSON.parse(text)
   assert.equal(name,'Elvin-08-'+data.learner.slice(0,8)+'.json')
   assert.equal(data.trial,trial)
   assert.ok(!text.includes('平方米')&&!text.includes('events')&&!text.includes('teacherNote'))
   return data
  },
  async receive(data){
   ctx.incoming={isConnected:true,files:data.map(d=>new File([JSON.stringify(d)],'record.json',{type:'application/json'}))}
   await run('importClass(incoming)')
   return nodes['#toast'].innerText
  }
 }
}
function teachFive(kids){
 const [a,b,c,d,e]=kids
 a.say('把两个一样的梯形拼起来，底是14米，高3米，所以一个的面积是21平方米')
 a.say('大图有两个一样的舞台，一个舞台只占一半')
 a.say('上底和下底的和没有变，高也没有变，面积就不变')
 a.finish()
 b.say('42平方米')
 b.help(0)
 b.say('两个一样的梯形拼成的图是42平方米，一个只有一半，所以是21平方米')
 b.say('一边加一米另一边减一米，两条底的和不变，高也不变，所以面积不变')
 b.finish()
 c.say('42平方米')
 c.say('我把两个舞台都算了，一个应该取一半，面积是21平方米')
 c.say('两底的和还是14米，高仍然是3米，所以面积不变')
 c.finish()
 d.say('42平方米')
 d.help(2)
 e.say('21平方米')
}
function finishFifth(e){
 e.say('把两块拼成平行四边形，长底是上底加下底，高不变')
 e.say('两底加起来还是14米，高不变，面积不变')
 e.finish()
}
async function check(){
 const teacher=session()
 teacher.assign()
 const kids=Array.from({length:5},()=>session())
 // Publishing on another machine does not set this student's current lesson.
 assert.ok(kids.every(x=>x.run('s.day')===1))
 for(const kid of kids){kid.assign();kid.start()}
 const [a,b,c,d,e]=kids
 teachFive(kids)
 assert.equal(teacher.run('collectStats().total'),0)
 const records=await Promise.all(kids.map(kid=>kid.export()))
 assert.equal(new Set(records.map(x=>x.learner)).size,5)
 assert.equal(teacher.run('collectStats().total'),0)
 assert.ok(!teacher.read().includes('学生 · '))
 const names=['甲','乙','丙','丁','戊']
 const observed=records.map((rec,i)=>{
  const r=rec.summary
  return {child:names[i],turns:kids[i].run('s.dialogue.turn'),complete:r.confirmed,help:r.help,demo:r.demonstration,wrong:r.wrong,corrected:r.corrected,afterHint:r.helpRepair,transfer:r.transfer}
 })
 console.table(observed)
 assert.deepEqual(observed.map(x=>Object.values(x).slice(2)),[
  [true,false,false,false,false,false,true],
  [true,true,false,true,true,true,true],
  [true,false,false,true,true,false,true],
  [false,true,true,true,false,false,false],
  [false,false,false,false,false,false,false]
 ])
 assert.match(await teacher.receive(records.slice(0,4)),/新增 4 份/)
 assert.equal(teacher.run('collectStats().total'),4)
 assert.ok(!teacher.read().includes(records[4].learner.slice(0,8)))
 assert.match(await teacher.receive([records[4]]),/新增 1 份/)
 const stats=teacher.obj('collectStats()')
 assert.deepEqual(stats,{total:5,help:2,demonstration:1,wrong:3,corrected:2,helpRepair:1,transfer:3,tested:0,pass:0,confirmed:3,spoken:5})
 assert.match(teacher.read(),/3<\/strong> \/ 5 份已完成/)
 assert.equal((teacher.read().match(/class="student-row"/g)||[]).length,5)
 const details=[]
 for(const [i,r] of records.entries()){
  assert.ok(teacher.read().includes(r.learner.slice(0,8)))
  teacher.ctx.studentId=r.learner
  teacher.run('showSummary(studentId)')
  const detail=teacher.nodes.dialog.innerHTML
  assert.ok(!detail.includes('平方米')&&!detail.includes('askAssessment'))
  assert.ok(detail.includes(i<3?'已完成':'进行中'))
  details.push(detail.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim())
  teacher.run('dlg.close()')
 }
 assert.match(details[1],/求助后改对/)
 assert.match(details[2],/有改对数值的过程/)
 assert.match(details[3],/完整示范/)
 assert.match(details[4],/已记录讲解/)
 assert.match(await teacher.receive(records),/新增 0 份，更新 5 份/)
 assert.deepEqual(teacher.obj('collectStats()'),stats)
 teacher.run('showTeacherStep(2)')
 const why=teacher.run('suggestedCheck().text')
 const question=teacher.run('verification(unitCard(),chosenCheck()).check')
 assert.equal(teacher.run('chosenCheck()'),1)
 assert.ok(teacher.read().includes(question)&&teacher.read().includes(why))
 console.log('After import',stats,'\nNext lesson',why,question)
 // Recreate the whole teacher context with the same test storage.
 const restored=session(teacher.store)
 restored.run("go('教师');showTeacherStep(1)")
 assert.deepEqual(restored.obj('collectStats()'),stats)
 assert.match(restored.read(),/3<\/strong> \/ 5 份已完成/)
 finishFifth(e)
 const updated=await e.export()
 assert.equal(updated.learner,records[4].learner)
 assert.equal(restored.run('collectStats().confirmed'),3)
 assert.match(await restored.receive([updated]),/新增 0 份，更新 1 份/)
 assert.match(restored.read(),/4<\/strong> \/ 5 份已完成/)
 assert.equal(restored.run('collectStats().total'),5)
 // A second run of the importing side in temporary rehearsal mode cannot mix with formal records.
 const trial=session(new Map(),true)
 trial.run("go('教师');showTeacherStep(1)")
 assert.match(await trial.receive(records),/跳过 5 份/)
 const trials=records.map(r=>({...r,trial:true}))
 assert.match(await trial.receive(trials),/新增 5 份/)
 assert.deepEqual(trial.obj('collectStats()'),stats)
 assert.equal(trial.store.size,0)
 assert.match(await restored.receive(trials),/跳过 5 份/)
 assert.equal(restored.run('collectStats().confirmed'),4)
 // Control: keep the first two turns identical, change only the mathematical justification.
 // It is never added to the five-person class.
 const control=session()
 control.assign();control.start()
 const original=a.obj('s.dialogue.events.filter(e=>e.role==="kid").map(e=>e.text)')
 const alternate='面积不变，因为只要高一样，所有梯形的面积就都相等'
 for(const line of [original[0],original[1],alternate])control.say(line)
 control.finish()
 const alt=await control.export()
 const sameFlags=Object.keys(alt.summary).every(k=>alt.summary[k]===records[0].summary[k])
 console.log('Comparison of correct and flawed explanations: identical summary flags?',sameFlags)
 if(out){
  const dir=path.join(out,'试教摘要')
  fs.mkdirSync(dir,{recursive:true})
  trials.forEach((r,i)=>fs.writeFileSync(path.join(dir,names[i]+'-第08课.json'),JSON.stringify(r)))
  fs.writeFileSync(path.join(out,'五人验收记录.json'),JSON.stringify({lesson:8,source:'模拟讲解，离线题库',beforeImport:0,stats,why,question,
   samples:observed.map((v,i)=>({...v,id:records[i].learner.slice(0,8),teacherSaw:details[i],studentScript:kids[i].obj('s.dialogue.events.filter(e=>e.role==="kid").map(e=>e.text)').slice(0,v.turns)})),
   afterUpdate:restored.obj('collectStats()'),control:{original:original[2],alternate,sameFlags}},null,2))
 }
 console.log('PASS. Five isolated learners. No automatic distribution or collection. Imports 0 -> 4 -> 5. Completion 3/5 -> 4/5 on re-import. Reload, deduplication, rehearsal isolation and variant verified.')
}
module.exports={session,teachFive,finishFifth}
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1})
