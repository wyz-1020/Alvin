'use strict'
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {randomUUID}=require('node:crypto')
const {createServer,promptFor,generate,MODEL}=require('../alvin-server.cjs')
const secret='sk-'+randomUUID()
const payload={lesson:8,role:'alvin',goal:'repair',history:[{role:'kid',text:'42平方米',action:'旋转拼图',files:['PRIVATE_FILE'],private:'HIDDEN'}]}
async function run(){
 let calls=[]
 const fake=async(url,options)=>{
  assert.equal(url,'https://api.deepseek.com/chat/completions')
  assert.equal(options.headers.Authorization,'Bearer '+secret)
  const params=JSON.parse(options.body)
  assert.equal(params.model,MODEL)
  assert.ok(!options.body.includes('PRIVATE_FILE')&&!options.body.includes('HIDDEN'))
  const parts=JSON.parse(params.messages[1].content)
  calls.push(parts)
  let result={kind:'test',text:'5'}
  if(parts.目标)result=parts.帮助层级?{kind:'help',text:'先把两个一样的梯形拼起来。'}:{kind:'ask',text:'拼成的大图里有几个一样的梯形？'}
  if(parts.侧重)result={kind:'plan',text:'小老师，我想知道拼成的大图和原来的舞台有什么关系，你能画给我看吗？'}
  if(parts.班级记录)result={kind:'recommend',pick:1,text:'可以用大图反推原来的面积，请孩子解释两个面积之间的关系。'}
  if(parts.学生讲解)result={kind:'analysis',quote:'一个舞台只有一半',text:'孩子区分了大图和一个舞台，可以追问为什么正好分成相等的两份。'}
  return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]}))
 }
 const app=createServer({request:fake,envKey:''})
 app.listen(0,'127.0.0.1')
 await once(app,'listening')
 const base='http://127.0.0.1:'+app.address().port
 const post=(path,body,headers={})=>fetch(base+path,{method:'POST',body,headers:{Origin:base,...headers},redirect:'manual'})
 try{
  assert.equal((await fetch(base+'/alvin-server.cjs')).status,404)
  const ctrl=await fetch(base+'/connect')
  assert.ok((await ctrl.text()).includes('type="password"'))
  const res=await post('/connect',new URLSearchParams({key:secret}))
  assert.equal(res.status,303)
  const cookie=res.headers.get('set-cookie').split(';')[0]
  const headers={Cookie:cookie,'X-Alvin':'1','Content-Type':'application/json'}
  const root=await (await fetch(base+'/',{headers})).text()
  assert.ok(root.includes('alvin-service" content="active')&&!root.includes(secret))
  assert.ok(root.includes('alvin-teacher" content="ready'))
  assert.equal((await post('/api/chat',JSON.stringify(payload),{...headers,Origin:'https://example.com'})).status,403)
  assert.equal((await post('/api/chat',JSON.stringify(payload),{...headers,Cookie:''})).status,401)
  assert.equal((await post('/api/chat','not-json',headers)).status,400)
  let ask=await post('/api/chat',JSON.stringify(payload),headers)
  assert.equal((await ask.json()).kind,'ask')
  const advice=await post('/api/chat',JSON.stringify({...payload,role:'expert',query:'如何拼',level:0}),headers)
  assert.equal((await advice.json()).kind,'help')
  assert.equal(calls.at(-1).帮助层级,'一点提示')
  // Exercise the same three teacher requests with an isolated, synthetic session.
  const teacher=async(role,data)=>{
   const body=JSON.stringify({role,lesson:8,teacherNote:'HIDDEN',photo:'PRIVATE_FILE',...data})
   const before=calls.length
   assert.equal((await post('/api/chat',body,{...headers,Cookie:''})).status,401)
   assert.equal(calls.length,before)
   const response=await post('/api/chat',body,headers)
   assert.equal(response.status,200)
   const reply=await response.json()
   assert.equal(reply.kind,role)
   assert.equal(calls.length,before+1)
   return reply
  }
  await teacher('plan',{focus:1})
  assert.equal(calls.at(-1).侧重,'说清理由')
  const stats={total:1,help:1,demonstration:0,wrong:1,corrected:1,transfer:0,tested:0,pass:0}
  const turns=['我算出42平方米。','拼起来有两个一样的舞台，一个舞台只有一半，所以是21平方米。']
  assert.equal((await teacher('recommend',{stats,turns})).pick,1)
  assert.deepEqual(calls.at(-1).班级记录,stats)
  assert.equal(calls.at(-1).可选课堂题.length,2)
  assert.ok(!JSON.stringify(calls.at(-1)).includes(turns[0]))
  const note=await teacher('analysis',{turns,help:[0],proof:null})
  assert.ok(turns.some(t=>t.includes(note.quote)))
  assert.deepEqual(calls.at(-1).学生讲解,turns)
  assert.equal(calls.at(-1).课堂数值核对,'未观察')
  assert.deepEqual(calls.at(-1).求助层级,['提示'])
  const p=promptFor({...payload,history:Array.from({length:14},()=>({role:'kid',text:'a@example.com'}))})
  assert.equal(p.context.对话.length,10)
  assert.ok(!JSON.stringify(p.context).includes('a@example.com'))
  const fakeText=output=>async()=>new Response(JSON.stringify({choices:[{message:{content:output}}]}))
  await assert.rejects(generate(secret,payload,fakeText('  ')),{code:'format'})
  await assert.rejects(generate(secret,payload,fakeText('{"kind":"ask","text":"所以是21平方米，你会了吗？"}')),{code:'limit'})
  await assert.rejects(generate(secret,payload,fakeText('{"kind":"recap","text":"21平方米"}')),{code:'format'})
  await assert.rejects(generate(secret,payload,async()=>new Response(secret,{status:402})),{code:'balance'})
  assert.equal((await post('/api/disconnect','{}',headers)).status,200)
  assert.equal((await post('/api/chat',JSON.stringify(payload),headers)).status,401)
  console.log('Connection, restricted routes, role selection, context limits, response validation, errors and disconnect passed.')
 }finally{app.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
