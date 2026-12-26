const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const iconPaths={
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
star:'M12 2l3 6 7 1-5 5 1.5 7-6.5-3.5L5.5 21 7 14 2 9l7-1Z',
time:'M12 7v5l4 2M3 5v5h5 M3 10a9 9 0 1 1 1 7',
arrow:'M4 12h16m-7-7 7 7-7 7', 
place:'M12 22C9 18 4 13 4 9a8 8 0 0 1 16 0c0 4-5 9-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
cube:'M12 2 2 7.5v10L12 23l10-5.5v-10ZM2 7.5l10 5.6 10-5.6M12 13v10M7 5l10 5.6',
flag:'M5 22V4c4-5 10 4 15 0v10c-4 4-10-5-15 0',
sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0'}
function icon(t){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+iconPaths[t]+'"/></svg>'}
function bot(mood=false){return '<img class="bot" alt="艾文" src="assets/'+(mood?'happy':s.stage===0?'puzzle':'alvin')+'.png">'}
function town(done){
  const locs=[
    ['测量花园',20,22,'#e56b85','garden()'],
    ['探索天文台',50,6,'#239e98','quiz(0)'],
    ['农田测算站',80,18,'#eb8054','quiz(3)'],
    ['拼图工坊',81,49,'#88ad46','workshop()'],
    ['沙滩海湾',50,74.5,'#efb72e','quiz(2)'],
    ['密铺设计室',20,51,'#9674d4','design()']
  ]
  const xy=(u,v)=>[800+1600*(-3.3+.8*u+.3*v)/36.5,620-(26.62*(-4.59+.4*v)+31*(.065-1.68))*1600/36.5/Math.hypot(31,26.62)].join(',')
  const mosaic=done?rep(36,i=>{
    const x=i%6,y=5-Math.floor(i/6)
    return `<polygon fill="${tileColor(i)}" stroke="#fff7e4" stroke-width="1" points="${xy(x,y)} ${xy(x+1,y)} ${xy(x+1,y+1)} ${xy(x,y+1)}"/>`
  }):''
  return `<div class="isle ${s.still?'still':''}">
  <img src="assets/motion-bg.png" class="map" alt="Elvin小镇，中央主屋与前院广场，外围六个探索区域">
  <svg class="overlay" viewBox="0 0 1600 1240">${mosaic}${motionParts()}</svg>
  ${locs.map(([label,x,y,col,act])=>`<button class="spot" style="top:${y}%;left:${x}%;--dot:${col}" onclick="${unitCard()?.place===label?`go(\x27学生\x27,\x27work\x27)`:act}">${label}</button>`).join('')}
  <button class="pet cat" aria-label="摸摸小猫" onclick="pet(this,'猫')"></button>
  <button class="pet dog" aria-label="摸摸小狗" onclick="pet(this,'狗')"></button>
  <button class="visit observ" aria-label="进入天文台" onclick="quiz(0)"></button>
  <button class="visit flowers" aria-label="进入测量花园" onclick="garden()"></button>
  <button class="visit rainbow" aria-label="进入画室" onclick="design()"></button>
  <button class="visit houses" aria-label="进入工坊" onclick="workshop()"></button>
  <button aria-label="艾文之家" class="house" onclick="go('学生','work')"></button>
  <button class="pin ${done?'built':''}" aria-label="梦想广场" onclick="go('学生','work')">${done?'✓':icon('flag')}</button></div>`
}
function garden(){if(s.day)return go('学生','work');pop('测量花园','<p>围绕花园走一圈要测周长。铺满花园的草坪，要算什么？</p><button onclick="log(\'测量花园 · 选周长\');msg(\'周长是围栏的长度，再想一想。\')">周长</button> <button onclick="log(\'测量花园 · 选面积\');go(\'学生\',\'work\');msg(\'对！我们来测量广场吧。\')">面积</button>')}
function workshop(){pop('拼图工坊',figure(...sets[s.id],1)+'<p>把左边的三角形平移到右边。观察拼前拼后有没有丢掉一块。</p><button onclick="demoCut()">试试剪拼</button>')}
function demoCut(){log('工坊 · 预习剪拼');dlg.querySelector('svg').outerHTML=figure(...sets[s.id],2)}
function design(){if(s.day)return go('学生','work');if(s.stage>=3)go('学生','work');else pop('密铺设计室','<p>先找高、剪拼和计算面积，再来设计广场的地砖。想先看看密铺有什么规律吗？</p><button onclick="quiz(4)">密铺小实验</button> <button class="primary" onclick="go(\'学生\',\'work\')">去测量</button>')}

function motionParts(){
return `<defs>
<linearGradient id="wheat" x2="0" y2="1"><stop stop-color="#ffe4a0"/><stop offset="1" stop-color="#cf7b35"/></linearGradient>
<linearGradient id="hull" x2="0" y2="1"><stop stop-color="#e8a258"/><stop offset="1" stop-color="#854221"/></linearGradient>
<linearGradient id="sail" x2="1" y2=".4"><stop stop-color="#fff6cc"/><stop offset="1" stop-color="white"/></linearGradient>
<radialGradient id="hub" cx=".27" cy=".24" r=".8"><stop stop-color="#ffe988"/><stop offset="1" stop-color="#f59400"/></radialGradient></defs>
<g class="object" tabindex="0" role="button" aria-label="吹动风车" onclick="gust(this)" onkeydown="if(event.key==='Enter')gust(this)" transform="translate(1219 445)">
<title>点一下，给风车加把风</title>
<circle r="107" fill="transparent"/>
<g transform="matrix(.927 .244 0 .759 0 0)">
<g class="spin">
${rep(4,i=>`<g transform="rotate(${15+i*90})">
<rect x="-3.8" y="-129" width="8" height="129" rx="3" fill="#8c4e23"/>
<rect x="-17" y="-136" width="32" height="98" rx="3" fill="#96522b"/>
<rect x="-13" y="-138" width="32" height="97" rx="3" fill="url(#wheat)" stroke="#ac632c" stroke-width="2"/>
${rep(4,j=>`<rect x="-8" y="${-132+j*23}" width="22" height="18" rx="1" fill="#fff2c9" stroke="#b06d35" stroke-width="1.6"/>`)}
</g>`)}
</g><circle r="20" fill="url(#hull)"/><circle r="13" cx="-2" cy="2" fill="url(#hub)"/></g></g>
<g class="object" tabindex="0" role="button" aria-label="帆船出发" onclick="sail(this)" onkeydown="if(event.key==='Enter')sail(this)" transform="translate(890 1069)">
<title>让小船扬帆</title>
<ellipse rx="104" ry="47" fill="transparent"/>
<ellipse cx="0" cy="-2" rx="56" ry="14" stroke="#fffeeb" stroke-width="3" class="ripple" fill="none"/>
<g class="voyage"><g class="bob">
<path fill="#217e83" opacity=".38" d="M-50 3Q-10 34 64 3L28-13Z"/>
<path fill="url(#hull)" d="M-61-18Q-55 12-16 16T61-8Z"/>
<path fill="#99552f" stroke="#ffcd77" stroke-width="4" d="M-60-19Q-22-41 60-8Q1 14-60-19Z"/>
<path d="M0-12V-96" stroke="#734223" stroke-width="4" stroke-linecap="round"/>
<path d="M-4-85L-5-24 -49-33Z" fill="url(#sail)"/>
<path d="M4-71L5-21 42-17Z" fill="#ffbc32"/>
<path d="M2-96L25-87 2-81Z" fill="#fb683b"/></g></g></g>
<g transform="translate(875 431)" class="smoke">${rep(3,i=>`<circle r="13" fill="#fffef4" style="animation-delay:-${i*2}s"/>`)}</g>
${[[319,337],[407,400],[1090,686]].map(([x,y],i)=>`<g transform="translate(${x} ${y})"><g class="flutter" style="animation-delay:-${i*2}s"><g class="wings" fill="${['#ffcf2e','#fd7e8d','#fffded'][i]}" stroke="#ac673a" stroke-width="1.2"><path d="M0 0C-5-20-23-12-12-1C-14 10-3 10 0 0C4 10 14 10 12-1C23-12 5-20 0 0"/><path d="M0-6V4" stroke-width="3"/></g></g></g>`).join('')}`
}
function gust(el){
 const a=el.querySelector('.spin').getAnimations()[0]
 if(!a||s.still)return msg('风车在休息，开启动画后可以让它加速。')
 a.updatePlaybackRate(3.6);clearTimeout(el.slow)
 el.slow=setTimeout(()=>a.updatePlaybackRate(1),3400);msg('风来啦！风车转得更快了。')
}
function sail(el){
 if(s.still||matchMedia('(prefers-reduced-motion: reduce)').matches)return msg('帆船已靠岸，开启动画后可以让它出发。')
 el.querySelector('.voyage').animate([{transform:'translate(0,0)'},{transform:'translate(-130px,-4px)'},{transform:'translate(-65px,3px)'},{transform:'translate(0,0)'}],{duration:5300,easing:'ease-in-out'})
 msg('小船出发啦！')
}
function pet(el,kind){
 const note=document.createElement('span')
 note.textContent=kind==='猫'?'喵～ ♥':'汪！ ♥'
 note.className='petNote'
 el.replaceChildren(note)
 setTimeout(()=>note.remove(),1900)
}
function motionToggle(){s.still=!s.still;draw()}

// Walk along the visible portion of the Blender ring, parameterised by arc length.
const road=(()=>{
  const stops=[],path=[]
  let distance=0
  for(let deg=198;deg>=-18;deg--){
    const a=deg*Math.PI/180
    const x=800+289.75*Math.cos(a),y=676+178.1*Math.sin(a)
    const last=path.at(-1)
    if(last)distance+=Math.hypot(x-last.x,y-last.y)
    path.push({distance,x,y})
    if([198,146,90,34,-18].includes(deg))stops.push(distance)
  }
  return {stops,at(d){
    let j=1
    while(j<path.length-1&&path[j].distance<d)j++
    const a=path[j-1],b=path[j],r=(d-a.distance)/(b.distance-a.distance)
    return [a.x+(b.x-a.x)*r,a.y+(b.y-a.y)*r]
  }}
})()
let route,frameImages
function roamReset(){route={next:2,dir:1,d:road.stops[1],rest:1.9,stride:0}}
function stepSources(){
 return Array.from({length:25},(_,i)=>'assets/walk/'+String(i+1).padStart(2,'0')+'.png')
}
function mountAlvin(done){
 if(!route)roamReset()
 if(!frameImages)frameImages=stepSources().map(src=>{let img=new Image();img.src=src;return img})
 const k=s.stage,[b,h,l]=sets[s.id]
 const title=s.title==='帮艾文测量广场'?'今日任务':s.title
 const line=s.dialogue?(s.complete?'我把讲解记下来啦！一起回顾一下吧。':s.dialogue.mode==='recap'?'轮到我讲啦，帮我检查一下吧！':s.dialogue.mode==='tiles'?'再来给广场铺上花砖吧！':s.dialogue.turn?'刚才那一步，我还有个问题。':taskCard().ask):s.day?(s.complete?'我收到你的讲解啦！再来挑战一个问题吗？':unitCard().ask):done?(s.builtDate!==new Date().toDateString()?'上次你教我铺的广场，还记得吗？':'广场铺好啦！来看看我们的作品吧！'):
 [`我算出广场有 ${b*l} 平方米，能帮我找找错在哪儿吗？`,'沿高剪开后，怎样拼成长方形呀？',`底 ${b} 米，高 ${h} 米，广场有多大？`,s.count?'来和我一起给广场铺地砖吧！':'铺满广场，要准备多少块砖呀？'][k]
 const action=s.dialogue?(s.complete?'回顾讲解':s.dialogue.turn?'继续教学':'开始教学'):s.day?(s.complete?'回顾讲解':s.answered?'继续教学':'开始教学'):done?'查看作品':k?'继续教学':'开始教学'
 const el=document.createElement('button')
 el.className='walker'
 const memory=!s.complete&&!s.dialogue?.turn&&recallLesson()
 el.innerHTML=`<span class="speech"><span class="speech-head"><span>${done&&!s.day?'广场已建成':esc(title)}</span><em>${s.day?'第'+s.day+'课':s.dialogue?(s.complete?'✓':'教学中'):done?'✓':(k+1)+' / 4'}</em></span><span class="ask">${esc(memory?.line||line)}</span><span class="invite">${action} ${icon('arrow')}</span></span><span class="footprint"></span><span class="actor"></span>`
 $('.isle').appendChild(el)
 el.onclick=()=>go('学生','work')
 const art=el.querySelector('.actor'),pin=$('.pin')
 const frames=frameImages.map((img,i)=>{
   const item=img.cloneNode()
   item.alt=i===24?'艾文':''
   item.draggable=false
   item.style.visibility='hidden'
   art.appendChild(item)
   return item
 })
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let hover=false,last=0,shown=-1,delay=0
 el.onpointerenter=e=>{if(e.pointerType==='mouse')hover=true}
 el.onpointerleave=()=>{hover=false;delay=.45}
 el.onpointerdown=()=>delay=2
 function tick(now){
   if(!el.isConnected)return
   const dt=last?Math.min(.08,(now-last)/1000):0
   last=now
   delay=Math.max(0,delay-dt)
   const pause=hover||delay>0||dlg.open||document.hidden||document.activeElement===el||s.still||reduced.matches
   let frame=24
   if(!pause&&route.rest>0)route.rest-=dt
   else if(!pause){
     const remaining=Math.abs(road.stops[route.next]-route.d)
     const step=Math.min(remaining,dt*65)
     route.d+=step*route.dir
     route.stride=(route.stride+step/43)%1
     frame=Math.floor(route.stride*12)+(route.dir===1?0:12)
     if(remaining<=step){
       route.rest=route.next===2?1.6:2.6
       if(route.next===0||route.next===4)route.dir*=-1
       route.next+=route.dir
       route.stride=0
     }
   }
   if(frame!==shown){
     if(shown>=0)frames[shown].style.visibility='hidden'
     frames[frame].style.visibility='visible';shown=frame
   }
   if(!pause||!el.style.left){
     const [x,y]=road.at(route.d)
     el.style.left=x/16+'%'
     el.style.top=y/12.4+'%'
     el.style.setProperty('--lean',String((800-x)/290))
     pin.style.opacity=Math.abs(x-(done?974:800))<127?'0':'1'
     el.classList.toggle('uphill',y<748)
   }
   requestAnimationFrame(tick)
 }
 tick(performance.now())
}
