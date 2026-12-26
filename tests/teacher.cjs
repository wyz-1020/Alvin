'use strict'
// Exercise the generated single-file program with synthetic records, UI doubles and a mock provider.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {generate,promptFor}=require('../alvin-server.cjs')
const html=fs.readFileSync(path.join(__dirname,'..','Alvin-Unit.html'),'utf8')
const parts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
assert.equal(parts.length,3)
const nodes={},store=new Map(),sent=[]
function node(q){
 if(q.startsWith('meta'))return q.includes('teacher')?{content:'ready'}:null
 return nodes[q]??={value:'',hidden:false,isConnected:true,dataset:{},innerText:'',scrollIntoView(){},showModal(){this.open=true},close(){this.open=false},focus(){},classList:{add(){},remove(){},toggle(){}}}
}
const context=vm.createContext({atob,crypto,AbortController,location:{hash:''},confirm:()=>true,window:{addEventListener(){}},
 document:{querySelector:node,body:node('body'),addEventListener(){}},
 localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},clearTimeout(){},setTimeout(){}})
const run=src=>vm.runInContext(src,context)
for(const src of parts)run(src)
const obj=src=>JSON.parse(run('JSON.stringify('+src+')'))
// Leave only the page switch stubbed. The program will render the actual teacher and projection templates.
run('go=p=>{page=p};msg=()=>{};endVoice=()=>{}')
const secret=crypto.randomUUID(),id=crypto.randomUUID()
let response
const fake=async(url,opt)=>{
 sent.push(JSON.parse(JSON.parse(opt.body).messages[1].content))
 return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(response)}}]}))
}
const api=payload=>generate(secret,payload,fake)
context.mock=api
async function check(){
 run("page='教师';screen='home';s=newDay(UNIT[7]);draw()")
 assert.equal(nodes.header.innerHTML.match(/<nav>(.*?)<\/nav>/)[1].split('<button').length,3)
 assert.ok(!nodes.header.innerHTML.includes('课堂'))
 assert.match(nodes.main.innerHTML,/选择课时/)
 assert.equal(run('typeof unitLesson'),"undefined")
 assert.equal(run('typeof lesson'),"undefined")
 run("selectCard(9);showTeacherStep(1)")
 assert.equal(run('s.day'),8)
 assert.match(nodes.main.innerHTML,/等孩子来教艾文/)
 run("selectCard(8)")
 assert.equal(run('collectStats().total'),0)
 node('#lessonFocus').value='1'
 await run('generatePlan(8)')
 assert.match(node('#lessonBrief').value,/为什么/)
 assert.equal(run('s.brief'),undefined)
 run('modelCall=mock;liveModel.enabled=true')
 response={kind:'plan',text:'我想用纸片拼舞台。你能教我该怎么拼吗？'}
 await run('generatePlan(8)')
 assert.equal(run('dailyDrafts.get(8).text'),response.text)
 run('publishDay(8)')
 assert.equal(run('teacherStep'),1)
 assert.match(nodes.main.innerHTML,/导入学生摘要/)
 run('teachScreen()')
 assert.ok(nodes.main.innerHTML.includes(response.text))
 assert.equal(run('dailyDrafts.has(8)'),false)
 assert.equal(promptFor({...obj('buildConversation(s,[{role:"kid",text:"想想"}])'),role:'alvin',goal:'repair'}).context.今日委托,response.text)
 run("nextQuestion(s,unitCard(),'42平方米',[]);s.clues.push(2);pushSpeech(s.dialogue,'kid','expertQuery','PRIVATE_QUERY');pushSpeech(s.dialogue,'expert','repair','PRIVATE_HINT');nextQuestion(s,unitCard(),'两个一样的梯形拼起来，一半是21平方米',[]);nextQuestion(s,unitCard(),'两条底的和不变，所以面积不变',[]);s.teacherNote='PRIVATE_NOTE';unitTeacher()")
 assert.match(nodes.main.innerHTML,/求助后改对/)
 assert.ok(!nodes.main.innerHTML.includes('PRIVATE_NOTE'))
 run('showWork()')
 assert.match(nodes.dialog.innerHTML,/42平方米/)
 assert.match(nodes.dialog.innerHTML,/AI 分析这次讲解/)
 run('dlg.close()')
 assert.deepEqual(obj('collectStats()'),{total:1,help:1,demonstration:1,wrong:1,corrected:1,helpRepair:1,transfer:1,tested:0,pass:0,confirmed:0,spoken:1})
 assert.equal(run("evidenceFacts({...s,dialogue:{events:s.dialogue.events.filter(e=>e.role!=='expert')}}).helpRepair"),false)
 assert.equal(run('chosenCheck()'),1)
 const summary=obj('factSummary(evidenceFacts(s))')
 const data={type:'alvin-summary-v1',day:8,learner:id,summary:{...summary,confirmed:true,hidden:'PRIVATE'},trial:false}
 context.data=data
 assert.equal(run('importRow(data,7,false)'),undefined)
 assert.equal(run('importRow(data,8,true)'),undefined)
 assert.equal(run('importRow({...data,summary:{...data.summary,pass:true}},8,false)'),undefined)
 assert.equal(run("importRow({...s,learner:learnerId()},8,false).corrected"),true)
 assert.equal(run('importRow(data,8,false).hidden'),undefined)
 context.input={isConnected:true,files:[data,data,{...data,day:9},{...data,trial:true},{...data,learner:run('s.learner')}].map(d=>({text:async()=>JSON.stringify(d)}))}
 await run('importClass(input)')
 assert.equal(run('collectStats().total'),2)
 run('classCache.clear()')
 assert.equal(run('collectStats().total'),2)
 assert.ok(!store.get(run('reportKey(8)')).includes('PRIVATE'))
 response={kind:'analysis',quote:'一半是21平方米',text:'已经提到一半。还可以问一问为什么两块一样大。'}
 assert.equal(run('collectStats().confirmed'),1)
 assert.match(nodes.main.innerHTML,/1<\/strong> \/ 2 份已完成/)
 run('showSummary(data.learner)')
 assert.ok(!nodes.dialog.innerHTML.includes('PRIVATE'))
 run('showWork()')
 await run('assessAI()')
 run('dlg.close();showTeacherStep(2)')
 assert.match(nodes.main.innerHTML,/求助后改对了数值/)
 assert.equal(run('s.observation.quote'),response.quote)
 assert.equal(sent.at(-1).学生讲解.length,3)
 assert.equal(sent.at(-1).求助层级[0],'示范')
 assert.ok(!JSON.stringify(sent).includes('PRIVATE'))
 response={kind:'recommend',pick:0,text:'请先独立算一块展板的面积。'}
 await run('recommendAI()')
 assert.ok(!JSON.stringify(sent.at(-1)).includes('一半是21平方米'))
 assert.equal(sent.at(-1).班级记录.total,2)
 assert.equal(run('chosenCheck()'),0)
 assert.ok(!JSON.stringify(sent).includes(id))
 run('chooseVariant(1)')
 assert.ok(!nodes.main.innerHTML.includes('PRIVATE')&&!nodes.main.innerHTML.includes('教师揭晓'))
 assert.match(nodes.main.innerHTML,/一个梯形的面积是多少/)
 const clipboard=[]
 context.navigator={clipboard:{writeText:async t=>clipboard.push(t)}}
 node('#tomorrowQuestion').textContent=nodes.main.innerHTML.match(/id="tomorrowQuestion">([^<]*)</)[1]
 await run('copyQuestion()')
 assert.deepEqual(clipboard,[run('verification(unitCard(),1).check')])
 assert.equal(run('s.proof.length'),0)
 // Older results stay readable, without adding a new answer form.
 run("s.proof.push({q:0,variant:1,value:'40',reason:'两个一样大，所以取一半 <img>'})")
 assert.equal(run('collectStats().pass'),1)
 assert.ok(!run('assessmentPanel()').includes('DeepSeek 观察'))
 run("s.proof.push({q:0,value:'27',reason:'重新检查'})")
 assert.equal(run('collectStats().pass'),0)
 assert.match(run('report()'),/一个梯形的面积/)
 assert.match(run('report()'),/&lt;img&gt;/)
 assert.equal(run("correctProof(unitCard(),{value:'28'})"),true)
 assert.equal(run("correctProof(UNIT[6],{value:''})"),false)
 assert.equal(run('suggestedCheck().ai'),undefined)
 const learner=run('s.learner')
 run('publishDay(9)')
 assert.equal(run('s.learner'),learner)
 assert.equal(run('s.history[0].proof.length'),2)
 assert.equal(run('collectStats().total'),0)
 for(let i=1;i<=20;i++){
  context.index=i
  run('s=newDay(UNIT[index-1]);selectCard(index)')
  assert.match(nodes.main.innerHTML,/发布第/)
  assert.ok(nodes.main.innerHTML.includes('id="day"')&&nodes.main.innerHTML.includes('id="publish-day"'))
  for(const event of nodes.main.innerHTML.matchAll(/on\w+="([^"]+)"/g))new vm.Script(event[1])
  run('showTeacherStep(1)')
  assert.ok(nodes.main.innerHTML.includes('看明日变式'))
  run('showTeacherStep(2)')
  for(const variant of [0,1]){
   run('chooseVariant('+variant+')')
   const item=obj('verification(unitCard(),'+variant+')')
   assert.ok(nodes.main.innerHTML.includes(item.check)&&nodes.main.innerHTML.includes(item.review))
   assert.match(nodes.main.innerHTML,/<details><summary>参考解法与追问/)
   assert.ok(!nodes.main.innerHTML.includes('id="check"'))
   assert.ok(!nodes.main.innerHTML.includes('undefined'))
   for(const event of nodes.main.innerHTML.matchAll(/on\w+="([^"]+)"/g))new vm.Script(event[1])
   assert.equal(run('s.proof.length'),0)
  }
  assert.equal(run('chosenCheck()'),1)
  run('s.complete=true')
  assert.equal(run('chosenCheck()'),run('suggestedCheck().pick'))
  assert.equal(run('chosenCheck()'),i===8?1:0) // The imported record for lesson 8 still matters.
 }
 run('classicMode();changeTask();dlg.close()')
 assert.equal(run('s.day'),20)
 run('classicMode();publish();showTeacherStep(1);showTeacherStep(2);switchSquare()')
 assert.equal(run('s.day'),undefined)
 assert.match(nodes.main.innerHTML,/复制题目/)
 const invalid=async(payload,reply,code='format')=>{
  response=reply
  await assert.rejects(api({lesson:8,...payload}),{code})
 }
 await invalid({role:'plan',focus:1},{kind:'plan',text:'21平方米'})
 await invalid({role:'plan',focus:'constructor'},null,'bad')
 await invalid({role:'analysis',turns:['试着旋转']},{kind:'analysis',quote:'已经掌握',text:'虚构原话'})
 await invalid({role:'recommend',stats:sent.find(a=>a.班级记录).班级记录},{kind:'recommend',pick:2,text:'不支持的题号'})
 console.log('Teacher planning, actual dialogue, duplicate imports, evidence quotes, 40 next-day variants and question-only copying, archive and privacy checks passed.')
}
check().catch(e=>{console.error(e);process.exitCode=1})
