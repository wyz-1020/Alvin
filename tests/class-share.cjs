'use strict'
// Use both listeners on loopback. No classroom data or network interfaces are exposed.
const http=require('node:http'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {once}=require('node:events')
const folder=process.env.ALVIN_TEST_SERVER?path.dirname(process.env.ALVIN_TEST_SERVER):path.join(__dirname,'..')
const {createClasses}=require(path.join(folder,'classroom.cjs'))
const rooms=createClasses({directory:fs.mkdtempSync(path.join(process.env.ALVIN_TEST_WORK||os.tmpdir(),'alvin-share-')),
 page:path.resolve(process.argv[2]||path.join(folder,'Alvin-Unit.html')),interfaces:()=>['127.0.0.1'],sharePort:0})
const teacher=http.createServer((req,res)=>rooms.handle(req,res,'127.0.0.1:'+teacher.address().port))
const api=(origin,body)=>fetch(origin+'/api/class',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Alvin':'1'},body:JSON.stringify(body)})
async function test(){
 teacher.listen(0,'127.0.0.1');await once(teacher,'listening')
 const host='http://127.0.0.1:'+teacher.address().port
 const created=await (await api(host,{op:'create',names:['甲','乙']})).json()
 const admin={room:created.id,owner:created.owner}
 const pupil={room:created.id,token:created.roster[0].token}
 const a=await (await api(host,{...admin,op:'publish',previous:null,day:8})).json()
 const {share}=await (await api(host,{...admin,op:'share',ip:'127.0.0.1'})).json()
 assert.ok(share?.startsWith('http://127.0.0.1:'))
 try{
  const html=await (await fetch(share+'/student')).text()
  assert.ok(html.includes('<meta name="alvin-pupil" content="lan">'))
  for(const key of [admin.owner,pupil.token,created.roster[1].token,'<meta name="alvin-teacher"','<meta name="alvin-service"'])assert.ok(!html.includes(key))
  for(const url of ['/','/connect','/api/status','/api/chat','/api/voice/listen'])assert.equal((await fetch(share+url)).status,404)
  for(const op of ['read','share','publish','history','delete','create'])assert.equal((await api(share,{...admin,op})).status,403)
  assert.equal((await api(share,{...pupil,op:'task'})).status,200)
  const payload={...pupil,op:'submit',base:0,assignment:a.assignment.id,data:{responses:[42],clues:[],events:[{role:'kid',key:'open',text:'42平方米',files:['PRIVATE_IMAGE']}],note:'PRIVATE_NOTE'}}
  assert.equal((await api(share,{...payload,data:{...payload.data,complete:true}})).status,400)
  assert.equal((await api(share,payload)).status,200)
  const teacherData=await (await api(host,{...admin,op:'read'})).json()
  assert.equal(Object.keys(teacherData.rows).length,1)
  assert.ok(!JSON.stringify(teacherData).includes('PRIVATE'))
  const other=await (await api(share,{...pupil,op:'task',token:created.roster[1].token})).json()
  assert.equal(other.progress,undefined)
  assert.equal((await api(host,{...admin,op:'stop'})).status,200)
  await assert.rejects(fetch(share+'/student'))
  console.log('Student-only listener passed: delivery, isolation from teacher settings, no raw files, second seat isolated, stop sharing.')
 }finally{await api(host,{...admin,op:'delete'})}
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{rooms.stopSharing();teacher.close()})
