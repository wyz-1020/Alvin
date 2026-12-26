'use strict'
// All input goes through stdin, never a command line. PCM is mono 16 kHz s16le.
const {spawn}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs')
const enabled=process.platform==='win32'
const script=String.raw
const common=script`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd())
$culture = [Globalization.CultureInfo]::GetCultureInfo('zh-CN')
$format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000,16,1)
`
const commands={
 listen:common+script`
$engine=[System.Speech.Recognition.SpeechRecognitionEngine]::new($culture)
$inputStream=[IO.MemoryStream]::new($bytes)
try {
  $engine.LoadGrammar([System.Speech.Recognition.DictationGrammar]::new())
  $engine.SetInputToWaveStream($inputStream)
  $words=@()
  try {
    while ($answer=$engine.Recognize()) { $words+=$answer.Text }
  } catch [System.InvalidOperationException] {
    if (!$words.Count) { throw }
  }
  [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($words -join '，'))))
} finally { $engine.Dispose(); $inputStream.Dispose() }
`,
 speak:common+script`
$voice=[System.Speech.Synthesis.SpeechSynthesizer]::new()
$outputStream=[IO.MemoryStream]::new()
try {
  $voice.SelectVoiceByHints(0,0,0,$culture)
  if ($voice.Voice.Culture.Name -ne 'zh-CN') { throw 'Missing voice' }
  $voice.SetOutputToAudioStream($outputStream,$format)
  $voice.Speak([Text.Encoding]::UTF8.GetString($bytes))
  $voice.SetOutputToNull()
  [Console]::Write([Convert]::ToBase64String($outputStream.ToArray()))
} finally { $voice.Dispose(); $outputStream.Dispose() }
`
}
function runWindowsVoice(mode,bytes,signal){
 if(!enabled||!Object.hasOwn(commands,mode))throw Error('Unavailable')
 return new Promise((resolve,reject)=>{
  const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const child=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(commands[mode],'utf16le').toString('base64')],
   {windowsHide:true,stdio:['pipe','pipe','ignore'],timeout:18000,signal,
    env:{SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,USERPROFILE:process.env.USERPROFILE}})
  let out=''
  child.stdout.setEncoding('ascii')
  child.stdout.on('data',part=>{out+=part;if(out.length>7000000)child.kill()})
  child.once('error',reject)
  child.stdin.on('error',()=>child.kill())
  child.once('close',code=>{
   if(code!==0)return reject(Error('Speech engine unavailable'))
   resolve(Buffer.from(out,'base64'))
  })
  child.stdin.end((mode==='listen'?wav(bytes):bytes).toString('base64'))
 })
}
function wav(pcm){
 const head=Buffer.alloc(44)
 head.write('RIFF');head.writeUInt32LE(pcm.length+36,4);head.write('WAVEfmt ',8)
 head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(1,22)
 head.writeUInt32LE(16000,24);head.writeUInt32LE(32000,28);head.writeUInt16LE(2,32)
 head.writeUInt16LE(16,34);head.write('data',36);head.writeUInt32LE(pcm.length,40)
 return Buffer.concat([head,pcm])
}
// Optional offline Paraformer pack. Load once, on the first dictation only.
function makeVoiceEngine(folder){
 const model=path.join(folder,'model.int8.onnx'),tokens=path.join(folder,'tokens.txt')
 if(![model,tokens,path.join(folder,'node_modules','sherpa-onnx-node','package.json')].every(p=>fs.existsSync(p)))return runWindowsVoice
 let recognizer
 return async function offlineVoice(mode,bytes,signal){
  if(mode!=='listen')return runWindowsVoice(mode,bytes,signal)
  signal?.throwIfAborted()
  const {OfflineRecognizer}=require(path.join(folder,'node_modules','sherpa-onnx-node'))
  recognizer??=await OfflineRecognizer.createAsync({
   featConfig:{sampleRate:16000,featureDim:80},
   modelConfig:{paraformer:{model},tokens,numThreads:2,provider:'cpu',debug:0}
  })
  signal?.throwIfAborted()
  const stream=recognizer.createStream()
  const samples=new Float32Array(bytes.length/2)
  for(let i=0;i<samples.length;i++)samples[i]=bytes.readInt16LE(i*2)/32768
  stream.acceptWaveform({sampleRate:16000,samples})
  const out=await recognizer.decodeAsync(stream)
  return Buffer.from(out.text.trim())
 }
}
const defaultVoice=makeVoiceEngine(path.join(__dirname,'asr'))
function voiceEndpoint(run=defaultVoice){
 let busy=false,requests=[]
 return async function handle(req,res,mode,signal,send){
  const listen=mode==='listen'
  const type=req.headers['content-type']?.split(';')[0]
  if(req.headers['x-alvin']!=='1'||type!==(listen?'application/octet-stream':'text/plain'))return send(403,{error:'请求无效'})
  const now=Date.now()
  requests=requests.filter(t=>now-t<60000)
  if(busy||requests.length>=24)return send(429,{error:'请稍后再试'})
  busy=true
  try{
   let size=0,parts=[]
   for await(const part of req){
    size+=part.length
    if(size>(listen?32*32000:1800))return send(413,{error:'内容过长'})
    parts.push(part)
   }
   const body=Buffer.concat(parts)
   if(!size||(listen?size%2:body.toString().length>500))return send(400,{error:'内容无效'})
   requests.push(now)
   const output=await run(mode,body,signal)
   if(listen)return send(200,{text:output.toString('utf8').slice(0,1000)})
   if(!output.length)throw Error()
   res.writeHead(200,{'Content-Type':'audio/wav'})
   res.end(wav(output))
  }catch{if(!res.destroyed)send(503,{error:'本机普通话引擎暂时不可用'})}
  finally{busy=false}
 }
}
module.exports={enabled,runWindowsVoice,defaultVoice,makeVoiceEngine,voiceEndpoint,wav}
