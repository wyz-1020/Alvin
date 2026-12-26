'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')

// Use a fresh JS context per page and an instrumented, fictional student record.
const files=['course.js','unit.js','app.js']
const source=files.map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n')
const script=new vm.Script(source+`
function draw(){} // Rendering is covered by the browser tests.
const initial={day:s.day,screen,note:s.note}
rememberInvite()
s.note='test'
save()
if(rehearsal)resetDemo()
initial`)
const key='alvin-town-v1'
const store=new Map([[key,JSON.stringify({day:2,note:'original'})],[key+'-invitation-1','accepted']])
function open(hash){
 const calls=[]
 const state=script.runInNewContext({
  location:{hash,reload:()=>calls.push('reload')},liveModel:{enabled:false},
  document:{querySelector:q=>q.startsWith('meta')?null:{insertAdjacentHTML(){}}},
  localStorage:{
   getItem(k){calls.push('get');return store.get(k)},
   setItem(k,v){calls.push('set');store.set(k,v)},
   removeItem(k){calls.push('delete');store.delete(k)}
  }
 })
 return {...state,calls}
}
for(let id=1;id<=20;id++){
 const hash='#practice-'+String(id).padStart(2,'0')
 assert.deepEqual(open(hash),{day:id,screen:'work',note:undefined,calls:['reload']})
}
assert.deepEqual(open(''),{day:2,screen:'home',note:'original',calls:['get','get','set','set']})
assert.equal(JSON.parse(store.get(key)).note,'test')
console.log('All 20 rehearsals isolated. Regular progress can still be loaded and saved.')
