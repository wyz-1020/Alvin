// The Windows path receives at most 30 seconds of microphone audio in memory.
// Only the transcript, after the child's send action, goes into the lesson.
async function captureSpeech(j,status,result,fail,active,{takeMic,parkMic,finishVoice,loop=false,retry}){
 let stream,ctx,rec,interval,stopTimer
 const parts=[],abort=new AbortController()
 const release=(keep=false)=>{
  clearInterval(interval);clearTimeout(stopTimer)
  if(rec?.state==='recording')rec.stop()
  if(stream){
   if(keep)parkMic(stream)
   else stream.getTracks().forEach(t=>t.stop())
   stream=null
  }
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
 }
 j.cancel=()=>{abort.abort();release()}
 j.stop=()=>{if(!rec)return fail('已取消打开麦克风。');release(true)}
 try{
  stream=await takeMic()
  if(!active()||j.finishing){release();return}
  rec=new MediaRecorder(stream)
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
  rec.onerror=()=>fail('麦克风中断了，请再试一次。')
  rec.onstop=async()=>{
   if(!active())return
   release()
   try{
    const decoder=new OfflineAudioContext(1,1,16000)
    const decoded=await decoder.decodeAudioData(await new Blob(parts,{type:rec.mimeType}).arrayBuffer())
    const samples=decoded.getChannelData(0).subarray(0,30*16000)
    if(!samples.some(x=>Math.abs(x)>.005))return fail('没听清，请检查麦克风后再试。')
    const pcm=Int16Array.from(samples,x=>Math.max(-1,Math.min(1,x))*32767)
    if(!active())return
    const res=await fetch('/api/voice/listen',{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/octet-stream','X-Alvin':'1'},body:pcm})
    if(!res.ok)throw Error()
    result((await res.json()).text)
   }catch{fail(retry)}
  }
  rec.start()
  status(loop?'正在听，停顿后会自动发送。':'正在听，讲完点「说完了」')
  stopTimer=setTimeout(()=>{if(active())finishVoice()},30000)
  if(loop){
   ctx=new AudioContext()
   await ctx.resume()
   if(!active()||j.finishing)return
   const analyser=ctx.createAnalyser()
   analyser.fftSize=1024
   ctx.createMediaStreamSource(stream).connect(analyser)
   const frame=new Float32Array(analyser.fftSize)
   const start=Date.now()
   let last=0
   interval=setInterval(()=>{
    if(!active())return
    analyser.getFloatTimeDomainData(frame)
    if(frame.reduce((n,x)=>n+x*x,0)/frame.length>.00024)last=Date.now()
    if(last&&Date.now()-last>1900)finishVoice()
    if(!last&&Date.now()-start>8500)fail('没听清，连续对话已暂停。')
   },100)
  }
 }catch(e){release();fail(e.name==='NotAllowedError'?'请允许使用麦克风，再试一次。':'请检查麦克风是否可用。')}
}
