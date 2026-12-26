'use strict'
// Isolated loopback test. All five users, the recording and the provider are synthetic.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const assert=require('node:assert/strict')
const {createServer}=require('../alvin-server.cjs')
const {tasks}=require('../school-reports.cjs')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alvin-school-'))
const blank=()=>({v:2,place:'town',spots:Object.fromEntries(tasks.filter(t=>t.place==='garden').map(t=>[t.task,{stage:'new',log:[]}]))})
let at=Date.now(),origin,app,called=0
const calls=[]
const ev=(type,data={})=>({type,at:at++,...data})
const build=value=>ev('build',{value,scene:'施工'})
const first=(value,why)=>ev('first',{value,why})
function finishAll(){
 const s=blank()
 s.puzzle={items:[]};s.lite={}
 for(const t of tasks){
  const q={stage:'done',log:[]}
  if(t.place==='puzzle'){
   q.log.push(ev('join',{turns:1,tries:0}),ev('say',{why:t.solution}))
   s.puzzle.items.push(q)
  }else{
   q.log.push(first(t.answer,t.solution),build(t.answer))
   if(t.place==='garden'){q.log.push(ev('place'));s.spots[t.task]=q}
   else (s.lite[t.place]??={items:[]}).items.push(q)
  }
 }
 return s
}
async function start(auto=false){
 const request=async(_,options)=>{
  assert.doesNotMatch(options.body,/学生甲|s01|password|elvinPupil/)
  called++
  const [system,body]=JSON.parse(options.body).messages.map(m=>m.content)
  const context=JSON.parse(body)
  if(context.教材){
   assert.deepEqual(context,{教材:'每行有三颗星，摆成四行。',教学重点:'相同加数',题数:2})
   const first={topic:'乘法',question:'共有几颗星？',answer:'12颗',quote:'每行有三颗星'}
   const items=[first,first,{question:'再摆一行呢？',quote:'书上没有这一句',scene:'garden'}]
   return Response.json({choices:[{message:{content:JSON.stringify({items})}}]})
  }
  if(context.讲解){
   const role=system.includes('形成性评价员')?'check':system.includes('提示专家')?'help':system.includes('三轮原话')?'grade':system.includes('换场景')?'transfer':'ask'
   calls.push({role,context})
   const output=role==='check'&&context.轮次===2?
    {wrong:false,gist:context.本次作答.includes('剪拼成长方形'),quotes:['剪拼成长方形','面积不变','底变成长','高变成宽','长乘宽'].map(q=>context.本次作答.includes(q)?q:'')}:
    role==='check'?{pass:!context.本次作答.includes('图案'),feedback:'能从图上指出一条高吗？'}:role==='grade'?{summary:'三轮都有讲解，请核对数学关系。',ratings:Array.from({length:3},()=>({level:4,note:'可以结合原话核对。',ask:'换个数字会怎样？'}))}:
    {text:({help:'先圈出条件，再想应该用哪个量。',ask:'我还不懂，能指着图讲讲你的理由吗？',transfer:'我再换个情境试一试。'})[role]}
   return Response.json({choices:[{message:{content:JSON.stringify(output)}}]})
  }
  const ratings=Array.from({length:5},()=>({level:3,turns:[1],reason:'回传的模拟评阅',ask:'理由是什么？'}))
  return Response.json({choices:[{message:{content:JSON.stringify({ratings})}}]})
 }
 app=createServer({classDirectory:dir,schoolEnabled:true,request,auto,envKey:'sk-'+'mock'.repeat(5),voiceEngine:async()=>Buffer.from('底乘高')})
 await new Promise(r=>app.listen(0,'127.0.0.1',r))
 origin='http://127.0.0.1:'+app.address().port
}
const stop=()=>new Promise(r=>app.close(r))
async function client(id){
 const file=path.join(dir,'campus','首次登录.txt')
 const password=fs.readFileSync(file,'utf8').split(/\r?\n/).map(s=>s.split(/\s+/)).find(x=>x[1]===id)[2]
 let cookie=''
 const api=id==='teacher'?'/api/desk':'/api/player'
 const post=async(op,data={},expected=200,route=api)=>{
  const voice=route==='/api/voice/listen'
  const res=await fetch(origin+route,{method:'POST',headers:{cookie,origin,'Content-Type':voice?'application/octet-stream':'application/json','X-Alvin':'1'},
   body:voice?Buffer.alloc(800):JSON.stringify({student:id,op,...data})})
  const json=await res.json()
  assert.equal(res.status,expected,op+' '+route+' '+(json.error||''))
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  return json
 }
 await post('read',{},401)
 await post('login',{id,password})
 return post
}
async function main(){
 await start()
 const teacher=await client('teacher'),users=await Promise.all(['s01','s02','s03','s04','s05'].map(client))
 const [a,b,c,d,e]=users
 await a('read',{},401,'/api/desk')
 const book={source:'每行有三颗星，摆成四行。',focus:'相同加数',count:2}
 await a('bookGenerate',book,401,'/api/desk')
 await teacher('bookGenerate',book,400)
 await a('load',{student:'s02'},409)
 assert.equal((await a('listen',{},200,'/api/voice/listen')).text,'底乘高')
 const card=await teacher('assign',{title:'额外练习',question:'讲一讲对应的高。',to:'s01'})
 assert.equal(card.tasks.length,18);assert.ok(card.tasks.every(t=>t.target))
 const key=card.extra[0].id
 assert.equal((await b('inbox')).extra.length,0)
 await b('answer',{key,result:'不应成功',why:'不在名单'},404)
 await a('answer',{key,result:'4',why:'高与底垂直',whyVoice:'edited'})
 await teacher('assign',{title:'全班',question:'可以举个例子吗？'})
 assert.equal((await b('inbox')).extra.length,1)
 const sync=(who,state,prev={run:'',revision:0},status=200)=>who('sync',{...prev,state},status)
 const s=blank(),q=s.spots.fence
 q.log.push(first(40,'一圈就是周长'),build(40));q.stage='try'
 const one=await sync(a,s)
 let view=(await teacher('read')).runs[0]
 assert.equal(view.records.length,2);assert.equal(Object.keys(view.reports).length,0)
 assert.equal(view.skills.topics[0].status,'需再核实')
 q.log.push(ev('hint',{n:1,text:'大门在哪里'}),ev('revise',{value:38,from:40,why:'刚才漏了大门，周长要减去大门的宽度',dictation:'voice'}),build(38),ev('place'))
 q.stage='test'
 await sync(a,s,undefined,409)
 const two=await sync(a,s,one)
 view=(await teacher('read')).runs[0]
 const before=view.reports['garden.fence']
 assert.equal(view.records.find(x=>x.type==='reason').dictation,'voice')
 assert.equal(before.fixed,true);assert.equal(before.transfer,null);assert.equal(before.ratings[3].level,0)
 q.log.push(ev('transfer',{nth:1,value:16,ok:true,why:'没扣对'}))
 const three=await sync(a,s,two)
 assert.equal((await teacher('read')).runs[0].reports['garden.fence'].transfer,false)
 q.stage='done';q.log.push(ev('transfer',{nth:2,value:18,ok:true,why:'只用三条边，再减去门宽'}))
 const four=await sync(a,s,three)
 const all=finishAll()
 await sync(b,all)
 const guess=blank()
 guess.spots.lawn={stage:'done',log:[first(24,'这是我随便猜的'),build(24),ev('place')]}
 await sync(c,guess)
 const play={...blank(),...require('../garden-demo.cjs')}
 await sync(d,play,{run:'',revision:0,demo:true})
 const wrong=blank()
 wrong.spots.pond.log.push(first(18,'先算两个梯形的面积'),build(18))
 await sync(e,wrong)
 const desk=await teacher('read'),run=id=>desk.runs.find(r=>r.student===id)
 assert.equal(desk.runs.length,5)
 assert.equal(desk.extra[1].answers.s01[0].whyVoice,'edited')
 assert.equal(run('s01').reports['garden.fence'].id,before.id)
 assert.equal(run('s01').reports['garden.fence'].revision,3)
 assert.equal(run('s01').skills.topics[0].status,'证据较充分')
 assert.equal(Object.keys(run('s02').reports).length,18)
 assert.equal(run('s03').skills.byKey['garden.lawn'].status,'理由待补')
 assert.equal(run('s04').records.length,0)
 assert.equal(run('s05').skills.byKey['garden.pond'].status,'需再核实')
 assert.ok(desk.runs.every(r=>!r.state))
 await teacher('plan',{point:'周长',body:'围一圈，再去掉门宽'})
 await a('restart',four)
 assert.equal((await a('load')).run,'')
 await sync(a,blank())
 await a('logout');await a('load',{},401)
 await stop()
 await start(true)
 const again=await client('teacher')
 const saved=await again('read')
 assert.ok(saved.runs.some(r=>r.id===one.run&&r.archived))
 assert.equal(saved.plans.length,1)
 assert.equal(called,19)
 await again('bookGenerate',{...book,count:7},400)
 const draft=await again('bookGenerate',book)
 assert.equal(draft.cards.length,2)
 assert.equal(draft.cards[0].quote,'每行有三颗星')
 assert.deepEqual(draft.cards[1],{question:'再摆一行呢？'})
 assert.equal((await again('read')).version,saved.version)
 const assessed=saved.runs.find(r=>r.student==='s02')
 for(const assessment of Object.values(assessed.reports)){
  assert.equal(assessment.source,'ai',assessment.key);assert.equal(assessment.ratings.length,5)
  assert.equal(assessment.ratings[2].level,0)
  assert.equal(assessment.ratings[3].level,0)
 }
 await exerciseLessons(await client('s01'),again)
 console.log('5 accounts, 18 tasks, scoped evidence, quiz revisions, assignments, history, restart, speech and mock AI passed')
}
async function exerciseLessons(student,teacher){
 const initial=await student('load')
 const state=initial.state
 let version={run:initial.run,revision:initial.revision}
 const sync=async()=>{version=await student('sync',{state,...version})}
 const view=async()=>(await teacher('read')).runs.find(r=>r.id===version.run)
 const t=tasks.find(x=>x.key==='garden.lawn'),q=state.spots.lawn
 const prompt=async(mode,round,question)=>student('coach',{mode,round,key:t.key,...version,asked:'我想找高',question})
 const first=initial.lessons[t.key].first
 const help=await prompt('help',1,first)
 assert.equal(help.source,'ai')
 q.log.push(ev('expert',{round:1,source:help.source,question:first,why:'我想找高',text:help.text}))
 await sync()
 assert.equal((await view()).skills.byKey[t.key].turns.length,0)
 const respond=async(task,round,question,why)=>{
  const r=await student('respond',{key:task.key,round,question,why,...version})
  const restored=await student('load')
  assert.equal(restored.revision,r.revision)
  Object.assign(state,restored.state);version.revision=r.revision
  return r
 }
 const forge=structuredClone(state)
 forge.spots.lawn.log.push(ev('talk',{round:1,question:first,why:'不知道',source:'bank'}))
 await student('sync',{state:forge,...version},409)
 const wrong=await respond(t,1,first,'底乘斜边，等于30平方米')
 assert.equal(wrong.entry.type,'retry')
 assert.equal(wrong.entry.judge,'local')
 await respond(t,1,first,'底乘高，6 × 4 = 24平方米')
 const next=await prompt('ask',2)
 assert.equal(next.source,'bank')
 assert.equal(next.text,'底乘高这个公式是怎么来的呀？')
 state.spots.lawn.talkPrompt={...next,round:2};await sync()
 const partial=await respond(t,2,next.text,'我改用底乘对应的高，剪拼成长方形面积不变。')
 assert.equal(partial.entry.judge,'ai')
 assert.equal(partial.entry.type,'talk')
 assert.ok(!partial.entry.support)
 assert.equal(partial.entry.text,'')
 assert.equal((await view()).skills.byKey[t.key].facts.filter(f=>f.quote).length,2)
 await student('respond',{round:2,question:next.text,why:'不能再问一次',key:t.key,...version},400)
 assert.equal(Object.keys((await view()).reports).length,0)
 const variant=await prompt('ask',3)
 assert.equal(variant.source,'ai')
 assert.ok(variant.text.includes(t.quiz.ask))
 state.spots.lawn.talkPrompt={...variant,round:3};await sync()
 const finalAnswer=await respond(t,3,variant.text,'15÷2.5=7米')
 assert.equal(finalAnswer.complete,true)
 assert.ok(finalAnswer.entry.support)
 assert.equal(finalAnswer.entry.type,'talk')
 assert.match(finalAnswer.entry.text,/6 米/)
 assert.equal(state.spots.lawn.expertPage,3)
 delete state.spots.lawn.expertPage
 state.spots.lawn.stage='done'
 await sync()
 const r=(await view()).reports[t.key]
 assert.equal(r.source,'ai')
 assert.equal(r.turns.length,3);assert.equal(r.turns[0].helps.length,1)
 assert.deepEqual(r.turns.map(a=>a.retries.length),[1,0,0])
 assert.equal(r.facts.filter(f=>f.quote).length,2)
 assert.ok(r.ratings[2].level<3)
 assert.equal(r.turns[2].answer,'15÷2.5=7米')
 assert.equal(r.turns[2].support,finalAnswer.entry.text)
 assert.equal(calls.at(-1).context.算理证据.length,5)
 assert.deepEqual(calls.filter(x=>x.role!=='check').map(x=>x.role),['help','transfer','grade'])
 assert.equal(calls.at(-1).context.讲解[0].求助[0][1],help.text)
 assert.equal(calls.at(-1).context.讲解[2].专家已补讲,true)
 assert.equal(calls.find(x=>x.role==='transfer').context.讲解.length,2)
 await student('respond',{round:4,question:'再问一题',why:'无效的第四轮',key:t.key,...version},400)
 await teacher('disconnect')
 at=Date.now()+10
 const {item}=require('../school-reports.cjs')
 state.puzzle={items:[]};state.lite={}
 for(const task of tasks){
  if(task===t)continue
  const q={stage:task.place==='puzzle'?'say':'new',log:[]}
  if(task.place==='garden')state.spots[task.task]=q
  else if(task.place==='puzzle'){
   state.puzzle.items.push(q);q.log.push(ev('join',{tries:2,turns:1}))
  }else (state.lite[task.place]??={items:[]}).items.push(q)
 }
 await sync()
 const para='沿高剪下一个三角形，平移到另一边拼成长方形，面积没变，长是原来的底，宽是原来的高，长乘宽就变成了底乘高。'
 const triangle='两个一样的三角形拼成一个平行四边形，底和高没变，原来是一半。'
 const trap='两个完全一样的梯形拼成平行四边形，上底加下底组成新底，高不变，一个梯形占一半。'
 const reasons=[
 '一圈有两条长和两条宽，要减去空出来的门洞','统一单位，每行有几块再乘排数',para,triangle,trap,'分割成三角形和长方形，不重不漏','总面积减去已经占地的面积',
 para,triangle,'沿对角线分成两个三角形，分别以上底和下底为底，同高，三角形面积都要除以二',
 '一公顷是边长一百米的正方形，一百乘一百等于一万平方米','每棵占地相同，总面积除以每棵面积',trap,'箭身是长方形，尖顶三角形是同底等高长方形的一半，不重不漏',
 para,triangle,'围一个点要360度，每个角108度，不能刚好围满','两块三角形砖拼成一个长方形，长方形个数再乘二'
 ]
 for(const [i,task] of tasks.entries()){
  if(task===t)continue
  const spec=initial.lessons[task.key]
  const sequence=[spec.first,spec.probe,spec.quiz.ask]
  for(const [j,question] of sequence.entries()){
   const round=j+1
   if(round>1){item(state,task).talkPrompt={round,text:question,source:'local'};await sync()}
   if(round===1){
    const declined=await respond(task,round,question,'我不知道')
    assert.equal(declined.entry.type,'retry',task.key)
   }
   const answer=j===0&&task.answer!=null?String(task.answer):j===2?spec.quiz.method+'，结果是'+spec.quiz.answer:reasons[i]
   const out=await respond(task,round,question,answer)
   assert.equal(out.entry.type,'talk',task.key+' '+round+' '+answer+' '+out.entry.reason)
   assert.ok(!out.entry.support,task.key+' '+round+' '+answer)
  }
 }
 const final=await view()
 assert.equal(Object.keys(final.reports).length,18)
 for(const report of Object.values(final.reports)){
  assert.equal(report.kind,'lesson');assert.equal(report.turns.length,3)
  assert.equal(report.ratings.length,3)
  if(report.key!==t.key)assert.ok(report.facts.every(f=>f.quote),report.key)
  assert.deepEqual(report.turns.map(a=>a.retries.length),[1,0,0])
 }
 assert.equal(final.reports[t.key].id,r.id)
 console.log('All 18 three-turn reports, guided help, AI question context, fixed transfer and answer checks passed')
}
main().catch(err=>{console.error(err);process.exitCode=1}).finally(async()=>{
 if(app?.listening)await stop()
 const safe=path.resolve(dir)
 if(path.dirname(safe)===path.resolve(os.tmpdir())&&path.basename(safe).startsWith('alvin-school-'))fs.rmSync(safe,{recursive:true})
})
