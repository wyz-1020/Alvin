// All image operations stay in this tab. The classifier never sees the task or its answer.
let inkLayers
function classifyInk(pixels,stride,left,top,w,h){
 // A short line with separate dots can look like a minus after downsampling.
 const bands=[]
 let gap=true
 for(let y=top;y<top+h;y++){
  let l=w,r=-1
  for(let x=0;x<w;x++)if(pixels[y*stride+left+x]){l=Math.min(l,x);r=x}
  if(r<0){gap=true;continue}
  if(gap)bands.push({l,r})
  const row=bands.at(-1)
  row.l=Math.min(row.l,l);row.r=Math.max(row.r,r);gap=false
 }
 const dot=b=>b.r-b.l<w*.5&&Math.abs(b.r+b.l-w)<.46*w
 if(bands.length===3&&dot(bands[0])&&dot(bands[2])&&bands[1].r-bands[1].l>w*.8)return {char:'÷',p:1}
 if(bands.length===2&&w>h&&bands.every(b=>b.r-b.l>w*.7))return {char:'=',p:1}
 if(!inkLayers)inkLayers=inkWeights.layers.map(([scale,data])=>
  Float32Array.from(atob(data),v=>((v.charCodeAt(0)<<24)>>24)*scale))
 const [a,b,c,d]=inkLayers,hidden=b.slice(),scores=d.slice()
 const width=Math.max(1,Math.round(w*14/Math.max(w,h))),height=Math.max(1,Math.round(h*14/Math.max(w,h)))
 const x0=(16-width)>>1,y0=(16-height)>>1
 // Area resampling, identical bounding box and padding to the training transform.
 for(let v=0;v<height;v++)for(let u=0;u<width;u++){
  const l=u*w/width,r=(u+1)*w/width,t=v*h/height,bt=(v+1)*h/height
  let total=0
  for(let y=Math.floor(t);y<bt;y++)for(let x=Math.floor(l);x<r;x++)
   if(pixels[(top+y)*stride+left+x])total+=(Math.min(r,x+1)-Math.max(l,x))*(Math.min(bt,y+1)-Math.max(t,y))
  if(!total)continue
  const idx=((y0+v)*16+x0+u)*hidden.length,value=total/((r-l)*(bt-t))
  for(let i=0;i<hidden.length;i++)hidden[i]+=value*a[idx+i]
 }
 for(let i=0;i<hidden.length;i++)if(hidden[i]>0)
  for(let k=0;k<scores.length;k++)scores[k]+=hidden[i]*c[i*scores.length+k]
 const max=Math.max(...scores)
 return {char:inkWeights.symbols[scores.indexOf(max)],p:1/scores.reduce((n,x)=>n+Math.exp(x-max),0)}
}
function photoMask({width:w,height:h,data}){
 const gray=new Uint8Array(w*h),s=w+1,sum=new Float64Array(s*(h+1))
 const mask=new Uint8Array(w*h)
 const radius=Math.max(9,Math.round(Math.min(w,h)/9))
 for(let y=0;y<h;y++){
  let row=0
  for(let x=0;x<w;x++){
   const i=y*w+x
   gray[i]=(data[i*4]*3+data[i*4+1]*6+data[i*4+2])/10
   row+=gray[i];sum[(y+1)*s+x+1]=row+sum[y*s+x+1]
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const l=Math.max(0,x-radius),r=Math.min(w,x+radius+1),t=Math.max(0,y-radius),b=Math.min(h,y+radius+1)
  const mean=(sum[b*s+r]-sum[b*s+l]-sum[t*s+r]+sum[t*s+l])/((b-t)*(r-l))
  mask[y*w+x]=gray[y*w+x]<mean-26?1:0
 }
 return mask
}
function readInk(pixels,w,h){
 let top=h,bottom=-1,start=-1
 const boxes=[]
 for(let x=0;x<=w;x++){
  let t=h,b=-1
  if(x<w)for(let y=0;y<h;y++)if(pixels[y*w+x]){t=Math.min(t,y);b=y}
  if(b>=0){
   if(start<0)start=x
   top=Math.min(top,t);bottom=Math.max(bottom,b)
  }else if(start>=0){
   if(x-start>=2&&bottom-top>=1)boxes.push({x:start,y:top,w:x-start,h:bottom-top+1})
   top=h;bottom=-1;start=-1
  }
 }
 if(!boxes.length||boxes.length>80)return ''
 const tall=Math.max(...boxes.map(b=>b.h))
 if(tall<12)return ''
 const line=boxes.filter(b=>Math.max(b.w,b.h)>Math.max(2,tall*.055))
 if(!line.length||line.length>36||line.some(b=>b.w>1.9*tall))return ''
 const base=Math.max(...line.filter(b=>b.h>tall*.55).map(b=>b.y+b.h))
 let text=''
 for(const b of line){
  if(b.h<tall*.26&&b.w<tall*.26&&b.y>base-tall*.34){text+='.';continue}
  const pred=classifyInk(pixels,w,b.x,b.y,b.w,b.h)
  text+=pred.p<.60?'?':pred.char
 }
 // Don't turn a freeform drawing or a block of text into a guessed calculation.
 if(!/\d/.test(text)||/^[.()×÷+−=]|[×÷+−(]$/.test(text.replace(/^\(+/,''))||text.split('?').length>3)return ''
 return text
}
function guessInk(canvas,strokes=false){
 const image=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
 const mask=strokes?Uint8Array.from({length:image.width*image.height},(_,i)=>image.data[4*i+3]>120):photoMask(image)
 return readInk(mask,image.width,image.height)
}
function inkChip(f,i){
 if(!f.url.startsWith('data:image/'))return ''
 const label=f.formula?'已核对 '+f.formula:f.guess?'核对 '+f.guess:'读算式'
 return '<button type="button" class="ink-read" onclick="inspectInk('+i+')">'+esc(label)+'</button>'
}
function inspectInk(index){
 const owner=s.dialogue,f=owner.pending[index]
 if(!f||!speechFileOk(f))return
 pop('这行算式，我读对了吗？',
  '<p>一行只写一个算式，数字和符号之间留点空。可以拖框选中一行。</p>'+
  '<canvas id="inkPreview" aria-label="拖动框选一行算式"></canvas>'+
  '<div class="row"><button id="inkAll">重读整张</button><span id="inkNote" role="status"></span></div>'+
  '<label for="inkValue">核对数字和符号</label><input id="inkValue" maxlength="50" placeholder="例如 14 × 3 ÷ 2 = 21">'+
  '<p>原图留在本机。确认的算式随下次讲解一起发送。</p>'+
  '<div class="row"><button id="inkSkip">只用原图</button><button id="inkUse" class="primary">确认算式</button></div>')
 const can=$('#inkPreview'),ctx=can.getContext('2d'),img=new Image(),input=$('#inkValue'),note=$('#inkNote')
 let start
 function present(value){
  input.value=value||''
  note.textContent=!value?'没读清，可以框选或手动填写。':value.includes('?')?'问号的地方需要你补充。':'请再看一眼，我也会认错。'
 }
 img.onload=()=>{
  can.width=img.naturalWidth;can.height=img.naturalHeight;ctx.drawImage(img,0,0)
  present(f.formula||f.guess)
 }
 img.src=f.url
 const point=e=>{
  const r=can.getBoundingClientRect()
  return [Math.max(0,Math.min(can.width,Math.round((e.clientX-r.left)*can.width/r.width))),Math.max(0,Math.min(can.height,Math.round((e.clientY-r.top)*can.height/r.height)))]
 }
 function box(e){
  const [x,y]=point(e)
  return [Math.min(start[0],x),Math.min(start[1],y),Math.abs(start[0]-x),Math.abs(start[1]-y)]
 }
 can.onpointerdown=e=>{if(img.naturalWidth){start=point(e);can.setPointerCapture(e.pointerId)}}
 can.onpointermove=e=>{
  if(!start)return
  ctx.drawImage(img,0,0);ctx.strokeStyle='#ee7c13';ctx.lineWidth=3;ctx.strokeRect(...box(e))
 }
 can.onpointerup=e=>{
  if(!start)return
  const [x,y,w,h]=box(e);start=null
  if(w<12||h<12)return
  ctx.drawImage(img,0,0)
  const region=ctx.getImageData(x,y,w,h)
  if(f.dark)for(let i=0;i<region.data.length;i+=4)for(let k=0;k<3;k++)region.data[i+k]=255-region.data[i+k]
  present(readInk(photoMask(region),w,h))
  ctx.strokeStyle='#ee7c13';ctx.lineWidth=3;ctx.strokeRect(x,y,w,h)
 }
 can.onpointercancel=()=>{start=null}
 $('#inkAll').onclick=()=>{ctx.drawImage(img,0,0);present(f.guess)}
 function commit(value){
  if(s.dialogue!==owner||!owner.pending.includes(f))return
  f.formula=value;dlg.close();draftFiles();save()
 }
 $('#inkSkip').onclick=()=>commit('')
 $('#inkUse').onclick=()=>{
  const value=input.value.normalize('NFKC').replace(/\s/g,'').replace(/[xX*]/g,'×').replace(/[/]/g,'÷').replace(/−/g,'-')
  if(!validInk(value)){note.textContent='请核对这一行，只用数字、括号和运算符。';return}
  commit(value)
 }
}
function validInk(t){
 return typeof t==='string'&&t.length<=50&&/^[0-9.()+×÷=−-]+$/.test(t)&&/\d/.test(t)&&!/\d{8}/.test(t)
}
function inkText(text,files){
 const math=files.map(f=>f.formula).filter(validInk)
 return [...math,text].filter(Boolean).join('。')
}
