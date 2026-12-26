'use strict'
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const source=['course.js','unit.js','dialogue.js','teaching.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n')
const s={day:8,practice:[],history:[]},nodes={}
const ctx=vm.createContext({s,$:id=>nodes[id]??={isConnected:true,focus(){}},pop(){},unitDiagram(){},esc:x=>x,hasCredential:()=>false,log(){},AbortController,
 dlg:{open:true,addEventListener(){}},liveModel:{enabled:false},modelCall:async()=>({kind:'ask',text:'为什么取一半？'})})
const run=code=>vm.runInContext(code,ctx)
run(source)
async function test(){
 assert.equal(run('recallLesson()'),null)
 const prereq=run('unitCard().pre[0]')
 s.history=[{day:prereq,complete:false,dialogue:{turn:2}}]
 assert.equal(run('recallLesson()'),null)
 s.history[0].complete=true
 assert.equal(run('recallLesson().past.day'),prereq)
 for(let i=0;i<3;i++){
  ctx.liveModel.enabled=!!i
  run('unitChallenge('+i+')')
  nodes['#explain'].value='我把两个图拼在一起'
  await nodes['#teachMore'].onclick()
  assert.equal(s.practice.length,i)
  assert.equal(s.challenges[i].ai,!!i)
  assert.ok(s.challenges[i].ask)
  run('unitChallenge('+i+')')
  nodes['#explain'].value='大图有两个一样的梯形'
  await nodes['#teachMore'].onclick()
  assert.ok(s.practice.includes(i))
  assert.ok(run('challengeReport(s)').includes('大图'))
 }
 console.log('Three challenge modes, pause and resume, local recall and teacher evidence passed.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
