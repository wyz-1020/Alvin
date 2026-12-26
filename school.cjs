'use strict'
const fs=require('node:fs'),path=require('node:path')
const {randomUUID,randomBytes,randomInt,scryptSync,timingSafeEqual}=require('node:crypto')
const {tasks,advance,requestFor,item,revisit,resumeOnce}=require('./school-reports.cjs')
const {probe,scaffold}=require('./school-check.cjs')
const {townPoints}=require('./town-points.js')
const {profile,practice,observations}=require('./school-skills.cjs')
const tutor=require('./school-tutor.cjs')
const reasoning=require('./school-reason.cjs')
const textbook=require('./school-books.cjs')
const lessons=Object.fromEntries(tasks.map(t=>[t.key,tutor.lesson(t)]))
const base=path.join(__dirname,'class-data','campus')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
function persist(file,data){
 const tmp=file+'.tmp'
 fs.writeFileSync(tmp,JSON.stringify(data),{mode:0o600})
 fs.renameSync(tmp,file)
}
const deny=(message='请重新登录。',status=401)=>{throw Object.assign(new Error(message),{status})}
function init(dir=base,output=path.join(dir,'首次登录.txt')){
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const file=path.join(dir,'accounts.json')
 if(fs.existsSync(file))return read(file)
 const roster=[['teacher','班主任'],...Array.from('甲乙丙丁戊',(x,i)=>['s0'+(i+1),'学生'+x])]
 const cards=[]
 const accounts=roster.map(([id,name])=>{
  const teacher=id==='teacher',salt=randomBytes(16).toString('hex')
  const password=teacher?randomBytes(9).toString('base64url'):String(randomInt(100000,1000000))
  cards.push(name+'    '+id+'    '+password)
  return {id,name,salt,teacher,hash:scryptSync(password,salt,32).toString('hex')}
 })
 fs.writeFileSync(output,['Elvin 小镇 · 本机演示账号（请单独保管）','教师 http://127.0.0.1:17643/','学生 http://127.0.0.1:17643/town','请按人分发，不要公开此文件。','','身份    账号    密码',...cards].join('\r\n'),{mode:0o600,flag:'wx'})
 persist(file,accounts)
 return accounts
}
function createSchool({directory,assess,connected,disconnect}){
 const dir=path.join(directory,'campus'),accounts=init(dir),students=accounts.filter(a=>!a.teacher).map(({id,name})=>({id,name}))
 const file=path.join(dir,'learning.json')
 let db=fs.existsSync(file)?read(file):{version:1,runs:[],extra:[],plans:[],checkedLessons:true}
 const change=next=>{const data={...db,...next,version:db.version+1};persist(file,data);db=data}
 if(db.runs.length&&!db.checkedLessons){
  const upgraded=db.runs.map(r=>revisit(r,probe))
  if(upgraded.some((r,i)=>r!==db.runs[i]))fs.copyFileSync(file,path.join(dir,'before-checks-'+Date.now()+'.json'),fs.constants.COPYFILE_EXCL)
  change({runs:upgraded,checkedLessons:true})
 }
 const upgraded=db.runs.map(r=>resumeOnce(r,probe))
 if(upgraded.some((r,i)=>r!==db.runs[i])){
  fs.copyFileSync(file,path.join(dir,'before-single-question-'+Date.now()+'.json'),fs.constants.COPYFILE_EXCL)
  change({runs:upgraded})
 }
 const current=(student,demo)=>db.runs.find(r=>r.student===student&&r.demo===demo&&!r.archived)
 const runs=entry=>db.runs.some(r=>r.id===entry.id)?db.runs.map(r=>r.id===entry.id?entry:r):[entry,...db.runs]
 const sessions=new Map(),failures=new Map()
 const cookie=teacher=>teacher?'elvinDesk':'elvinPupil'
 function identity(req,teacher){
  const code=req.headers.cookie?.split(/;\s*/).find(s=>s.startsWith(cookie(teacher)+'='))?.split('=')[1]
  const user=sessions.get(code)
  if(!user||user.expires<Date.now()||user.teacher!==teacher){sessions.delete(code);return null}
  return user
 }
 const account=(req,teacher)=>identity(req,teacher)||deny()
 function logOut(res,user){
  sessions.delete(user.code)
  res.setHeader('Set-Cookie',cookie(user.teacher)+'=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
 }
 const pending=new Map()
 let busy=false,stopped=false
 function queue(run){
  if(!connected()||run.archived||stopped)return
  for(const report of Object.values(run.reports)){
   if(report.source!=='local')continue
   pending.set(report.id,{id:run.id,key:report.key})
  }
  drain()
 }
 async function drain(){
  if(busy)return
  busy=true
  try{
   while(!stopped&&pending.size&&connected()){
    const [key,job]=pending.entries().next().value
    pending.delete(key)
    const find=()=>db.runs.find(x=>x.id===job.id&&!x.archived)
    const run=find(),before=run?.reports[job.key]
    if(!before||before.source!=='local')continue
    let reply
    try{reply=await assess({...requestFor(run,job.key),target:observations[job.key]})}catch{}
    const now=find()
    if(stopped||!connected()||!now||now.reports[job.key]?.revision!==before.revision)continue
    const after=reply?.kind==='lesson'?{...before,...reply,source:'ai',updated:Date.now(),
     next:reply.ratings.find(x=>x.level<3)?.ask||reply.ratings[2].ask}:reply?.kind==='five'?{...before,source:'ai',ratings:reply.ratings,
     next:reply.ratings.find(x=>x.level===2)?.ask||reply.ratings.find(x=>x.level===1)?.ask||before.next,
     updated:Date.now()}:{...before,source:'error'}
    change({runs:runs({...now,reports:{...now.reports,[job.key]:after}})})
   }
  }catch{console.warn('小镇评阅暂缓，保留本机分析。')}finally{busy=false}
 }
 const resume=()=>db.runs.forEach(queue)
 function loginPage(role,demo=false){
  return fs.readFileSync(path.join(__dirname,'school-login.html'),'utf8')
   .replace('__AVATAR__','data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'assets','garden','alvin','happy.webp')).toString('base64'))
   .replaceAll('__ROLE__',role).replaceAll('__DEMO__',demo?'1':'0')
 }
 function player(req){
  const u=account(req,false)
  return {id:u.id,name:u.name}
 }
 function desk(since){
  if(db.version===since)return {version:db.version,connected:connected()}
  const list=db.runs.map(({state,...r})=>({...r,skills:profile(r)}))
  return {version:db.version,connected:connected(),students,tasks:tasks.map(t=>({...t,target:observations[t.key],transfer:lessons[t.key].quiz})),points:townPoints,practice,runs:list,extra:db.extra,plans:db.plans}
 }
 const inbox=id=>db.extra.filter(t=>!t.to||t.to===id).map(({id:key,title,question,created,answers})=>({key,title,question,created,answer:answers[id]}))
 const text=(v,n)=>{
  if(typeof v!=='string'||!v.trim()||v.length>n||/sk-[a-z0-9_-]{12,}/i.test(v))deny('请检查填写内容和字数。',400)
  return v.trim()
 }
 let generating=false
 async function teacherOp(p){
  if(p.op==='bookGenerate'){
   if(!connected())deny('请先连接 DeepSeek，再生成题目。',400)
   if(generating)deny('正在生成题目，请稍等。',429)
   generating=true
   try{return await textbook.generate(p,assess)}finally{generating=false}
  }
  if(p.op==='read')return desk(p.since)
  if(p.op==='disconnect'){disconnect();pending.clear();return {ok:true}}
  if(p.op==='assign'){
   if(p.to&&!students.some(x=>x.id===p.to))deny('请选择学生。',400)
   const card={id:randomUUID(),title:text(p.title,60),question:text(p.question,800),created:Date.now(),to:p.to||'',answers:{}}
   change({extra:[card,...db.extra]})
  }else if(p.op==='plan'){
   const plan={id:randomUUID(),point:text(p.point,32),body:text(p.body,1600),created:Date.now()}
   change({plans:[plan,...db.plans]})
  }else if(p.op==='retry'){
   if(!connected())deny('请先连接 DeepSeek。',400)
   const r=db.runs.find(x=>x.id===p.run),report=r?.reports[p.key]
   if(!r||r.archived||!Object.hasOwn(r.reports,p.key)||!report||report.source!=='error')deny('当前没有待重试的报告。',400)
   const next={...r,reports:{...r.reports,[p.key]:{...report,source:'local'}}}
   change({runs:runs(next)});queue(next)
  }else deny('不支持的操作。',400)
  return desk()
 }
 const usage=new Map()
 function hasCapacity(id){
  const now=Date.now(),recent=(usage.get(id)||[]).filter(at=>now-at<60000)
  if(recent.length>=20)return false
  usage.set(id,[...recent,now])
  return true
 }
 async function respond(user,p,run){
  const t=tasks.find(x=>x.key===p.key)
  if(!run||!t)deny('请重新打开这道题。',400)
  const {turns,helps,retries}=tutor.dialogue(run.records,t)
  const round=turns.length+1,prior=retries.filter(x=>x.round===round)
  const spot=item(run.state,t)
  if(!spot||round!==p.round||round>3||['done','test','merge','play'].includes(spot.stage))deny('请查看当前讲解进度。',400)
  const spec=lessons[t.key],asked=round===1?{text:spec.first,source:'bank'}:round===2?{text:spec.probe,round,source:'bank'}:spot.talkPrompt
  const context={first:turns[0],helps:helps.filter(x=>x.round===round),quiz:tutor.quizFor(t,turns)}
  if(!asked||typeof asked.text!=='string'||asked.text!==p.question||round>1&&asked.round!==round||round===3&&!asked.text.includes(context.quiz.ask))deny('问题已变化，请重新打开这道题。',400)
  const answer=text(p.why,400),base=probe(t,round,answer,prior,context)
  let decision=base,judge='local'
  if(!base.hard&&connected()&&hasCapacity(user.id)){
   try{
    const actual=prior.at(-1)
    const result=await assess({role:'schoolTutor',mode:'check',turns,t,round,
     question:actual&&(round!==2||actual.explain)?actual.note:asked.text,
     target:observations[t.key],answer,retries:prior,helps:context.helps})
    if(round===2&&typeof result?.gist==='boolean'){
     judge='ai'
     decision=reasoning.explain(t,answer,prior,{...context,ai:result})
    }else if(round!==2&&typeof result?.pass==='boolean'){
     judge='ai'
     decision=result.pass?{pass:true,reason:'ok',text:''}:{pass:false,reason:base.reason==='ok'?'clarify':base.reason,
      text:result.text||base.text||scaffold(t,round,prior.length,'clarify')}
    }
   }catch{}
  }
  const latest=current(user.id,run.demo)
  if(!latest||latest.id!==run.id||latest.revision!==run.revision)deny('进度已变化，请刷新后继续。',409)
  const state=structuredClone(latest.state),q=item(state,t)
  const support=round>1&&!decision.pass
  const entry={type:decision.pass||support?'talk':'retry',round,at:Math.max(Date.now(),(latest.records.at(-1)?.at||0)+1),
   source:asked.source,question:asked.text,why:answer,text:support?reasoning.demonstration(t,round,context.quiz):decision.text,reason:decision.reason,judge}
  if(support){entry.support=true;q.expertPage=round}
  else delete q.expertPage
  if(decision.explain){
   entry.explain=decision.explain
   if(spec.correction&&(context.helps.length||support))entry.explain.correction=true
  }
  if(['voice','edited'].includes(p.dictation))entry.dictation=p.dictation
  q.log.push(entry)
  if(entry.type==='talk'){
   delete q.talkPrompt
   if(round===3&&!support)q.stage='done'
  }
  const next={...advance(latest,state),student:user.id,demo:run.demo}
  change({runs:runs(next)});queue(next)
  return {entry,revision:next.revision,complete:round===3}
 }
 async function coach(user,p,run){
  const t=tasks.find(x=>x.key===p.key)
  if(!t||!['ask','help'].includes(p.mode))deny('请重新打开任务。',400)
  const {turns,helps,retries}=tutor.dialogue(run?.records||[],t)
  const round=turns.length+1,current=helps.filter(h=>h.round===round)
  if(round!==p.round||round>3||p.mode==='ask'&&round<2||current.length>=3)deny('讲解进度已更新，请重新打开任务。',400)
  const help=p.mode==='help',asked=help&&p.asked?text(p.asked,120):''
  const prior=retries.filter(r=>r.round===round)
  const fallback=tutor.prompt(t,turns,p.mode,asked,current,prior)
  if(!help&&round===2)return {source:'bank',text:fallback}
  if(!help&&turns[1]?.support)return {source:'bank',text:fallback}
  if(connected()&&hasCapacity(user.id)){
    const question=help?text(p.question,380):''
    try{
     const last=prior.at(-1)
     const answer=await assess({role:'schoolTutor',mode:p.mode,turns,helps:current,asked,
      question:last&&(round!==2||last.explain)?last.note:question,direction:fallback,t,target:observations[t.key]})
     if(answer?.text)return {source:'ai',text:answer.text}
    }catch{}
  }
  return {source:'local',text:fallback}
 }
 function studentOp(user,p){
  if(p.student!==user.id)deny('登录账号已切换，请刷新。',409)
  const id=user.id,demo=p.demo===true,run=current(id,demo)
  if(p.op==='load')return {student:id,state:run?.state,revision:run?.revision||0,run:run?.id||'',extra:inbox(id),lessons,connected:connected(),checkedLessons:true}
  if(p.op==='inbox')return {extra:inbox(id),connected:connected()}
  if(p.op==='answer'){
   const card=db.extra.find(t=>t.id===p.key&&(!t.to||t.to===id))
   if(!card)deny('未找到这份额外任务。',404)
   const answer={at:Date.now(),result:text(p.result,220),why:text(p.why,800)}
   for(const k of ['resultVoice','whyVoice'])if(['voice','edited'].includes(p[k]))answer[k]=p[k]
   const old=card.answers[id]||[]
   if(!old.length||old.at(-1).result!==answer.result||old.at(-1).why!==answer.why){
    change({extra:db.extra.map(t=>t.id!==p.key?t:{...t,answers:{...t.answers,[id]:[...old,answer]}})})
   }
   return {extra:inbox(id)}
  }
  if(p.run!==(run?.id||'')||p.revision!==(run?.revision||0))deny('这份进度已在别处更新，请刷新。',409)
  if(p.op==='coach')return coach(user,p,run)
  if(p.op==='respond')return respond(user,p,run)
  if(p.op==='restart'){
   if(run)change({runs:runs({...run,archived:true})})
   return {ok:true}
  }
  if(p.op!=='sync')deny('不支持的操作。',400)
  let next
  try{next={...advance(run,p.state),student:id,demo}}catch(e){if(e.status)throw e;deny('这次记录暂时无法保存。',400)}
  // A browser snapshot can carry tool operations, but only respond() admits a turn.
  if(next.records.slice(run?.records.length||0).some(x=>['talk','retry'].includes(x.type)))deny('讲解需要先核对，请刷新页面。',409)
  change({runs:runs(next)});queue(next)
  return {run:next.id,revision:next.revision}
 }
 let extracting=false
 async function handle(req,res,host,send){
  try{
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-alvin']!=='1')deny('请从本机页面使用。',403)
   const type=req.headers['content-type']?.split(';')[0]
   if(req.url==='/api/desk'&&type==='application/octet-stream'){
    account(req,true)
    if(extracting)deny('有一本教材正在读取，请稍后再试。',429)
    extracting=true
    try{return send(200,await textbook.extract(req))}finally{extracting=false}
   }
   if(type!=='application/json')deny('请从本机页面使用。',403)
   const chunks=[];let size=0
   for await(const b of req){size+=b.length;if(size>2200000)deny('这份记录过大，请联系老师。',413);chunks.push(b)}
   let p
   try{p=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!p?.op)throw Error()}catch{deny('请求不完整。',400)}
   const teacher=req.url==='/api/desk'
   if(p.op==='login'){
    const now=Date.now(),who=accounts.find(a=>a.id===p.id&&a.teacher===teacher)
    const name=who?.id||'other',attempts=(failures.get(name)||[]).filter(t=>now-t<60000)
    if(attempts.length>=8)deny('尝试过于频繁，一分钟后再试。',429)
    if(!who||typeof p.password!=='string'||p.password.length>120||!timingSafeEqual(scryptSync(p.password,who.salt,32),Buffer.from(who.hash,'hex'))){
     failures.set(name,[...attempts,now]);deny('账号或密码不正确，请检查登录身份。')
    }
    failures.delete(name)
    for(const [k,s] of sessions)if(s.expires<=now)sessions.delete(k)
    const old=identity(req,teacher)
    if(old)sessions.delete(old.code)
    const code=randomUUID()
    sessions.set(code,{code,id:who.id,name:who.name,teacher,expires:now+12*3600000})
    res.setHeader('Set-Cookie',cookie(teacher)+'='+code+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200')
    return send(200,{ok:true})
   }
   const user=account(req,teacher)
   if(p.op==='logout'){logOut(res,user);return send(200,{ok:true})}
   send(200,teacher?await teacherOp(p):await studentOp(user,p))
  }catch(e){send(e.status||500,{error:e.status?e.message:'暂时无法保存，请重试。'})}
 }
 return {identity,player,loginPage,handle,resume,stop(){stopped=true;pending.clear()}}
}
if(require.main===module)init(base,process.argv[2])
module.exports={createSchool,init}
