'use strict'
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {randomUUID}=require('node:crypto')
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const {createServer}=require('../alvin-server.cjs')
const shots=process.env.ALVIN_SCREENSHOTS
const secret='sk-'+randomUUID()
async function run(){
 let calls=[],failure=false,hold=false
 const request=async(url,opts)=>{
  const values=JSON.parse(opts.body)
  const input=JSON.parse(values.messages[1].content)
  calls.push(input)
  assert.ok(!opts.body.includes('data:image'))
  assert.equal(opts.headers.Authorization,'Bearer '+secret)
  if(hold)await new Promise(resolve=>opts.signal.addEventListener('abort',resolve,{once:true}))
  if(failure)return new Response('private error: '+secret,{status:429})
  const out=!input.目标?{kind:'test',text:'5'}:input.帮助层级?{kind:'help',text:'你可以先观察拼好的长边。'}:
    input.允许试讲?{kind:'recap',text:'两个相同的梯形拼成大图，要取一半，结果是 21 平方米。小老师，我说清楚了吗？'}:
    {kind:'ask',text:input.本轮目标==='换条件'?'两条底加起来不变时，面积会怎样？':'你算的这块大图包含几个舞台呢？'}
  return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:JSON.stringify(out)}}]}))
 }
 const app=createServer({request,envKey:''})
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const p=await browser.newPage({viewport:{width:1350,height:890}})
 p.setDefaultTimeout(6000)
 app.listen(0,'127.0.0.1')
 await once(app,'listening')
 const base='http://127.0.0.1:'+app.address().port
 const err=[]
 p.on('pageerror',e=>err.push(e.message))
 p.on('dialog',d=>d.accept())
 p.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(base+'/'))err.push('Unexpected external request')})
 const click=s=>p.locator(s).first().click()
 const snap=async n=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,n+'.png'),fullPage:true})}}
 const send=async t=>{
  await p.fill('#words',t);await click('#sendTalk')
  await p.waitForFunction(()=>!liveModel.pending)
 }
 try{
  await p.goto(base+'/')
  await click('.model-pill');await click('a[href="/connect"]')
  await p.waitForSelector('#key')
  await snap('connection')
  await p.fill('#key',secret)
  await click('button[type=submit]')
  await p.waitForSelector('.model-pill.online')
  await click('.teacher-link')
  await p.selectOption('#day','8');await click('#publish-day');await p.locator('nav button').first().click()
  await p.locator('.walker').evaluate(x=>x.click())
  await send('42平方米')
  assert.match(await p.innerText('#conversation'),/包含几个舞台/)
  await click('#askExpert')
  await p.fill('#helpQuery','先观察哪一条线？')
  await click('[data-clue="0"]')
  await p.waitForSelector('#helpHistory div')
  assert.match(await p.innerText('#helpHistory'),/拼好的长边/)
  assert.equal(calls.at(-1).孩子的问题,'先观察哪一条线？')
  await click('#goBack')
  await send('拼起来是两个一样的梯形，所以一半是21平方米')
  assert.match(await p.innerText('#conversation'),/两条底加起来/)
  await send('上底和下底的和保持不变，面积也不变')
  await p.waitForSelector('#revise')
  assert.ok(calls.at(-1).允许试讲)
  await snap('mock-recap')
  await click('#revise');await send('还要记得说明高没有变化')
  assert.equal(calls.at(-1).本轮目标,'根据纠正重新试讲')
  await click('#revise')
  failure=true
  await send('面积单位是平方米')
  assert.match(await p.innerText('#conversation'),/本机回复/)
  assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes(secret))
  failure=false;hold=true
  await click('#revise');await p.fill('#words','把宽改成高')
  await click('#sendTalk')
  await p.waitForSelector('.ai-wait')
  await click('.ai-wait button')
  assert.equal(await p.locator('.ai-wait').count(),0)
  await click('.model-pill');await click('#stopAI')
  await p.waitForSelector('.model-pill:not(.online)')
  assert.equal((await (await p.request.get(base+'/api/status')).json()).connected,false)
  assert.deepEqual(err,[])
  console.log('Simulated provider: setup, two roles, follow-ups, corrected recap, rate limit, cancellation, privacy, disconnect passed')
 }catch(e){console.log((await p.locator('body').innerText()).slice(-350),err);throw e}
 finally{app.close();await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
