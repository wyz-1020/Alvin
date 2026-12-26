'use strict'
// Reuse the original five scripts with actual fetch requests against a temporary instance
// of the application. No real browser sessions, provider connection, or production files.
const {session,teachFive,finishFifth}=require('./class-five.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {once}=require('node:events')
const {createServer}=require(process.env.ALVIN_TEST_SERVER||'../alvin-server.cjs')
const dir=fs.mkdtempSync(path.join(process.env.ALVIN_TEST_WORK||os.tmpdir(),'alvin-five-'))
let app,base
async function start(){
 app=createServer({envKey:'',voiceEngine:null,classDirectory:dir})
 app.listen(0,'127.0.0.1');await once(app,'listening')
 base='http://127.0.0.1:'+app.address().port
}
async function stop(){
 if(app?.listening){app.close();await once(app,'close')}
}
async function until(check){
 for(let i=0;i<400;i++){
  if(check())return
  await new Promise(resolve=>setTimeout(resolve,10))
 }
 throw Error('Timeout waiting for '+check.toString())
}
const post=(data,origin=base)=>fetch(base+'/api/class',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'X-Alvin':'1'},body:JSON.stringify(data)})
const waitKid=k=>until(()=>k.run('!group.sending&&!group.waiting&&!group.checking'))
function device(hash='',store=new Map(),offline={value:false}){
 const timers=[]
 const options={location:{origin:base,hash},meta:{[hash?'meta[name="alvin-pupil"]':'meta[name="alvin-class"]']:{content:hash?'local':'ready'}},
  setInterval:(fn,ms)=>{timers.push(fn);assert.ok(ms<=5000)},
  fetch:(url,opts)=>{
   if(offline.value)throw Error('Test offline')
   assert.equal(url,'/api/class')
   return fetch(base+url,{...opts,headers:{...opts.headers,Origin:base}})
  }}
 const ctx=session(store,false,options)
 return {...ctx,tick:async()=>{await timers[0]();await until(()=>ctx.run('!group.loading&&!group.checking'))},offline}
}
async function test(){
 await start()
 const t=device()
 const teacherPage=await (await fetch(base+'/')).text()
 const pupilPage=await (await fetch(base+'/student')).text()
 assert.ok(teacherPage.includes('<meta name="alvin-class"')&&!teacherPage.includes('<meta name="alvin-pupil"'))
 assert.ok(pupilPage.includes('<meta name="alvin-pupil"')&&!pupilPage.includes('<meta name="alvin-class"'))
 t.run("go('教师');selectCard(8);groupSettings();$('#roster').value='甲、乙、丙、丁、戊';$('#classTitle').value='五人试教'")
 await t.run('createGroup()')
 assert.equal(t.run('group.data?.roster.length'),5)
 const seats=t.obj('group.data.roster.map(x=>joinURL(x))').map(s=>new URL(s).hash)
 const kids=seats.map(h=>device(h))
 await Promise.all(kids.map(waitKid))
 assert.ok(kids.every(k=>k.read().includes('等老师发布任务')))
 t.run("$('#lessonBrief').value='请拼一拼，再讲给艾文听。';editPlan(8)")
 await t.run('publishDay(8)')
 assert.match(t.read(),/未开始 5/)
 assert.ok(t.read().includes('0</strong> / 5 人已完成'))
 for(const k of kids){
  await k.tick()
  assert.match(k.read(),/开始讲解/)
  k.run('studentStart()')
  assert.equal(k.run('s.day'),8)
  assert.match(k.read(),/请拼一拼/)
  assert.ok(!k.nodes.header.innerHTML.includes('教师'))
  assert.equal(k.run('group.ready'),true)
 }
 const [a,b,c,d,e]=kids
 a.run("s.note='DRAFT_SHOULD_STAY_LOCAL';s.teacherNote='SECRET_NOTE';save()")
 assert.equal(a.run('pupilPacket()'),null)
 teachFive(kids)
 await Promise.all(kids.map(waitKid))
 await t.tick()
 assert.ok(kids.every(k=>k.run('!s.localChanges')))
 assert.match(t.read(),/3<\/strong> \/ 5 人已完成/)
 assert.match(t.read(),/进行中 2/)
 assert.match(t.read(),/未开始 0/)
 assert.match(t.read(),/求助过 2/)
 assert.match(t.read(),/五维观察/)
 assert.equal((t.read().match(/class="student-row"/g)||[]).length,5)
 const snapshot=t.obj("group.data.roster.map(p=>{const r=group.data.rows[p.id].record;return {name:p.name,done:r.complete,turns:r.dialogue.turn,words:r.dialogue.events.filter(e=>e.role==='kid').map(e=>e.text),ratings:assessEvidence(r)}})")
 const stats=t.obj('collectStats()')
 assert.equal(stats.corrected,2)
 assert.equal(stats.transfer,3)
 assert.equal(stats.helpRepair,1)
 assert.equal(stats.demonstration,1)
 assert.equal(stats.wrong,3)
 console.table(snapshot.map(r=>({代号:r.name,完成:r.done,...Object.fromEntries(r.ratings.map(x=>[x.name,x.label]))})))
 for(const [i,entry] of snapshot.entries()){
  assert.equal(entry.ratings.length,5)
  for(const rating of entry.ratings){
   if(rating.level)assert.ok(rating.quotes.length,rating.name)
   for(const q of rating.quotes)assert.equal(entry.words[q.turn-1],q.text)
  }
  t.run('seatEvidence('+i+')')
  assert.equal((t.nodes.dialog.innerHTML.match(/class="level l/g)||[]).length,5)
  t.run('dlg.close()')
 }
 assert.deepEqual(snapshot.map(x=>x.ratings[3].level),[3,3,3,0,0])
 assert.equal(snapshot[1].ratings[4].level,3)
 assert.equal(snapshot[0].ratings[4].level,0)
 assert.equal(snapshot[2].ratings[2].level,3)
 assert.equal(snapshot[3].ratings[4].level,0)
 assert.notEqual(snapshot[4].ratings[0].level,3)
 assert.ok(!JSON.stringify(t.obj('group.data')).includes('SECRET_NOTE'))
 t.run('showTeacherStep(2)')
 const question=t.run('verification(unitCard(),chosenCheck()).check')
 assert.equal(t.run('chosenCheck()'),1)
 assert.ok(t.read().includes(question))
 t.run('showTeacherStep(1)')
 const auth=t.obj('group.auth'),task=t.obj('group.data.assignment')
 const creds=a.obj('({room:group.seat[1],token:group.seat[2]})')
 const taskReply=await (await post({...creds,op:'task'})).json()
 assert.ok(!taskReply.roster&&!taskReply.owner&&!taskReply.rows)
 assert.equal((await post({...creds,op:'read'})).status,403)
 assert.equal((await post({...creds,op:'publish',day:9})).status,403)
 assert.equal((await post({...creds,op:'task'},'https://example.com')).status,403)
 const sent=a.obj('pupilPacket()')
 const duplicate={...creds,op:'submit',assignment:task.id,base:0,data:sent}
 assert.equal((await post(duplicate)).status,200)
 assert.equal((await post({...duplicate,data:{...sent,complete:false}})).status,409)
 assert.equal((await post({...duplicate,token:crypto.randomUUID()})).status,403)
 assert.equal((await post({...auth,op:'publish',previous:null,day:8})).status,409)
 assert.equal((await fetch(base+'/class-data/'+auth.room+'.json')).status,404)
 // Retry after a disconnected fifth student finishes, without export/import.
 e.offline.value=true
 finishFifth(e)
 await waitKid(e)
 await t.tick()
 assert.equal(e.run('s.localChanges'),true)
 assert.equal(t.run('collectStats().confirmed'),3)
 e.offline.value=false;await e.tick();await waitKid(e);await t.tick()
 assert.match(t.read(),/4<\/strong> \/ 5 人已完成/)
 assert.equal(t.run('collectStats().total'),5)
 const updated=t.obj('collectStats()')
 console.log('Real HTTP sync: waiting 5 -> complete 3/5 -> offline retry 4/5, no file imports.')
 await stop();await start()
 const t2=device('',t.store)
 await until(()=>t2.run('!group.loading'))
 t2.run("go('教师')")
 assert.match(t2.read(),/4<\/strong> \/ 5 人已完成/)
 const resume=device(seats[0])
 await waitKid(resume);resume.run('studentStart()')
 assert.equal(resume.run('s.complete'),true)
 assert.equal(resume.run('s.dialogue.turn'),3)
 // Republish the same lesson. The old attempt is read-only and late packets cannot overwrite it.
 t2.run('selectCard(8)')
 await t2.run('publishDay(8)')
 assert.equal(t2.run('collectStats().total'),0)
 assert.equal((await post(duplicate)).status,409)
 await t2.run('pastGroup(0)')
 assert.match(t2.nodes.dialog.innerHTML,/4<\/strong> \/ 5 人已完成/)
 t2.run('dlg.close()')
 const alt=device(seats[0])
 await waitKid(alt);alt.run('studentStart()')
 const alternate='面积不变，因为只要高一样，所有梯形的面积就都相等'
 for(const line of [...snapshot[0].words.slice(0,2),alternate])alt.say(line)
 alt.finish();await waitKid(alt);await t2.tick()
 const control=t2.obj('assessEvidence(Object.values(group.data.rows)[0].record)')
 assert.equal(control[3].level,2)
 assert.equal(control[0].level,2)
 assert.equal(control[3].quotes[0].text,alternate)
 assert.equal(snapshot[0].ratings[3].level,3)
 assert.ok(!t2.read().includes('SECRET_NOTE'))
 console.log('Control: same final answer, different justification ->',snapshot[0].ratings[3].label,'vs',control[3].label)
 // All lessons have five evidence lenses, with no score invented from an empty record.
 for(let i=0;i<20;i++){
  assert.deepEqual(t2.obj('assessEvidence(newDay(UNIT['+i+'])).map(d=>d.level)'),[0,0,0,0,0])
 }
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({stats,updated,snapshot,question,control},null,2))
 await t2.run('deleteRoom()')
 assert.equal((await post({...creds,op:'task'})).status,403)
 console.log('PASS. Archive, duplicate & outdated submissions, teacher reload, student resume, privacy and deletion verified.')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(stop)
