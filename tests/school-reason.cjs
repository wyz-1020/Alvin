'use strict'
const assert=require('node:assert/strict')
const {tasks,advance}=require('../school-reports.cjs')
const {probe}=require('../school-check.cjs')
const tutor=require('../school-tutor.cjs')
const reason=require('../school-reason.cjs')
const lawn=tasks.find(t=>t.key==='garden.lawn')
const lesson=tutor.lesson(lawn)
assert.equal(lesson.probe,'底乘高这个公式是怎么来的呀？')
for(const t of tasks){
 assert.ok(reason.labels(t).length>=2)
 assert.doesNotMatch(tutor.lesson(t).probe,/推导|证明/)
 assert.equal(probe(t,2,'因为公式就是底乘高').pass,false,t.key)
}
for(const t of tasks){
 const spec=tutor.lesson(t)
 for(const round of [2,3]){
  const text=reason.demonstration(t,round,spec.quiz)
  assert.ok(text&&text.length<200,t.key)
  assert.doesNotMatch(text,/[?？]/)
 }
}
for(const w of ['高和底垂直','因为面积公式就是底乘高','面积变大了','我不知道','宽是斜边']){
 assert.equal(probe(lawn,2,w).pass,false,w)
}
for(const w of ['沿着高剪下三角形平移过去拼成长方形','剪拼成长方形，面积没有变','沿高剪拼成长方形，宽就刚好是它的高']){
 assert.equal(probe(lawn,2,w).pass,true,w)
}
assert.equal(probe(lawn,2,'我把两块换一下就能算了',[],{ai:{gist:true,wrong:false,quotes:[]}}).pass,true)
assert.equal(probe(lawn,2,'沿高剪拼成长方形',[],{ai:{gist:false,wrong:true,quotes:[]}}).pass,false)
const full='沿高剪下一个三角形，移到另一边拼成长方形，面积不变，底变成长，高变成宽，长乘宽就是底乘高'
assert.equal(probe(lawn,2,full).pass,true)
assert.equal(probe(lawn,2,full.replace('高变成宽','宽是斜边')).pass,false)
assert.equal(probe(lawn,2,full,[],{helps:[{note:full}]}).pass,false)
assert.equal(probe(lawn,2,'长是原来的底，宽是原来的高，长乘宽就是底乘高',[],{first:{answer:'我剪拼成长方形，面积不变，6×4＝24平方米'}}).pass,true)
assert.equal(probe(lawn,2,'沿对角线切成两个同底等高的三角形，每块是底乘高的一半，加起来是底乘高。').pass,true)
const correction={quiz:lesson.correction}
for(const s of ['24平方米','8×3=24平方米','8×5=40平方米','5米是高，8×3=24平方米'])assert.equal(probe(lawn,3,s,[],correction).pass,false,s)
assert.equal(probe(lawn,3,'5米是斜边，3米才是高，8×3=24平方米',[],correction).pass,true)
// Previous questions, hints and answers must survive an upgrade in mid-lesson.
const state={v:2,spots:Object.fromEntries(tasks.filter(x=>x.place==='garden').map(t=>[t.task,{log:[],stage:'new'}]))}
const log=state.spots.lawn.log
log.push({at:1,round:1,question:lesson.first,type:'talk',source:'bank',why:'6×4=24平方米'})
log.push({at:2,round:2,question:'为什么不拿斜边来乘？',type:'retry',source:'local',why:'不知道',text:'哪一条是高？'})
log.push({at:3,round:2,question:log[1].question,type:'expert',source:'local',why:'提示',text:'先找直角'})
const old=advance(null,state)
log.push({at:4,round:2,question:lesson.probe,type:'talk',source:'bank',why:full,explain:probe(lawn,2,full).explain})
const upgraded=advance(old,state)
assert.deepEqual(upgraded.records.slice(0,3),old.records)
console.log('Formula origin, accumulated evidence, corrections, guided transfer and old lesson continuity passed')
