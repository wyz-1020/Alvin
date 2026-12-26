'use strict'
// Exercise the two local audio handlers using synthetic, in-memory payloads.
const assert=require('node:assert/strict')
const {voiceEndpoint}=require('../windows-voice.cjs')
const {Readable}=require('node:stream')
const calls=[]
const pcm=Buffer.alloc(32000)
const handle=voiceEndpoint(async(mode,buffer)=>{
 calls.push(mode)
 if(mode==='listen'){assert.deepEqual(buffer,pcm);return Buffer.from('我先拼两个梯形')}
 assert.equal(buffer.toString(),'艾文')
 return pcm
})
async function post(mode,type,body,header='1'){
 const req=Readable.from([Buffer.from(body)])
 req.headers={'content-type':type,'x-alvin':header}
 let code,data
 const res={writeHead(status){code=status},end(b){data=b}}
 await handle(req,res,mode,undefined,(status,b)=>{code=status;data=b})
 return {code,data}
}
async function test(){
 const audio='application/octet-stream'
 assert.equal((await post('listen',audio,pcm,'')).code,403)
 assert.equal((await post('listen','text/plain','a')).code,403)
 assert.equal((await post('speak','text/plain','长'.repeat(501))).code,400)
 assert.equal((await post('listen',audio,Buffer.alloc(5))).code,400)
 assert.equal((await post('listen',audio,Buffer.alloc(32*32000+1))).code,413)
 assert.deepEqual(calls,[])
 const wav=await post('speak','text/plain;charset=utf-8','艾文')
 assert.equal(wav.code,200)
 assert.equal(wav.data.toString('ascii',0,4),'RIFF')
 assert.equal(wav.data.readUInt32LE(24),16000)
 assert.deepEqual(wav.data.subarray(44),pcm)
 assert.deepEqual((await post('listen',audio,pcm)).data,{text:'我先拼两个梯形'})
 assert.deepEqual(calls,['speak','listen'])
 console.log('Speech route input limits, content types, local header, PCM, WAV and text passed.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
