// All lesson aids use the same 480 × 210 drawing surface as unitDiagram.
const toolNames = ['点格子数一数','找出直角','剪开并平移','分成公顷方格','标出第一行','拼上另一面旗','移动旗尖','旋转拼成大图','旋转拼成大图','分成两个长方形','标出半格','把叠砖移到空格','试放第 4 块','找出每一组','重复四格花纹','剪开并平移','分开两处绿地','沿着底排一行','重复四格花纹','圈出原来的广场']
function aidGraphic(c,d){
 const id=c.id,on=d.demo,raw=unitDiagram(id)
 const line=(shape,fill='none',stroke='#087568',extra='')=>'<path d="'+shape+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2" '+extra+'/>'
 const txt=(x,y,value)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#22545b" font-size="15">'+value+'</text>'
 const svg=inside=>raw.substring(0,raw.indexOf('>')+1)+inside+'</svg>'
 const plus=overlay=>raw.replace('</svg>',overlay+'</svg>')
 const dotted='stroke-dasharray="5 4"'
 if(id===1){
  let i=0
  return raw.replace(/<rect [^>]*\/>/g,rect=>{
   const j=i++
   if(j>=13)return rect
   const n=d.marked?.indexOf(j)??-1
   return rect.replace('/>',' class="tap-cell" tabindex="0" role="button" aria-label="第 '+(Math.floor(j/5)+1)+' 排第 '+(j%5+1)+' 格" aria-pressed="'+(n>=0)+'" onclick="markCell('+j+')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();markCell('+j+')}" />')+(n<0?'':txt(144+j%5*50,55+Math.floor(j/5)*50,n+1))
  })
 }
 if(id===6)return on?raw:raw.replace('fill="#ffda82"','fill="none" stroke-dasharray="5 5" opacity=".3"').replace('第二面','')
 if(id===7){
  const x=Number(d.top??214)
  return svg(line('M30 36H450','none','#ca7643',dotted)+line('M104 168L'+x+' 36L324 168Z','#ace7d6')+
  line('M40 168H440','none','#25836e',dotted)+line('M'+x+' 36V168h10v-10h-10','none','#ca6535',dotted)+txt(214,194,'底 10 分米')+txt(x,25,'旗尖')+txt(x>245?x-50:x+50,122,'高 6 分米'))
 }
 if(id===3||id===16){
  const [b,h,l]=id===3?[10,4,5]:s.day?[12,6,7.5]:sets[s.id]
  const x=74+240*Math.sqrt(l*l-h*h)/b,y=164-240*h/b
  return svg(line('M'+x+' '+y+'h240L314 164H'+x+'Z','#a6e9d9')+
   line('M74 164L'+x+' '+y+'V164Z','#ffdc89','#ce832c','class="move-corner" transform="translate('+(on?240:0)+' 0)"')+
   line('M'+x+' '+y+'V164h12v-12h-12','none','#23635e',dotted)+txt(195,193,'底 '+b+' 米')+txt(x+48,119,'高 '+h+' 米')+
   (on?txt(260,26,'剪下的角移到了右边'):txt(72,91,l+' 米')))
 }
 if(!on)return raw
 switch(id){
 case 2:return plus(line('M164 46V164h19v-19h-19','none','#c95d2d','stroke-linecap="round"')+txt(177,27,'从这里量高'))
 case 4:return svg('<g transform="translate(132 30)">'+rep(6,i=>'<rect x="'+i%3*72+'" y="'+Math.floor(i/3)*72+'" width="72" height="72" fill="'+(i?'#c5ecdc':'#ffdc89')+'" stroke="#158069"/>')+'</g>'+txt(240,20,'剪拼成同底等高的长方形')+txt(240,198,'每格边长 100 米'))
 case 5:return plus('<rect x="89" y="30" width="150" height="15" stroke="#e08a37" stroke-width="3" fill="#ffcf5488"/>')
 case 8:case 9:{
  const a=id===8?4:4,b=id===8?10:8,h=id===8?3:4,n=344/(a+b+1.4),x=60,y=165-h*n,k=x+1.4*n
  const one='M'+x+' 165L'+k+' '+y+'H'+(k+a*n)+'L'+(x+b*n)+' 165Z'
  const axisX=(k+a*n+x+b*n)/2,axisY=(165+y)/2
  return svg(line(one,'#ace4d7')+line(one,'#ffdb84','#bb7626','class="rotate-piece" style="transform-origin:'+axisX+'px '+axisY+'px;transform:rotate(180deg)"')+
   line('M'+k+' '+y+'V165h9v-9h-9','none','#30746b',dotted)+txt(k+a*n/2,y-10,a+' 米')+txt(x+b*n/2,189,b+' 米')+txt(k+(a+b/2)*n,y-10,b+' 米')+txt(x+(b+a/2)*n,189,a+' 米')+txt(k+32,152,id===8?'3 米':'高 ？'))
 }
 case 10:return plus(line('M110 76H360V176H110Z','#f6c85786','#c77528',dotted))
 case 11:return plus(line('M90 50H390','none','#d56131',dotted)+txt(240,18,'按半格估一估'))
 case 12:return raw.replace('fill="#fbfdfb"','fill="#ffda82"').replace(/<text[^>]*>×2[\s\S]*?(?=<text x="209")/,'').replace('每块砖正好盖一格','把上面那块移到空位')
 case 13:return plus('<g transform="rotate(-108 209 100)" opacity=".68">'+(raw.match(/<path[^>]+\/>/)?.[0]||'').replace('#b6eee1','#ff8552')+'</g>'+txt(350,157,'看看哪里叠住了'))
 case 14:return plus(line('M158 52L148 143','none','#ed7528',dotted).replace('M158','M75')+'<path d="M264 52h48l-19.2 48h-48Z" fill="none" stroke="#c0612b" stroke-width="3"/>')
 case 15:return plus('<g transform="translate(238 13)">'+rep(36,i=>'<rect x="'+i%6*30+'" y="'+Math.floor(i/6)*30+'" width="30" height="30" stroke="#428475" fill="'+((i+Math.floor(i/6))%2?'#ffda82':'#b6eee1')+'"/>')+'</g>')
 case 17:return plus(line('M215 47V180','none','#238779',dotted)+txt(99,195,'三角形花台')+txt(335,195,'梯形花台'))
 case 18:case 19:{
  let i=0
  return raw.replace(/<rect [^>]*\/>/g,r=>{
   const j=i++
   const fill=id===18?(j>=30?'#ffda82':'#fbfdfb'):((j+Math.floor(j/6))%2?'#ffda82':'#b6eee1')
   return r.replace(/fill="[^"]*"/,'fill="'+fill+'"')
  })
 }
 case 20:return plus(line('M227.5 100H427.5M290 150L365 50','none','#ab5d31',dotted)+line('M190 150L227.5 100H327.5L290 150Z','#ffda82'))
 default:return raw
 }
}
function aidButtons(c,d){
 if(c.id===1)return '<span id="marks">'+(d.marked?.length?'已点亮 '+d.marked.length+' 格':'点格子数一数')+'</span><button onclick="toggleAid()">重新数</button>'
 if(c.id===7)return '<label class="move-top">左右移动旗尖 <input type="range" aria-label="移动旗尖" min="52" max="416" value="'+(d.top??214)+'" oninput="shiftTop(this.value)" onchange="noteAid()"></label>'
 return '<button id="demoAction" aria-pressed="'+!!d.demo+'" onclick="toggleAid()">'+(d.demo?'还原题图':toolNames[c.id-1])+'</button>'
}
function refreshAid(){
 const c=taskCard(),d=s.dialogue
 $('#aid').innerHTML=aidGraphic(c,d)
 if(c.id!==7)$('#aidControls').innerHTML=aidButtons(c,d)
}
function noteAid(){
 const c=taskCard(),d=s.dialogue
 let description=toolNames[c.id-1]
 if(c.id===1)description='点亮了 '+(d.marked?.length||0)+' 格'
 else if(c.id===7)description+='，旗尖位置 '+(d.top<104?'在底边左侧':d.top>324?'在底边右侧':'在底边上方')
 else if(!d.demo)description='还原题图'
 d.action=description
 log('操作教具 · '+description)
}
function toggleAid(){
 const d=s.dialogue
 if(taskCard().id===1)d.marked=[]
 else d.demo=!d.demo
 refreshAid();noteAid()
}
function shiftTop(v){s.dialogue.top=Number(v);refreshAid()}
function markCell(j){
 const a=s.dialogue.marked??=[],index=a.indexOf(j)
 if(index<0)a.push(j);else a.splice(index,1)
 refreshAid();noteAid()
 $('#aid .tap-cell:nth-of-type('+(j+1)+')')?.focus({preventScroll:true})
}

