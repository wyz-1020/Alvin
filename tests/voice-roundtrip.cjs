'use strict'
// Optional Windows integration test. No microphone, student data or network.
const assert=require('node:assert/strict')
const path=require('node:path')
const {makeVoiceEngine,runWindowsVoice}=require('../windows-voice.cjs')
const engine=makeVoiceEngine(path.resolve(process.argv[2]||'asr'))
async function test(){
 assert.notEqual(engine,runWindowsVoice,'Install the optional Paraformer pack first')
 for(const [text,checks] of [
  ['两个一样的梯形拼成一个平行四边形，面积是二十一平方米。',[/梯形/,/平行四边形/,/(二十一|21)平方米/]],
  ['上底四米，下底十米，高三米。', [/(四|4)米/ ,/(十|10)米/,/(三|3)米/]]
 ]){
  const pcm=await engine('speak',Buffer.from(text))
  assert.ok(pcm.length>32000)
  const start=Date.now()
  const out=(await engine('listen',pcm)).toString().replace(/\s/g,'')
  console.log('语音时长',pcm.length/32000,'秒，识别用时',Date.now()-start,'毫秒。',out)
  for(const pattern of checks)assert.match(out,pattern)
 }
}
test().catch(e=>{console.error(e);process.exitCode=1})
