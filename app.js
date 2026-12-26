const connectedStudent=typeof group!=='undefined'&&group.pupil
const $=q=>document.querySelector(q),main=$('main'),dlg=$('dialog'),key=connectedStudent?'alvin-seat-v1-'+(group.seat?.[2]||'invalid'):'alvin-town-v1'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sets=[[12,6,7.5],[24,12,15],[36,18,22.5]]
const palette=[['#1b9f97','#ffe387'],['#fe875e','#ffecba'],['#7286cf','#e1dafb']]
const fresh=()=>({id:0,draft:0,title:'帮艾文测量广场',stage:0,logs:[],color:0,tiles:[],proof:[],wrong:{},practice:[],history:[]})
function valid(v){return validateDay(v)&&validSpeech(v)&&v.history.every(r=>validateDay(r)&&validSpeech(r))&&typeof v.title==='string' && v.logs.every(x=>typeof x==='string')&&v.tiles.every(x=>[0,1,null].includes(x))&&v.proof.every(x=>x&&Number.isInteger(x.q)&&x.q>=0&&x.q<5)&&v.history.every(x=>x&&Array.isArray(x.logs))&&(!v.media||Array.isArray(v.media)&&v.media.every(x=>x&&/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(x.url)))&&(!v.lesson||v.lesson>=0&&v.lesson<5)}
// A teacher can rehearse any lesson in a separate tab without touching the student's record.
const rehearsal=!connectedStudent&&UNIT.find(c=>location.hash==='#practice-'+numLabel(c.id))
let s=newDay(rehearsal||UNIT[0]),page='学生',screen=rehearsal?'work':'home',timer,localOK=true
const inviteKey=key+'-invitation-1'
// 有本机服务或线上服务时，小镇就是学生端，这个页面只当教师端用
const teacherOnly=!connectedStudent&&!rehearsal&&!!document.querySelector('meta[name="alvin-teacher"]')
if(rehearsal){
 document.title='临时试教 · Elvin小镇'
 $('header').insertAdjacentHTML('beforebegin','<aside class="rehearsal">临时试教 · 不计入学习记录，刷新后清空</aside>')
}else{
 try{s=JSON.parse(localStorage.getItem(key))||s}catch{localOK=false}
 try{if(localStorage.getItem(inviteKey)!=='accepted')screen='invite'}catch{screen='invite'}
}
function rememberInvite(){
 if(!rehearsal)try{localStorage.setItem(inviteKey,'accepted')}catch{}
}
function openInvitation(){
 go('学生','invite')
}
function acceptInvite(){
 rememberInvite()
 roamReset()
 go('学生')
}
function resetDemo(){
 if(rehearsal){location.reload();return}
 if(!confirm('清空本机个人记录和备课草稿'+(teacherOnly?'':'并返回欢迎页')+'？已导入的班级摘要保留，可在相应课次单独清空。'))return
 dailyDrafts.clear()
 s=newDay(UNIT[0]);previewId=0;teacherStep=0
 try{localStorage.removeItem(inviteKey);localStorage.setItem(key,JSON.stringify(s))}catch{}
 teacherOnly?go('教师'):openInvitation()
}
function save(){if(rehearsal)return;if(connectedStudent)pupilChanged();try{localStorage.setItem(key,JSON.stringify(s))}catch{localOK=false;msg('存储不可用，请导出本次记录')}}
function msg(t){$('#toast').innerText=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').innerText='',3100)}
function log(t){s.logs.push(new Date().toTimeString().slice(0,5)+'　'+t);save()}
function pop(title,body,keepMic=false){endVoice('',keepMic);dlg.innerHTML='<button class="close" onclick="dlg.close()">×</button><h2>'+title+'</h2>'+body;dlg.showModal()}
function enterDesk(){
 try{sessionStorage.setItem('alvin-in','1')}catch{} // 从教师端去小镇，不再过封面
 previewId=s.day||1
 teacherStep=s.assignedAt||s.complete||s.dialogue?.turn||s.clues?.length||s.proof?.length?1:0
 townArrive()
}
function go(p,view='home'){
 if(p!=='学生'&&(p!=='教师'||connectedStudent))return
 if(p==='学生'&&teacherOnly){location.href=townBase();return}
 if(p==='教师'&&page!=='教师')enterDesk()
 endVoice()
 cancelModel()
 dlg.close();clearTimeout(timer);$('#toast').textContent=''
 window.scrollTo(0,0);page=p;screen=view;draw()
}
function draw(){
if(screen==='invite'){invitation();return}
document.body.classList.remove('welcoming')
save()
$('header').innerHTML=`<div class="logo" onclick="go('学生')"><span class="brandIcon"><img src="assets/alvin.png" alt=""></span> <b class="brandName">Elvin</b></div><nav>${['学生','教师'].map((p,i)=>`<button class="${page===p?'active':''}" onclick="go('${p}')"><svg viewBox="0 0 24 24"><path d="${['M2 9L12 4 22 9 12 14Z M6 12v5q6 5 12 0v-5M22 9v7','M4 21V5h4V2h8v3h4v16ZM8 5v2h8V5M8 12h8M8 16h5'][i]}"/></svg>${p}端</button>`).join('')}${townHome()?`<a href="${esc(townHome())}">小镇</a>`:''}</nav><div class="tools">${modelButton()}${localOK?'':'<small>会话模式</small>'}<button onclick="options()" aria-label="演示设置">•••</button></div>`
main.className=page==='学生'&&screen==='home'?'home':'desk'
if(connectedStudent)$('header').innerHTML='<div class="logo" onclick="go(\'学生\')">Elvin</div><button class="seat-status" onclick="pupilStatus()"><b>'+esc(group.name)+'</b> <span id="syncStatus">'+esc(group.status)+'</span></button><div class="tools"><button onclick="diary()" aria-label="成长日记">'+icon('book')+'</button></div>'
if(page==='教师')unitTeacher();else if(screen==='home')home();else work()
}
function options(){pop('演示设置',`<button class="listbtn" onclick="modelPanel()">对话设置 <span>${liveModel.enabled?'DeepSeek 已连接':'连接 DeepSeek'} ›</span></button>
${canRecord||BrowserMic?`<button class="listbtn" onclick="voiceSettings()">听写方式 <span>${talkVoice.engine==='windows'?'本机听写':talkVoice.engine==='browser'?'浏览器听写':'未选择'} ›</span></button>`:''}
<p>本机学习记录可随时导出。录音和图片仅用于回看。</p>${teacherOnly?'':'<button class="listbtn" onclick="openInvitation()">重看艾文的邀请信 <span>›</span></button>'}<button onclick="download()">导出记录</button> <label class="btn">导入记录<input hidden type="file" accept=".json" onchange="restore(this)"></label><hr><button onclick="resetDemo()">重置演示</button>`)}
function download(){downloadData({...s,learner:learnerId(),trial:!!rehearsal},'Elvin.json')}
async function restore(el){try{let v=JSON.parse(await el.files[0].text());if(!!v.trial!==!!rehearsal)return msg('试教与正式记录分开，请选择对应的文件。');if(!sets[v.id]||!Number.isInteger(v.id)||!Number.isInteger(v.draft)||!sets[v.draft]||!Number.isInteger(v.stage)||v.stage<0||v.stage>4||!Number.isInteger(v.color)||!palette[v.color]||!['logs','tiles','proof','practice','history'].every(k=>Array.isArray(v[k]))||!v.wrong||!valid(v)||[v.cut,v.rotation,v.lesson].some(x=>x!=null&&!Number.isInteger(x)))throw Error();if(confirm('替换本机记录？')){s=v;previewId=0;teacherStep=0;go('学生')}}catch{msg('无法读取记录')}}
const phases=['找出对应的高','剪拼图形','计算面积','密铺广场','广场已建成']
function home(){
let done=s.stage===4
main.innerHTML=town(done)+`
<div class="name"><div class="sun">${icon('sun')}</div><div><b>Elvin小镇</b><small>五年级数学 · 多边形的面积</small></div></div>
<div class="shortcuts"><button onclick="book()">${icon('book')}知识手册</button><button onclick="challenge()">${icon('star')}挑战屋</button><button onclick="diary()">${icon('time')}成长日记</button></div>
<button class="motion" onclick="motionToggle()">${s.still?'▷　开启动画':'Ⅱ　暂停动画'}</button>`
mountAlvin(done)
}
function book(){if(s.day)return unitBook();pop('知识手册',`<h3>第六单元 · 多边形的面积</h3><p>教材 72–74 页　底与高</p>从对边向底作垂线。沿高剪拼，长方形的长对应底，宽对应高。平行四边形面积 = 底 × 高。<hr><p>教材 75–76 页　土地面积</p>1 公顷 = 10,000 平方米<br>1 平方千米 = 100 公顷<hr><p>自编拓展 · 有趣的密铺</p>铺满平面时不能重叠，也不能留缝。面积相同还要检查边界。<br><br><button onclick="quiz(3)">试试单位换算</button>`)}
function diary(){if(s.dialogue)return tutorDiary();if(s.day)return pop('成长日记','<h3>'+esc(s.title)+'</h3><p>'+(s.complete?'已提交讲解':'还在学习中')+' · 挑战 '+s.practice.length+' 项</p>'+records(s.logs)+evidence());pop('成长日记',`<p>${s.stage===4?'我们一起用 36 块地砖铺满了广场！':'下一步 · '+phases[s.stage]}</p>${records(s.logs)}${evidence()}<hr>挑战已完成 ${s.practice.length} 项`)}
function records(arr){return arr.length?arr.map(x=>'<p class="line">'+esc(x)+'</p>').join(''):'<p>还没有操作记录</p>'}
function figure(b,h,l,mode){
return `<svg class="geo" viewBox="0 0 520 290"><defs><pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" stroke="#d5e5e5" fill="none"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/>
<g stroke-width="3" stroke-linejoin="round"><path d="M148 65H468L348 225H148Z" fill="#a7ead9" stroke="#078577"/>
<path d="M28 225L148 65V225Z" fill="#ffd576" stroke="#de9033" class="${mode===2?'slide':''}" transform="translate(${mode===2?320:0} 0)"/>
${mode===0?'<path d="M28 225L148 65" stroke="#e1793b" stroke-width="5"/>':''}
<path d="M148 65V225" stroke="#067374" stroke-dasharray="6 5"/><path d="M148 210h15v15" fill="none" stroke="#067374"/></g>
<g font-size="18" font-weight="bold" fill="#164254"><text x="174" y="264">底 ${b} 米</text><text x="165" y="154">${mode===0?'B　':''}${h} 米</text>${mode===2?'':`<text x="26" y="119" fill="#af5220">${mode===0?'A ':''}${l} 米</text>`}</g></svg>`}
function work(){
if(s.day&&s.complete&&!s.dialogue)return previousLesson()
if(s.day||s.dialogue||s.stage===0)return teachScreen()
let [b,h,l]=sets[s.id],k=s.stage
main.innerHTML=`<div class="bar"><button onclick="go('学生')">‹　返回小镇</button><b>梦想广场　 /　 ${phases[k]}</b><button onclick="diary()">成长日记</button></div>
<div class="cols"><section><small>数学实验台</small><h2>${['哪条线段是这条底边上的高？','把平行四边形拼成长方形','算一算广场的面积','设计你的地砖图案','梦想广场 · 我的作品'][k]}</h2>
${k<3?figure(b,h,l,k===0?0:s.cut?2:1):tiles()}
<div class="actions">${[
`<button onclick="heightPick(0)">A　${l} 米</button><button onclick="heightPick(1)">B　${h} 米</button>`,
`<button onclick="cut()">${s.cut?'还原':'沿高剪开并平移'}</button>`+(s.cut?'<button class="primary" onclick="advance(2)">继续 →</button>':''),
'<form onsubmit="answer(event)"><input aria-label="面积" type="number" required step="any" min="0"> 平方米　<button class="primary">确认</button></form>',
s.count?'<button onclick="undo()">撤销</button><button onclick="repeatTiles()">重复铺排</button><button class="primary" onclick="finish()">验收广场</button>':'<form onsubmit="answer(event)"><input aria-label="地砖数" type="number" required min="1"> 块　<button class="primary">开始铺砖</button></form>',
'<button class="primary" onclick="go(\'学生\')">回小镇看看</button>'
][k]}</div><div id="feedback"></div></section>
<section class="talk"><div class="alvin">${bot(k===4)}<b>艾文</b></div><p>${['我用 '+b+' × '+l+' 算面积。斜边能当作高吗？请帮我选一选。','移动一块三角形，为什么总面积不变？长方形的宽原来是哪条线？','我知道该用哪两个数相乘了！你算出多少平方米？',s.count?'选一种配色，点格子摆出左上角的四块砖，再试试重复铺排。':'每块砖底 '+(b/6)+' 米，高 '+ (h/6)+' 米。铺满广场要多少块砖？','谢谢你！我们一起用 36 块砖铺出了没有缝隙的广场。'][k]}</p>
<button onclick="expert()">✦　求助专家</button> <button onclick="board()">✎　黑板</button> <label class="btn">照片<input type="file" accept="image/*" hidden onchange="photo(this)"></label><textarea id="words" placeholder="把你的思路讲给艾文听…" oninput="s.note=this.value;save()">${esc(s.note||'')}</textarea><button onclick="speak()">发送讲解</button><div id="reply">${s.response?.stage===k?esc(s.response.text):''}</div></section></div>`
}
function speak(){if(!s.note?.trim())return msg('请先写下你的思路');log('讲解 · '+s.note);s.note='';$('#words').value='';$('#reply').innerText=['怎样检查两条线是否垂直？','如果把三角形移回来呢？','面积单位为什么要用平方？','只看总面积就一定能铺满吗？','换个形状还可以密铺吗？'][s.stage];s.response={stage:s.stage,text:$('#reply').innerText};save()}
function advance(n){s.stage=n;log('进入 · '+phases[n]);draw()}
function cut(){s.cut=s.cut?0:1;log(s.cut?'沿高剪开并平移':'复原图形');draw()}
function feedback(t){$('#feedback').innerText=t}
function mistake(type,t){s.wrong[type]=true;log(t);feedback(t)}
function heightPick(ok){if(!ok)return mistake('height','选择了斜边 A。高要与底边垂直，再找一找。');log('选中垂直的高 B');advance(1)}
function answer(e){e.preventDefault();let v=+e.target.elements[0].value,[b,h]=sets[s.id],area=s.stage===2;log((area?'面积':'砖数')+'作答 '+v);if(v!==(area?b*h:36))return mistake(area?'area':'tile',area?'再看看长方形的长与宽。':'先算每一块砖的面积，再算块数。');if(area)advance(3);else{s.count=true;draw()}}
function expert(){let [b,h]=sets[s.id],help=[['看看直角标记。','哪条线与底成 90°？','B 与底边垂直，它是高。'],['试着把左侧的三角形向右移。','拼图移动时，没有剪掉或增加纸片。','剪拼前后面积相等，长与宽分别对应底和高。'],['回忆长方形面积公式。','底 10 米、高 4 米，面积是 40 平方米。',b+' × '+h+' = '+b*h+' 平方米。'],['先求每块砖的面积。','每行铺 6 块，可以铺几行？','沿底排 6 块，顺斜边排 6 行，一共 36 块。'],['检查边界。','每块砖都贴合吗？','没有空隙，没有重叠，就是一次成功的密铺。']][s.stage];pop('专家小屋',`<p>选择你需要的帮助</p>${['一点提示','换个角度','完整示范'].map((t,i)=>`<button onclick="hint(${i})">${t}</button> `).join('')}<p id="tip"></p>`);window.hint=i=>{log('求助专家 · '+phases[s.stage]+' · '+help[i]);$('#tip').innerText=help[i]}}

// Every grid position corresponds to a 2:1 parallelogram, skew 3/4.
function tileColor(i){return palette[s.color][s.tiles[i]===1?1:0]}
function tiles(){
 const edit=s.stage===3&&s.count
 const unit=sets[s.id][0]/6
 return `<div class="tilebox"><svg viewBox="0 0 400 176" class="geo"><g transform="matrix(44 0 -16.5 22 117 20)">
 ${rep(36,i=>`<rect x="${i%6}" y="${Math.floor(i/6)}" width="1" height="1" stroke="${edit&&[0,1,6,7].includes(i)?'#0d8f7d':'#fff'}" stroke-width="${edit&&[0,1,6,7].includes(i)?2:1}" vector-effect="non-scaling-stroke" fill="${s.tiles[i]==null?'#cfe6df':tileColor(i)}" ${edit?'class="tile" tabindex="0" role="button" aria-label="第'+(Math.floor(i/6)+1)+'行第'+(i%6+1)+'块" onclick="paint('+i+')" onkeydown="if(event.key===\'Enter\')paint('+i+')"':''}/>`)}</g></svg></div>
 <div class="center">${edit?palette.map(([c,d],i)=>`<button class="swatch ${s.color===i?'sel':''}" aria-label="配色${i+1}" onclick="s.color=${i};draw()" style="background:linear-gradient(115deg,${c} 50%,${d} 51%)"></button>`).join(''):''}
 <p>${edit?'已铺 '+s.tiles.filter(x=>x!=null).length+' / 36　·　再点一次换色':s.count?'36 块地砖 · '+sets[s.id][0]*sets[s.id][1]+' 平方米':'每块砖底 '+unit+' 米、高 '+unit/2+' 米'}</p></div>`
}
function snapshot(){s.undo=[...(s.undo||[]).slice(-20),Array.from(s.tiles)]}
function paint(i){snapshot();s.tiles[i]=s.tiles[i]==null?(i%2+Math.floor(i/6))%2:1-s.tiles[i];save();draw()}
function undo(){if(!s.undo?.length)return msg('还没有铺砖操作');s.tiles=s.undo.pop();draw()}
function repeatTiles(){if([0,1,6,7].some(i=>s.tiles[i]==null))return feedback('先填好左上角绿色框内的 4 块砖。')
 snapshot();s.tiles=Array.from({length:36},(_,i)=>s.tiles[i%2+(Math.floor(i/6)%2)*6]);log('把 2 × 2 的图案重复铺成 6 行');draw()}
function finish(){if(s.tiles.filter(x=>x!=null).length!==36)return feedback('还有空隙，请检查每一行。')
 if(s.day===19)return validateMosaic()
 if(s.dialogue){s.builtDate=new Date().toDateString();s.stage=4;s.undo=[];finishTalk();draw();return}
 log('验收通过 · 36 块地砖覆盖广场');s.builtDate=new Date().toDateString();s.undo=[];advance(4)
 pop('梦想广场建成啦！','<div class="celebrate">'+bot(true)+'</div><p>你教会我用底和高算面积，还帮我把地砖铺满了。快去看看你的设计吧！</p><button class="primary" onclick="go(\'学生\')">回到小镇</button>')}
function evidence(record=s){
 return (record.media||[]).map(o=>`<figure><img class="evidence" src="${esc(o.url)}" alt="讲解记录"><figcaption>${esc(o.label)}</figcaption></figure>`).join('')
}
function attach(canvas,label){
 if((s.media||[]).length>=5)return msg('本次任务最多保留 5 张图片')
 const url=canvas.toDataURL('image/jpeg',.76)
 ;(s.media??=[]).push({label:label+' · '+(unitCard()?.name||phases[s.stage]),url})
 log('提交'+label+' · '+(unitCard()?.name||phases[s.stage]));dlg.close();if(s.day)draw();msg('已保存到成长日记')
}
function board(){
 pop('讲给艾文听',`<p>${s.day?'画一画你的方法，让艾文看懂每一步。':'画出底和高，或者画一画剪拼前后有什么变化。'}</p><canvas width="840" height="480"></canvas><div class="row"><button id="wipe">重画</button><button class="primary" id="keep">发送黑板</button></div>`)
 const c=$('canvas'),ctx=c.getContext('2d')
 let pen=-1,ink=false
 function reset(){ctx.fillStyle='#154943';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#f8f4c1';ctx.lineWidth=5;ctx.lineCap='round';ink=false}
 reset()
 function point(e){const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}
 c.onpointerdown=e=>{pen=e.pointerId;c.setPointerCapture(pen);ctx.beginPath();ctx.moveTo(...point(e))}
 c.onpointermove=e=>{if(e.pointerId===pen){ink=true;ctx.lineTo(...point(e));ctx.stroke()}}
 c.onlostpointercapture=()=>pen=-1
 $('#wipe').onclick=reset;$('#keep').onclick=()=>ink?attach(c,'黑板') : msg('先画上你的思路吧')
}
async function photo(el){
 const f=el.files[0];if(!f)return
 try{const image=await createImageBitmap(f),scale=Math.min(1,900/Math.max(image.width,image.height)),c=document.createElement('canvas')
 c.width=image.width*scale;c.height=image.height*scale;c.getContext('2d').drawImage(image,0,0,c.width,c.height);image.close();attach(c,'照片')}
 catch{msg('无法打开这张图片，请试试 JPG 或 PNG 格式')}el.value=''
}
const questions=[
 ['十万个为什么','一块地的底保持不动，顶边水平滑动，高不变。面积会怎样？',['变大','不变','变小'],1,'底和高都没变，面积就没变。'],
 ['小小艾文','我没学过面积公式。请不用“底乘高”这几个字，教我怎样把这块地变成长方形。',[],0,'可以画一条垂直于底边的线，再把多出的三角形平移到另一侧。你的讲解已交给老师查看。'],
 ['艾文出错啦','边长 3 米的正方形和一块 1 米 × 9 米的长砖面积相等。整块砖不裁剪，能正好放进去吗？',['能','不能'],1,'总面积相同，形状仍不一定合适。砖的长边比正方形里最长的对角线还长。'],
 ['农田测算站','平行四边形农田底 300 米，高 200 米，面积是多少公顷？',['6 公顷','60 公顷','600 公顷'],0,'面积是 60,000 平方米。每 10,000 平方米是 1 公顷，所以一共 6 公顷。'],
 ['有趣的密铺','只用一种相同大小的正多边形，哪一种不能无缝铺满平面？',['正方形','正五边形','正六边形'],1,'正五边形每个内角是 108°。三个角合起来有空隙，四个角又会重叠。']]
function challenge(){if(s.day)return unitChallenges();pop('挑战屋','<p>选择一个小挑战，教我想明白背后的道理。</p>'+questions.slice(0,3).map(([t],i)=>`<button class="listbtn" onclick="quiz(${i})">${t}<span>${s.practice.includes(i)?'已尝试':'开始 ›'}</span></button>`).join(''))}
function quiz(i){
 const [title,q,choices,right,why]=questions[i]
 pop(title,`<p>${q}</p>${i===0?'<svg class="geo" viewBox="0 0 400 130"><polygon id="shear" fill="#a7ead9" stroke="#158d72" points="80,110 280,110 320,20 120,20"/><path d="M180 20v90" stroke="#15575d" stroke-dasharray="4 4"/></svg><input aria-label="平移顶边" type="range" min="-72" max="100" value="40" oninput="shearBy(+this.value)">':''}
 ${choices.length?choices.map((a,j)=>`<button onclick="respond(${j})">${a}</button> `).join(''):'<textarea id="explain" placeholder="用自己的方式讲给我听"></textarea><button onclick="respond(0)">发送讲解</button>'}<p id="answer"></p>`)
 window.respond=j=>{
 let response=choices[j]||$('#explain').value.trim();if(!response)return msg('先写一写吧')
 log(title+' · '+response)
 if(j===right){if(!s.practice.includes(i))s.practice.push(i);save();$('#answer').innerText=why}
 else {if(i===3)s.wrong.unit=true;else if(i===2||i===4)s.wrong.tile=true;save();$('#answer').innerText='再想想，试着换个角度看题目。'}
 }
}
function shearBy(dx){$('#shear').setAttribute('points','80,110 280,110 '+(280+dx)+',20 '+(80+dx)+',20')}


const checks=[
 ['底和高','平行四边形底 8 厘米，高 4 厘米，斜边 5 厘米。面积是多少平方厘米？','32','与底垂直的高是 4 厘米。8 × 4 = 32 平方厘米。','先确认孩子能否区分斜边与高。'],
 ['面积与剪拼','平行四边形沿高剪拼成了长 14 米、宽 5 米的长方形。原来面积是多少平方米？','70','剪拼没有增加或减少面积。14 × 5 = 70 平方米。','请孩子解释移动三角形后面积为什么不变。'],
 ['地砖铺排','长 10 米、宽 4 米的长方形走道，用 2 米 × 1 米的长方形地砖平铺，需要多少块？','20','每行排 5 块，排 4 行，共 20 块。','检查数量计算，再请孩子画出实际铺法。'],
 ['面积单位','0.03 平方千米相当于多少公顷？','3','1 平方千米等于 100 公顷，0.03 × 100 = 3。','检查面积单位换算。'],
 ['迁移应用','两块平行四边形花圃的底都是 10 米，高都是 6 米，倾斜程度不同。它们的面积相差多少平方米？','0','两块地都是 60 平方米。同底等高，面积相等。','换个情境，检查能否独立应用同底等高的规律。']]
function recommendedSquare(){return s.wrong.height?0:s.wrong.area?1:s.wrong.tile?2:s.wrong.unit?3:s.stage===4?4:0}
function report(rec=s){
 const proof=rec.proof||[],last=proof.at(-1)
 return `<h3>家庭任务 · ${rec.dialogue?esc(rec.title):unitCard(rec)?unitCard(rec).name+' · '+(rec.complete?'已提交讲解':rec.answered?'待讲解':'待作答'):phases[rec.stage]||'已归档'}</h3><div class="stats">${[['求助专家',rec.logs.filter(x=>x.includes('求助专家 ·')).length],['讲解与作品',rec.logs.filter(x=>/讲解 ·|提交黑板|提交照片/.test(x)).length],['挑战记录',rec.practice?.length||0]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
 ${last?'<h3>以往的课堂作答</h3>':''}
 ${proof.map(x=>proofLine(rec,x)).join('')}
   ${rec.dialogue?speechReport(rec):challengeReport(rec)}
 ${!rec.dialogue&&rec.explanation?'<p class="notice">孩子的讲解　'+esc(rec.explanation)+'</p>':''}
 <details ${rec.dialogue?'':'open'}><summary>过程回放 · ${rec.logs.length} 条</summary><div class="logs">${records(rec.logs)}</div></details>${evidence(rec)}`
}
let squareDraft
function editSquare(){
 const [b,h,l]=sets[squareDraft.id]
 pop('广场快速演示',`<label>任务名称<input class="title" maxlength="14" value="${esc(squareDraft.title)}" oninput="squareDraft.title=this.value"></label>
 <div class="taskpreview">${figure(b,h,l,0)}<p>请孩子用剪拼解释，为什么不能直接用斜边求面积。</p></div>
 <p>正确面积　${b} × ${h} = <b>${b*h} 平方米</b></p>
 <button onclick="changeTask()">换一组</button> <button class="primary" onclick="publish()">发布演示</button>`)
}
function materials(){pop('教材与课时资源','<p>离线版已预置五年级数学上册第六单元片段，保留上传入口，暂不解析新教材。</p><h3>教材 72–74 页 · 平行四边形的面积</h3>认识地块、选底和高、剪拼推导。<h3>教材 75–76 页 · 土地面积</h3>农田测算站提供公顷和平方千米换算练习。<h3>自编资源 · 课次 06–20</h3>三角形、梯形、组合图形、不规则面积估算、有趣的密铺和广场项目。<p>课次 01–05 根据所给片段改编。20 次任务按四周试排，可自由选择发布顺序。</p>')}
function archive(){pop('历史任务',s.history.length?s.history.map((r,i)=>`<button class="listbtn" onclick="old(${i})">${esc(r.title)} <span>${esc(r.date)} ›</span></button>`).join(''):'<p>重新发布任务时，这次的记录会保存在这里。</p>')}
function old(i){
 const r=s.history[i]
 if(r)pop('任务回放',(r.brief?'<p>今日委托　'+esc(r.brief)+'</p>':'')+report(r)+(r.teacherNote?'<p>教师复核　'+esc(r.teacherNote)+'</p>':''))
}
function changeTask(){squareDraft.id=(squareDraft.id+1)%sets.length;editSquare()}
function publish(){
 const title=squareDraft.title.trim(),id=squareDraft.id
 if(!title)return msg('请填写任务名称')
 if(!archiveActive())return
 roamReset();s={...fresh(),still:s.still,title,id,draft:id,history:s.history,learner:s.learner}
 log('教师发布 · '+title);go(teacherOnly?'教师':'学生');msg('已发布，学生端已同步')
}
if(teacherOnly){enterDesk();page='教师';screen='home'}
if(!connectedStudent)draw()
if(typeof startGroup==='function')startGroup()
if(!connectedStudent&&/^#(town|skill|report)(=|$)/.test(location.hash))openTown(location.hash)
else if(!connectedStudent&&location.hash==='#lessons'){history.replaceState(null,'',location.pathname);go('学生')}
if(liveModel.enabled&&location.hash==='#connected'){
 history.replaceState(null,'',location.pathname+(teacherOnly?'#town':''))
 if(townViews[deskBefore()])openTown('#'+deskBefore())
 msg('DeepSeek 已通过测试，艾文和专家可以对话了。')
}

function invitation(){
 document.body.classList.add('welcoming')
 $('header').innerHTML=`<div class="welcome-brand">Elvin小镇</div><div class="welcome-controls">${modelTag?modelButton():''}${townHome()?`<a class="town-link" href="${esc(townHome())}">去小镇</a>`:''}<button class="teacher-link" onclick="go('教师')">教师入口 ${icon('arrow')}</button></div>`
 main.className='welcome'
 const clouds=`<svg class="cloud-bank" viewBox="0 0 1600 260" preserveAspectRatio="none" aria-hidden="true">
 <path fill="#eefbfd" d="M0 15Q90-7 154 79Q253 26 336 143Q430 61 505 135Q613-11 780 116Q872 51 974 149Q1134 57 1215 127Q1326 9 1442 104Q1480 18 1600 20V260H0Z"/>
 <path fill="#fff" d="M0 71Q114 53 166 153Q295 76 365 202Q457 154 506 182Q563 106 655 126Q747 43 847 136Q953 91 1017 193Q1106 145 1197 197Q1261 133 1375 184Q1467 74 1600 99V260H0Z"/></svg>`
 const spark=`<svg viewBox="0 0 50 55" aria-hidden="true"><path d="M25 2Q26 23 47 27Q26 30 25 53Q22 31 3 27Q23 23 25 2Z" fill="#ffcc44" stroke="#fff9db" stroke-width="2"/></svg>`
 main.innerHTML=`<div class="sky-puff left-puff"></div><div class="sky-puff right-puff"></div>${clouds}
 <div class="invitation-wrap">
  <div class="island-view ${s.still?'still':''}" inert aria-hidden="true">
    ${town(s.stage===4).split('<button class="spot"')[0]}</div>
  </div>
  <article class="letter">
   <div class="tape" aria-hidden="true"></div>
   <div class="seal" aria-hidden="true">${icon('star')}</div>
   <div class="greeting">嗨，我是艾文！</div>
   <h1>你愿意当我的<br><strong>数学老师<svg viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 15Q113 -2 235 10" stroke="#ffcc4b" stroke-width="8" stroke-linecap="round" fill="none"/></svg></strong>吗？</h1>
   <p>我想和你一起建造这座小镇！</p>
   <p>${s.day?'我想学会量花圃、拼图形，最后铺好家门口的广场。你可以画给我看，也可以把你的办法讲给我听。':'咱们先从家门口的广场开始吧。铺满它要用多少块地砖呢？你可以画一画，也可以把你的办法讲给我听。'}</p>
   <button class="join" onclick="acceptInvite()">我来当老师 ${icon('arrow')}</button>
  </article>
  <div class="hero-alvin" aria-hidden="true">${bot(true)}<i>${spark}</i><i>${spark}</i></div>
 </div>`
}