// Files are kept in the draft until the child sends that turn. No network APIs.
const voiceTypes=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm']
function speechFileOk(f){
 return !!f&&typeof f.kind==='string'&&typeof f.url==='string'&&/^data:(?:image\/(?:png|jpeg)|audio\/(?:webm|ogg|mp4));base64,[A-Za-z0-9+/=]+$/.test(f.url)
}
function validSpeech(r){
 const d=r.dialogue
 if(!d)return true
 return Array.isArray(d.events)&&Array.isArray(d.used)&&Array.isArray(d.pending)&&d.pending.every(speechFileOk)&&
  d.events.every(e=>e&&['alvin','kid','expert','event'].includes(e.role)&&typeof e.text==='string'&&(!e.files||Array.isArray(e.files)&&e.files.every(speechFileOk)))&&
  !!latestAsk(d)&&(!d.marked||Array.isArray(d.marked))&&(!d.top||Number.isFinite(d.top))
}
function speechMedia(f){
 if(!speechFileOk(f))return ''
 return f.url.startsWith('data:audio/')?'<audio preload="metadata" controls src="'+f.url+'"></audio>':'<img class="s-proof" src="'+f.url+'" alt="'+esc(f.kind)+'" loading="lazy">'
}
function draftFiles(){
 const row=$('#draftFiles')
 if(!row)return
 row.innerHTML=s.dialogue.pending.map((f,i)=>'<div class="file-chip">'+speechMedia(f)+inkChip(f,i)+'<button aria-label="移除'+esc(f.kind)+'" onclick="discardDraft('+i+')">×</button></div>').join('')
}
function discardDraft(i){
 s.dialogue.pending.splice(i,1);save();draftFiles()
}
function putDraft(file,owner=s.dialogue){
 if(s.dialogue!==owner||!$('#words'))return false
 if(owner.pending.length>=3){msg('一条消息最多放三份材料，先发给艾文吧。');return false}
 if(!speechFileOk(file)){msg('这份材料无法读取，请重试。');return false}
 owner.pending.push(file)
 draftFiles();save()
 if(localOK)msg('已放进讲解框')
 return true
}
async function takePhoto(input){
 const file=input.files[0],owner=s.dialogue
 if(!file)return
 try{
  const pic=await createImageBitmap(file),ratio=Math.min(1,900/Math.max(pic.width,pic.height))
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=pic.width*ratio;canvas.height=pic.height*ratio
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
  putDraft({kind:'照片',url:canvas.toDataURL('image/jpeg',.73),guess:guessInk(canvas)},owner)
 }catch{msg('照片打不开，请换一张 JPG 或 PNG。')}
 input.value=''
}
function chalk(){
 pop('画给艾文看','<div class="chalk-pens"><button id="switchBg">用空白黑板</button><button id="eraseStroke">撤销</button><button id="clearPen">清空笔迹</button></div><canvas width="960" height="480" id="sketch" aria-label="绘图黑板"></canvas><div class="row"><div id="pens"></div><button class="primary" id="keep">放进讲解框</button></div><small id="boardTip">在图上圈出关键的一步，或者换成空白黑板。</small>')
 const can=$('#sketch'),ctx=can.getContext('2d'),strokes=[]
 let tip=$('#boardTip'),pen='#cd4821',white=true,id=null
 const bg=new Image()
 const svg=$('#aid svg').cloneNode(true)
 svg.setAttribute('width','960');svg.setAttribute('height','420')
 svg.querySelectorAll('[onclick]').forEach(n=>{n.removeAttribute('onclick');n.removeAttribute('onkeydown')})
 svg.querySelectorAll('.rotate-piece').forEach(n=>n.style.animation='none')
 function repaint(penOnly=false){
  if(penOnly)ctx.clearRect(0,0,960,480)
  else{
  ctx.fillStyle=white?'#f5fcf7':'#17443f';ctx.fillRect(0,0,960,480)
  if(white&&bg.naturalWidth)ctx.drawImage(bg,0,30,960,420)
  }
  for(const stroke of strokes){
   ctx.strokeStyle=stroke.pen;ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath()
   stroke.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
   ctx.stroke()
  }
 }
 function colors(){
  const names=['橘红色','蓝色','金黄色',white?'墨绿色':'白色']
  const palette=['#cd4821','#337cfa','#efa81d',white?'#0c574e':'#ffffff']
  $('#pens').innerHTML=palette.map((c,i)=>'<button aria-label="'+names[i]+'" aria-pressed="'+(pen===c)+'" style="background:'+c+'"></button>').join('')
  ;[...$('#pens').children].forEach((b,i)=>b.onclick=()=>{pen=palette[i];colors()})
 }
 function point(e){
  const r=can.getBoundingClientRect()
  return [(e.clientX-r.left)*960/r.width,(e.clientY-r.top)*480/r.height]
 }
 can.onpointerdown=e=>{
  if(id!==null)return
  id=e.pointerId;can.setPointerCapture(id)
  const [x,y]=point(e)
  strokes.push({pen,points:[[x,y],[x+.1,y+.1]]});repaint()
 }
 can.onpointermove=e=>{if(e.pointerId===id){strokes.at(-1).points.push(point(e));repaint()}}
 can.onlostpointercapture=()=>id=null
 $('#eraseStroke').onclick=()=>{strokes.pop();repaint()}
 $('#clearPen').onclick=()=>{strokes.length=0;repaint()}
 $('#switchBg').onclick=e=>{
  white=!white;pen=white?'#cd4821':'#ffffff'
  e.target.innerText=white?'用空白黑板':'用题图';colors();repaint()
 }
 $('#keep').onclick=()=>{
  if(!strokes.length){tip.innerText='先画一笔或在图上圈一圈吧。';return}
  if(s.dialogue.pending.length>=3){tip.innerText='这一条已经有三份材料了，请先发送。';return}
  repaint(true)
  const guess=guessInk(can,true)
  repaint()
  if(putDraft({kind:'黑板',url:can.toDataURL('image/jpeg',.82),guess,dark:!white}))dlg.close()
 }
 bg.onload=()=>repaint()
 bg.onerror=()=>{white=false;pen='#ffffff';colors();repaint();tip.innerText='请在黑板上画出你的思路。'}
 bg.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
 colors();repaint()
}
function voiceNote(){
 if(s.dialogue.pending.length>=3)return msg('当前已有三份材料，请先发给艾文。')
 pop('录音附件','<p id="recordTip" role="status"></p><audio id="listen" hidden controls></audio><div class="row"><button id="record" class="primary">开始录音</button><button id="saveAudio" disabled>放进讲解框</button></div><p>最多录 30 秒，原声只在本机回听。想让艾文回答，点「语音输入」。</p>',true)
 const owner=s.dialogue,info=$('#recordTip'),play=$('#listen'),start=$('#record'),keep=$('#saveAudio')
 let stream,rec,clock,url='',closed=false
 function release(keepMic=false){
  clearInterval(clock)
  if(rec?.state==='recording')rec.stop()
  if(!stream)return
  if(keepMic)parkMic(stream)
  else stream.getTracks().forEach(t=>t.stop())
  stream=null
 }
 function hide(){if(document.hidden&&start.isConnected){close();dlg.close()}}
 function close(){closed=true;release();window.removeEventListener('pagehide',close);document.removeEventListener('visibilitychange',hide)}
 dlg.addEventListener('close',close,{once:true})
 window.addEventListener('pagehide',close)
 document.addEventListener('visibilitychange',hide)
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
  start.disabled=true;info.innerText='这个浏览器暂时不能录音，试试文字或黑板。';return
 }
 async function toggleRecording(){
  if(rec?.state==='recording'){start.disabled=true;release(true);return}
  start.disabled=true;keep.disabled=true;play.hidden=true;play.pause()
  info.innerText='正在等候麦克风权限…'
  try{
   stream=await takeMic()
   if(closed||!dlg.open||!start.isConnected||document.hidden){release();return}
   const type=voiceTypes.find(t=>MediaRecorder.isTypeSupported(t))
   rec=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),audioBitsPerSecond:24000})
   const parts=[]
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   rec.onstop=()=>{
    release()
    if(closed||!dlg.open||!start.isConnected)return
    const reader=new FileReader(),mime=rec.mimeType.split(';')[0]
    reader.onload=()=>{
     url=reader.result
     start.disabled=false;start.innerText='重录'
     if(!parts.length||!speechFileOk({url,kind:'录音'})){info.innerText='还没录到声音，试试重新录一次。';return}
     play.src=url;play.hidden=false;keep.disabled=false;info.innerText='可以先听一听，再放进讲解框。'
    }
    reader.readAsDataURL(new Blob(parts,{type:mime}))
   }
   rec.start()
   let sec=0
   start.disabled=false;start.innerText='停止录音';info.innerText='正在录音 · 0 秒'
   clock=setInterval(()=>{sec++;info.innerText='正在录音 · '+sec+' 秒';if(sec===30){start.disabled=true;release(true)}},1000)
  }catch{release();start.disabled=false;info.innerText='麦克风暂时无法使用。请检查权限，或改用黑板和文字。'}
 }
 keep.onclick=()=>{
  if(owner.pending.length>=3){info.innerText='当前已有三份材料，请先发给艾文。';return}
  if(putDraft({kind:'录音',url},owner))dlg.close()
 }
 start.onclick=toggleRecording
 toggleRecording()
}
