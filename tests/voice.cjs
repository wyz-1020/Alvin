'use strict'
// Deterministic exercise of the production speech controller and lesson flow.
// No real browser, microphone, API, student record or system permissions involved.
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const timers=new Map(),listeners=new EventTarget(),spoken=[],mics=[],requests=[]
let seq=0
function el(){return {value:'',maxLength:1000,focus(){},classList:{toggle(){}}}}
const nodes=Object.fromEntries(['#voiceRow','#voiceStatus','#micIdle','.seminar','#words','#webMic','#winMic','#sendTalk','#recordTip','#listen','#record','#saveAudio'].map(x=>[x,el()]))
nodes['#listen'].pause=()=>{}
nodes['#record'].isConnected=true
const box=nodes['#words']
const listen=listeners.addEventListener.bind(listeners)
const unlisten=listeners.removeEventListener.bind(listeners)
class Mic{
 start(){mics.push(this);this.onstart()}
 stop(){this.onend?.()}
 abort(){this.aborted=true}
 words(...items){
  const results=items.map(transcript=>Object.assign([{transcript}],{isFinal:true}))
  this.onresult({results})
 }
}
class Utterance{constructor(text){this.text=text}}
let tracksClosed=0,transcriptions=0
const tracks=[]
function openMic(){
 const track={readyState:'live',enabled:true,stop(){this.readyState='ended';tracksClosed++}}
 tracks.push(track)
 return {getTracks:()=>[track],getAudioTracks:()=>[track]}
}
class Recorder{
 static isTypeSupported(){return true}
 constructor(){this.mimeType='audio/webm'}
 start(){this.state='recording'}
 stop(){this.state='inactive';this.ondataavailable({data:new Blob(['sample'])});queueMicrotask(()=>this.onstop())}
}
class Context{
 async resume(){}
 createAnalyser(){return {}}
 createMediaStreamSource(){return {connect(){}}}
 async close(){this.state='closed'}
}
class Decoder{
 async decodeAudioData(){return {getChannelData:()=>new Float32Array([0,.5,-.5,1])}}
}
const synth={cancel(){},getVoices:()=>[{name:'Huihui',lang:'zh-CN',localService:true}],speak(u){spoken.push(u)}}
const ctx=vm.createContext({
 window:{SpeechRecognition:Mic,speechSynthesis:synth,SpeechSynthesisUtterance:Utterance,addEventListener:listen,removeEventListener:unlisten,
  MediaRecorder:Recorder,AudioContext:Context,OfflineAudioContext:Decoder},
 MediaRecorder:Recorder,AudioContext:Context,OfflineAudioContext:Decoder,Blob,clearInterval,setInterval:()=>1,
 FileReader:class{readAsDataURL(){this.result='data:audio/webm;base64,YQ==';this.onload()}},
 navigator:{mediaDevices:{getUserMedia:async()=>openMic()}},
 document:{hidden:false,addEventListener:listen,removeEventListener:unlisten,querySelector:q=>q.includes('alvin-voice')?{content:'windows'}:null},
 $:q=>nodes[q],SpeechSynthesisUtterance:Utterance,matchMedia:()=>({matches:false}),
 setTimeout:(f,ms)=>{timers.set(++seq,{f,ms});return seq},clearTimeout:i=>timers.delete(i),
 dlg:{open:false,addEventListener(n,f){this[n+'Handler']=f},close(){this.open=false;this.closeHandler?.();this.closeHandler=null}},msg(){},log(){},save(){},esc:t=>t,
 page:'学生',screen:'work',AbortController,console,Response,
 fetch:async(url,options)=>{
  if(url==='/api/voice/listen'){
   assert.equal(options.headers['Content-Type'],'application/octet-stream')
   assert.deepEqual([...options.body],[0,16383,-16383,32767])
   transcriptions++
   return Response.json({text:'我把两个梯形拼在一起'})
  }
  assert.equal(url,'/api/chat')
  requests.push(JSON.parse(options.body))
  return Response.json({kind:'ask',text:'拼成的图里有几个舞台？'})
 }
})
const run=code=>vm.runInContext(code,ctx)
const code=['course.js','unit.js','dialogue.js','teaching.js','teaching-tools.js','ink.js','model-chat.js','voice-capture.js','voice.js'].map(name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')).join('\n')
run(code+'\n'+[
 'const s={day:8,logs:[],responses:[],dialogue:makeLesson(UNIT[7])}',
 'function teachScreen(){if($("#words"))$("#words").value=s.note||"";voicePaint()}',
 'function pop(t,b,keep){endVoice("",keep);dlg.open=true}',
 'voicePaint()'
].join('\n'))
function tick(ms){
 const timer=[...timers].find(([,t])=>t.ms===ms)
 assert.ok(timer,'expected a timer of '+ms+'ms')
 timers.delete(timer[0]);timer[1].f()
}
function begin(loop=false){
 run('requestVoice('+loop+')')
 assert.equal(ctx.dlg.open,false)
 return mics.at(-1)
}
function empty(){box.value='';run('s.note="";voiceEdited($("#words"))')}
async function test(){
 const settle=()=>new Promise(resolve=>setImmediate(resolve))
 assert.match(nodes['#voiceRow'].innerHTML,/语音输入/)
 assert.equal(run('talkVoice.engine'),'windows')
 assert.equal(tracks.length,0)
 run('requestVoice(false)')
 assert.equal(ctx.dlg.open,false)
 assert.equal(tracks.length,1,'request permission in the click handler')
 await settle()
 run('finishVoice()')
 await settle()
 assert.equal(tracks[0].enabled,false)
 assert.equal(tracksClosed,0)
 assert.equal(nodes['#micIdle'].hidden,false)
 assert.equal(box.value,'我把两个梯形拼在一起')
 empty()
 run('requestVoice(true)')
 await settle()
 assert.equal(ctx.dlg.open,false)
 assert.equal(tracks.length,1)
 assert.equal(tracks[0].enabled,true)
 run('finishVoice()')
 await settle()
 assert.equal(tracks[0].enabled,false)
 run('stopConversation()')
 assert.equal(tracksClosed,1)
 assert.equal(timers.size,0)
 empty()
 run('voiceSettings()')
 nodes['#webMic'].onclick()
 assert.equal(mics.length,0,'changing the engine must not open the mic')
 assert.equal(run('mathForSpeech("14×3÷2＝21㎡")'),'14乘以3除以2等于21平方米')
 assert.equal(run('extractConclusion(UNIT[7],"面积是四十二平方米。")'),42)
 assert.equal(run('extractConclusion(UNIT[7],"所以是二十一平方米")'),21)
 assert.equal(run('extractConclusion(UNIT[7],"不是二十一平方米")'),null)
 assert.equal(run('spokenAmount("一百二十点五平方米")'),'120.5平方米')
 box.value='我觉得'
 const mic=begin()
 mic.words('面积是');mic.words('面积是','四十二平方米')
 run('finishVoice()')
 assert.equal(box.value,'我觉得面积是四十二平方米')
 assert.equal(run('s.dialogue.turn'),0)
 box.value+='。';run('voiceEdited($("#words"));sendTalk()')
 assert.equal(run('s.dialogue.events[1].dictation'),'edited')
 assert.equal(run('s.dialogue.result'),42)
 assert.equal(spoken.length,1)
 assert.equal(spoken[0].lang,'zh-CN')
 const old=spoken[0].onend
 const m=begin(true)
 old()
 assert.equal(run('talkVoice.job.type'),'listen')
 m.words('说错了');tick(1900)
 assert.equal(box.value,'说错了')
 box.value='让我再看一眼';run('voiceEdited($("#words"))')
 assert.equal(timers.size,0)
 assert.equal(run('s.dialogue.turn'),1)
 empty()
 const mic2=begin(true)
 mic2.words('两个一样的梯形拼成平行四边形，面积的一半是二十一平方米。')
 tick(1900);tick(3000)
 assert.equal(run('s.dialogue.turn'),2)
 assert.equal(run('s.dialogue.events.at(-2).dictation'),'voice')
 assert.equal(spoken.length,2)
 assert.equal(run('s.dialogue.result'),21)
 const n=mics.length
 spoken.at(-1).onend();tick(500)
 assert.equal(mics.length,n+1)
 const last=mics.at(-1),late=last.onend
 ctx.document.hidden=true;listeners.dispatchEvent(new Event('visibilitychange'));late()
 assert.ok(last.aborted);assert.equal(timers.size,0)
 ctx.document.hidden=false
 begin().onerror({error:'not-allowed'})
 assert.match(nodes['#voiceStatus'].textContent,/麦克风/)
 assert.equal(box.readOnly,false)
 const cancelled=begin()
 run('endVoice()')
 assert.ok(cancelled.aborted)
 assert.equal(box.value,'')
 run('liveModel.enabled=true')
 begin().words('上底加一米，下底减一米，和不变。')
 run('finishVoice();sendTalk()')
 assert.equal(spoken.length,2,'never speak a provisional reply')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(spoken.at(-1).text,'拼成的图里有几个舞台？')
 assert.equal(requests.length,1)
 assert.equal(requests[0].history.at(-1).text,'上底加一米，下底减一米，和不变。')
 assert.ok(!JSON.stringify(requests).includes('audio'))
 run('endVoice()')
 assert.equal(timers.size,0)
 run('voiceSettings()')
 nodes['#winMic'].onclick()
 run('requestVoice(false)')
 await new Promise(resolve=>setImmediate(resolve))
 run('finishVoice()')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(box.value,'我把两个梯形拼在一起')
 assert.equal(tracks[1].enabled,false)
 assert.equal(transcriptions,3)
 assert.equal(requests.length,1,'reviewable dictation must not submit to the model')
 empty()
 run('voiceNote()')
 await settle()
 assert.equal(nodes['#record'].innerText,'停止录音','attachment should record immediately')
 assert.equal(tracks.length,2)
 assert.equal(tracks[1].enabled,true)
 await nodes['#record'].onclick()
 await settle()
 assert.equal(tracks[1].enabled,false)
 assert.equal(nodes['#saveAudio'].disabled,false)
 ctx.dlg.close()
 tick(60000)
 assert.equal(tracks[1].readyState,'ended')
 assert.equal(nodes['#micIdle'].hidden,true)
 run('requestVoice(false)')
 await settle()
 run('endVoice()')
 await settle()
 assert.equal(transcriptions,3,'cancelled recordings must not be posted')
 assert.equal(tracksClosed,3)
 assert.equal(timers.size,0)
 run('requestVoice(true)')
 await settle()
 run('finishVoice()')
 await settle()
 tick(3000)
 await settle()
 assert.equal(tracks[3].enabled,false,'mute the microphone while Alvin speaks')
 spoken.at(-1).onend()
 tick(500)
 await settle()
 assert.equal(tracks.length,4,'automatically listen again without another permission request')
 assert.equal(tracks[3].enabled,true)
 ctx.document.hidden=true
 listeners.dispatchEvent(new Event('visibilitychange'))
 await settle()
 assert.equal(tracksClosed,4)
 assert.equal(timers.size,0)
 console.log('One-click dictation, mic reuse, attachment, idle timeout, interruption, visibility, math and model playback passed.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
