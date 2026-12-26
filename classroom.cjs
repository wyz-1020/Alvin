'use strict'
// A teacher token never travels in a pupil link. Only opt-in, student-only LAN routes
// are shared. The regular AI server continues to bind to 127.0.0.1.
const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path')
const {randomUUID:uuid}=require('node:crypto')
const validId=x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(x)
const bad=(text='提交内容不完整。',status=400)=>{throw Object.assign(new Error(text),{status})}
const deny=()=>bad('班级入口无效，请向老师确认链接。',403)
const clean=(x,n)=>typeof x==='string'?x.slice(0,n).replace(/sk-[a-z0-9_-]{12,}/ig,'[已隐藏]').replace(/\b1[3-9]\d{9}\b/g,'[电话]').replace(/[\w.+-]+@[\w.-]+\.\w+/g,'[邮箱]'):''
function evidence(data,day){
 if(!Array.isArray(data?.events)||!data.events.length||data.events.length>180)bad()
 const events=data.events.map(e=>{
  if(!['kid','alvin','expert','event'].includes(e?.role)||typeof e.text!=='string')bad()
  return {role:e.role,key:clean(e.key,24),text:clean(e.text,1100),action:clean(e.action,100),at:clean(e.at,10)}
 })
 const nums=(list,rule)=>{if(!Array.isArray(list)||list.length>180||!list.every(rule))bad();return list}
 const clues=nums(data.clues,x=>[0,1,2].includes(x)),responses=nums(data.responses,Number.isFinite)
 const kids=events.filter(e=>e.role==='kid'&&e.key!=='expertQuery')
 if(!kids.length&&!clues.length)bad()
 if(data.complete&&(!kids.length||!events.some(e=>e.role==='event'&&e.key==='confirm')||
    !events.some(e=>e.role==='alvin'&&e.key==='done')||(day===19&&!data.built)))bad()
 return {day,complete:!!data.complete,clues,responses,dialogue:{events,turn:kids.length,mode:data.complete?'done':'talk',flagged:clean(data.flagged,220)}}
}
function privateIPs(){
 return [...new Set(Object.values(os.networkInterfaces()).flat().filter(v=>v&&!v.internal&&v.family==='IPv4'&&/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(v.address)).map(v=>v.address))]
}
function createClasses({directory,page,interfaces=privateIPs,sharePort=17644}){
 const cache=new Map()
 let shared=null,sharing=false
 function file(id){if(!validId(id))deny();return path.join(directory,id+'.json')}
 function load(id){
  const f=file(id)
  if(!cache.has(id)){
   if(!fs.existsSync(f))deny()
   cache.set(id,JSON.parse(fs.readFileSync(f,'utf8')))
  }
  return cache.get(id)
 }
 function store(room){
  fs.mkdirSync(directory,{recursive:true,mode:0o700})
  const name=file(room.id),tmp=name+'.tmp'
  fs.writeFileSync(tmp,JSON.stringify(room),{mode:0o600})
  fs.renameSync(tmp,name)
  cache.set(room.id,room)
 }
 function summary(room,since){
  const info={version:room.version,share:shared?.id===room.id?shared.url:''}
  if(since===room.version)return info
  return {...info,id:room.id,title:room.title,roster:room.roster,assignment:room.assignment,rows:room.rows,
   past:room.past.map(a=>a.assignment)}
 }
 function stopSharing(){if(shared){shared.server.close();shared.server.closeAllConnections();shared=null}}
 async function openSharing(room,ip){
  if(sharing||(shared&&shared.id!==room.id))bad('另一班级正在使用局域网入口。',409)
  if(!interfaces().includes(ip))bad('请选择这台电脑当前的局域网地址。')
  sharing=true
  try{
   stopSharing()
   const service=http.createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'none'; img-src data: blob:; media-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
    const host=ip+':'+service.address().port
    if(req.headers.host!==host||shared?.server!==service){res.writeHead(403);return res.end()}
    if(req.method==='GET'&&req.url==='/student'){
     res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'})
     return res.end(fs.readFileSync(page,'utf8').replace('<title>','<meta name="alvin-pupil" content="lan"><title>'))
    }
    if(req.url!=='/api/class'){res.writeHead(404);return res.end()}
    handle(req,res,host,room.id)
   })
   service.requestTimeout=15000
   await new Promise((resolve,reject)=>{
    service.once('error',reject)
    service.listen(sharePort,ip,resolve)
   })
   shared={server:service,id:room.id,url:'http://'+ip+':'+service.address().port}
   return {share:shared.url}
  }finally{sharing=false}
 }
 async function operate(p,lan){
  if(!p||typeof p!=='object')bad()
  if(lan&&(p.room!==lan||!['task','submit'].includes(p.op)))deny()
  if(p.op==='create'){
   if(!Array.isArray(p.names)||!p.names.length||p.names.length>60)bad('请输入 1 至 60 个不同的学生代号。')
   const names=p.names.map(n=>clean(n,24).trim())
   if(new Set(names).size!==names.length||names.some(n=>!n||n.length>16))bad('请用不重复的学生代号，每个最多 16 字。')
   const room={id:uuid(),owner:uuid(),title:clean(p.title,28).trim()||'数学班',version:1,
    roster:names.map(name=>({id:uuid(),name,token:uuid()})),assignment:null,rows:{},past:[]}
   store(room)
   return {...summary(room),owner:room.owner}
  }
  const room=load(p.room)
  if(['task','submit'].includes(p.op)){
   const pupil=room.roster.find(x=>x.token===p.token)
   if(!pupil)deny()
   const a=room.assignment,prior=room.rows[pupil.id]
   if(p.op==='task'){
    const response={name:pupil.name,title:room.title,id:pupil.id,assignment:a,revision:prior?.revision||0}
    if(prior&&(p.assignment!==a.id||p.revision!==prior.revision))response.progress=prior.record
    return response
   }
   if(!a||a.id!==p.assignment)bad('老师已更换任务，请查看新任务。',409)
   const record=evidence(p.data,a.day)
   if(prior&&JSON.stringify(prior.record)===JSON.stringify(record))return {revision:prior.revision}
   if(p.base!==(prior?.revision||0)||prior?.record.complete&&!record.complete)bad('已有新记录，请刷新同步。',409)
   if(prior){
    const original=prior.record.dialogue.events.filter(e=>e.role==='kid')
    const latest=record.dialogue.events.filter(e=>e.role==='kid')
    if(original.some((e,i)=>e.text!==latest[i]?.text||e.key!==latest[i]?.key))bad('该入口已在别处使用。',409)
   }
   const row={record,revision:p.base+1,updated:Date.now()}
   store({...room,version:room.version+1,rows:{...room.rows,[pupil.id]:row}})
   return {revision:row.revision}
  }
  if(lan||room.owner!==p.owner)deny()
  if(p.op==='read')return summary(room,p.since)
  if(p.op==='history'){
   const entry=room.past.find(x=>x.assignment.id===p.assignment)
   if(!entry)bad('没有这次任务。',404)
   return entry
  }
  if(p.op==='publish'){
   if(!Number.isInteger(p.day)||p.day<1||p.day>20)bad()
   if(p.previous!==(room.assignment?.id||null))bad('其他页面已发布新任务，请刷新后再发布。',409)
   const assignment={id:uuid(),day:p.day,brief:clean(p.brief,160),created:Date.now()}
   const past=room.assignment?[{assignment:room.assignment,rows:room.rows},...room.past]:room.past
   const next={...room,version:room.version+1,assignment,rows:{},past}
   store(next)
   return summary(next)
  }
  if(p.op==='addresses')return {ips:interfaces()}
  if(p.op==='share')return openSharing(room,p.ip)
  if(p.op==='stop'){if(shared?.id===room.id)stopSharing();return {share:''}}
  if(p.op==='delete'){
   if(shared?.id===room.id)stopSharing()
   fs.unlinkSync(file(room.id));cache.delete(room.id);return {deleted:true}
  }
  bad()
 }
 async function handle(req,res,host,lan=null){
  const send=(status,data)=>{if(!res.destroyed){res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(data))}}
  try{
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-alvin']!=='1'||req.headers['content-type']?.split(';')[0]!=='application/json')deny()
   const chunks=[]
   let n=0
   for await(const part of req){n+=part.length;if(n>768000)bad('讲解过长，尚未同步。',413);chunks.push(part)}
   let p
   try{p=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{bad()}
   send(200,await operate(p,lan))
  }catch(e){send(e.status||500,{error:e.status?e.message:'班级服务暂时不可用，请检查存储或端口。'})}
 }
 // Only a teacher with both an active model session and the room owner token
 // can request this. Keep feedback outside record, which goes back to a pupil.
 function assessment(p){
  const locate=()=>{
   const room=load(p.room)
   const row=validId(p.seat)&&room.rows[p.seat]
   if(room.owner!==p.owner||room.assignment?.id!==p.assignment||!row||
      row.revision!==p.revision||row.record.day!==p.lesson)throw Object.assign(new Error('stale'),{code:'stale'})
   return {room,row}
  }
  const {row}=locate()
  return {record:row.record,cached:row.assessment,commit(result){
   const {room,row:latest}=locate()
   if(latest.assessment)return latest.assessment
   store({...room,version:room.version+1,rows:{...room.rows,[p.seat]:{...latest,assessment:result}}})
   return result
  }}
 }
 return {handle,stopSharing,assessment}
}
module.exports={createClasses}
