// Run with Node from this folder. All assets stay local.
const fs=require('fs'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')
const scripts=['town.js','course.js','diagrams.js','unit.js','dialogue.js','teaching.js','teaching-tools.js','ink-weights.js','ink.js','model-chat.js','voice-capture.js','voice.js','verification.js','teacher.js','rubric.js','town-points.js','town-evidence.js','town-view.js','town-report.js','class-sync.js','app.js']
const {UNIT,weeks,unitDiagram}=Function(read('course.js')+'\n'+read('diagrams.js')+'\nreturn {UNIT,weeks,unitDiagram}')()
const write=(file,data)=>fs.writeFileSync(file,data,'utf8')
const pad=i=>String(i).padStart(2,'0')
const {verification,followupChecks}=require('./verification.js')
const extraChecks=[5*7-4,4,8*5,200*150/10000,3*100-80,14*6/2,8*5/2,16*5/2,36*2/(5+7),8*6-4*3/2,(8+6/2)*2,12-(12-3+1),360/60,48/2/4,(8/2)*(9/3),20*12*2,8*4/2+(4+6)*4/2,15/3*6,4*8*6,24*3*2]
assert.equal(followupChecks.length,UNIT.length)
const answers=[5*3-2,Math.sqrt(25-9),10*4,300*200/1e4,2*1e6/1e4,8*5/2,10*6/2,(4+10)*3/2,24*2/12,10*6-4*2,12+6/2,12-(12-1),360-3*108,5*3*2,6*6/4,12*6,6*2/2+12*2/2,72/(2*1),36*5,24*12/2]
const checks=[4*6-3,8,9*6,1e4/(50*25),400/100,12*3/2,9*4/2-9*4/2,(5+9)*4/2,40*2/16,9*7-3*2,18+8/2,10-(10-2),360/120,4*4*2,6*8/4,16*8,8*3/2+10*2/2,12*4/2,4*6*7,(5*3)*(4*3)]
assert.equal(UNIT.length,20)
const routes=UNIT.map(()=>new Set())
UNIT.forEach((c,i)=>{
 assert.equal(c.id,i+1)
 assert.equal(c.week,Math.ceil(c.id/5))
 assert.equal(c.answer,answers[i])
 assert.equal(c.result,checks[i])
 const extra=verification(c,1)
 assert.equal(extra.result,extraChecks[i])
 assert.ok(extra.check&&extra.check!==c.check&&extra.measure&&extra.review)
 assert.notEqual(c.answer,c.wrong)
 assert.ok(Object.values(c).every(v=>v!=null&&String(v).trim()!==''||Array.isArray(v)))
 for(const p of c.pre){
   assert.ok(p>0&&p<c.id)
   routes[p-1].add(c.id)
 }
 assert.ok(unitDiagram(c.id).includes('<path')||unitDiagram(c.id).includes('<rect'))
})
assert.ok(routes.slice(0,-1).every(x=>x.size))
const before=c=>c.pre.map(pad).join('、')||'起点'
const after=c=>[...routes[c.id-1]].map(pad).join('、')||'验收'
const source='所给《2026 秋新人教版数学五年级上册》PDF 为 11 页节选，印刷页 66–76。第 72–76 页涉及第六单元地块情境、底与高、剪拼、公顷和平方千米。课次 01–05 据此改编，06–11 为自编补充，12–15《有趣的密铺》和 16–20 月末项目均为自编。课次是建议的发布顺序，不代表教材官方课时或完整目录。'
const aims=[
 ['单元任务','请孩子当艾文的数学老师。每次先想一想、算一算，再用一句话、一张图或一段操作解释。每天约 5–10 分钟，挑战三选一，可不做。次日留 3 分钟换题验证。每周 5 次，教师可以跳课、调序或重发。'],
 ['小镇委托','给底 12 米、高 6 米、斜边 7.5 米的平行四边形广场铺砖。每块砖底 2 米、高 1 米、斜边 1.25 米，形状与广场相似且同向。两处花台在广场外，砖每块 5 元，不计损耗。'],
 ['阶段作品','第一周交带单位的测量图，第二周交拼图与分区草图，第三周交试铺样张，最后一周提交测量单、分区图、采购单、密铺图和扩建说明。模型、纸笔和网页作品都可用来讲解。'],
 ['参考验收','铺砖区 72 平方米，花台另占 6＋12＝18 平方米。沿底摆 6 块，顺斜边排 6 行，正好 36 块、180 元。底高各翻倍，按原规格需 144 块。原砖全部利用时再买 108 块。'],
 ['如何使用','教师端选择课次并发布。学生点击艾文头顶的气泡作答，可求助、画黑板或传图。课堂端用本课的变式独立作答。在发布下一课之前先验证，历史任务可以回放。单机演示只记录本浏览器。']
]
const protocol=[
 ['先留一个想法','先让孩子指出一条线、圈出一块图或写出第一次估计。允许求助，追问“哪一句帮到了你？你改了什么？”不要求孩子证明没有使用其他工具。'],
 ['分清证据','只有数值时，记“还需解释”。能指图说出依据时，记“能解释本题”。换题后能独立选择方法并说明理由时，记“能迁移”。证据冲突先复问，不给孩子贴标签。'],
 ['课堂决策','错值相同也可能出于不同原因。先抽两份思路请学生对比。多人混淆同一关系时先用实物复演，再发变式。个别计算错误请学生代回或估算。数值正确但讲不清时让学生换图再讲。'],
 ['证据边界','网页只自动核对数值，保留提交、提示层级、讲解、作品和课堂作答。老师结合讲解与当面表现判断。家庭求助次数、小镇建设进度和是否答对均不能单独证明掌握。']
]
const lab=[
 ['目标与材料','用“没有空隙、内部不重叠、能继续延展”描述平面密铺。准备方格纸、两色笔、剪刀、等大的三角形纸片、正多边形样片。下一页可多印几份，提前剪好。'],
 ['0–5 分钟 · 找漏洞','展示第 12 课插图。问“12 块砖和 12 个格，为什么还有空白？”请一人移砖、一人解释。同桌指出一处共边和一处重叠，区分二者。'],
 ['5–13 分钟 · 围住一个点','试摆正三角形、正方形、正五边形、正六边形。给出每角 60°、90°、108°、120°。填写“图形、角数、合计、能否继续铺”。先试摆，再把角度当作解释工具。'],
 ['13–20 分钟 · 检查边界','正三角形 6 个角、正方形 4 个角、正六边形 3 个角可围满一点。正五边形 3 个角余 36°，4 个角超 72°。限定全等正五边形整边相接。局部凑满 360° 后还要向外试铺。'],
 ['20–28 分钟 · 让三角砖排队','给每组两张全等的不规则三角纸片。把一张绕共用边中点转 180°，拼成平行四边形。描边，沿两边方向分别平移，至少铺两行。请同伴找出最初的一组。'],
 ['28–36 分钟 · 设计广场','给 2 × 2 的四格样片涂两色，完整复制到 6 × 6 图上。圈出重复单元，画两根平移箭头。相互检查是否盖满、是否重叠、花纹是否重复。能算出 36 块还要说明边界如何对齐。'],
 ['36–40 分钟 · 离堂验证','独立回答“同一组花纹铺满 6 行 8 列，需要几组、几块？”参考 3 × 4＝12 组，共 48 块。若只答 12，请圈一组并说清计数单位。'],
 ['分层与回访','需要帮助的学生先用 2 × 4 小网格。提前完成的学生尝试不同的四格配色并预测各色砖数。第 12–15 课可在本活动前后分日发布，第 19 课再到网页完成铺砖。']
]
const logbook=[
 ['测量单','广场的底 ______ 米，对应的高 ______ 米。铺砖面积 ______ 平方米。请在草图标出直角。为什么不用斜边？'],
 ['分区图','三角花台 ______ 平方米，梯形花台 ______ 平方米。用另一种颜色画出花台，并说明要不要从广场面积里减去。'],
 ['采购单','每块 ______ 平方米。每行 ______ 块，共 ______ 行，合计 ______ 块。每块 5 元，预算 ______ 元。'],
 ['验收记录','圈出一组四格图案，标出平移方向。请同伴指出两块共边的砖，说明有没有空隙或重叠。'],
 ['回顾与迁移','我最初以为 ____________________，后来用 ____________________ 检查。若底和高都翻倍，需要 ______ 块砖。请在背面画出理由。']
]
const pack={title:'Elvin小镇 · 多边形的面积与有趣的密铺',version:1,source,weeks,aims,protocol,lab,logbook,lessons:UNIT}
write('Alvin-course.json',JSON.stringify(pack,null,2))
const items=c=>[
 ['教学目标',c.goal],['艾文来问',c.ask],['今日任务',c.task],['参考解法',(c.id===11?'约 ':'')+c.answer+' '+c.unit+'。'+c.solution],
 ['艾文出错啦','“我得到 '+c.wrong+' '+c.unit+'，可以吗？”可能的想法是'+c.misconception],
 ['专家分层','① '+c.hint+' ② '+c.example+' ③ 完整示范见参考解法。'],
 ['十万个为什么',c.why+' '+c.reasoning],['小小艾文',c.simple],['观察讲解',c.evidence],
 ['次日换题',c.check],['验证与追问',(c.id===11?'约 ':'')+c.result+' '+c.measure+'。'+c.review],['小镇作品',c.project]
]
const groups=(start,end)=>UNIT.slice(start-1,end)
const maprows=UNIT.map(c=>[pad(c.id)+' '+c.name,before(c),after(c),c.project])
const errors=UNIT.map(c=>[pad(c.id)+' · '+c.wrong+' '+c.unit,c.misconception,c.hint])
const maphead=['课次与节点','先修','接续','建设用途'],errhead=['可能的答数','待核实的想法','先问一句']
const list=rows=>rows.map(([a,b])=>'**'+a+'**　'+b).join('\n\n')
const table=(head,rows)=>[head,head.map(()=> '---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n')
let md='# '+pack.title+'\n\n'+source+'\n\n## 一个月的委托\n\n'+list(aims)+'\n\n## 学习证据怎么读\n\n'+list(protocol)+'\n\n## 单元知识图谱\n\n'+table(maphead,maprows)+'\n\n## 典型错误与追问\n\n'+table(errhead,errors)+'\n\n## 有趣的密铺 · 40 分钟教学设计\n\n'+list(lab)+'\n\n## 广场建设记录单\n\n'+list(logbook)
for(const c of UNIT)md+='\n\n## '+pad(c.id)+'　'+c.name+'\n\n第 '+c.week+' 周 · '+c.place+' · '+c.source+' · 先修 '+before(c)+'\n\n'+list(items(c))
write('Alvin-guide.md',md+'\n')
const pages=[]
const sheet=(category,title,body)=>pages.push('<article><header>Elvin小镇　　·　　'+category+'<span>五年级数学　　'+pad(pages.length+1)+'</span></header><h1>'+title+'</h1>'+body+'</article>')
const section=(rows)=>rows.map(([h,t])=>'<div class="line"><b>'+h+'</b><div>'+t+'</div></div>').join('')
const matrix=(head,rows)=>'<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
sheet('教师用书','多边形的面积与有趣的密铺','<div class="intro">'+source+'</div>'+section(aims)+'<h2>阅读顺序</h2>02　知识图谱　　03–04　错误与追问　　05　学习证据　　06　密铺活动<br>07　可剪教具　　08　项目记录单　　09–28　逐课备课卡')
sheet('从测量到建设','单元知识图谱','<p>数字对应任务编号。先修列给出准备知识，接续列指向用到这些知识的后续任务。</p>'+matrix(maphead,maprows))
for(let w=0;w<2;w++)sheet('典型错误库','看到这个答数，可以怎么问？','<p>第 '+(w*2+1)+'–'+(w*2+2)+' 周　·　先让学生指图或复述，再核实是否有表中的想法。</p>'+matrix(errhead,errors.slice(w*10,w*10+10))+'<h2>追问之后</h2>请孩子换一种说法，或者用别的数字试一次。把新的解释与第一次回答放在一起看。')
sheet('教师观察记录','孩子是怎样想明白的？',section(protocol)+'<h2>一次学习的记录</h2><p>姓名 ____________　日期 ____________　课次 ______　观察者 ____________</p>'+['第一次想法与原话','哪一次提示或操作改变了想法','讲解中能看见的依据','课堂变式表现和下一步'].map(x=>'<p>'+x+'</p><hr><hr>').join(''))
sheet('自编活动课　/　40 分钟','有趣的密铺',section(lab))
const poly=(count,x,y,len)=>'<polygon points="'+Array.from({length:count},(_,i)=>{const a=(2*i+1)*Math.PI/count,r=len/(2*Math.sin(Math.PI/count));return (x+r*Math.sin(a))+','+(y+r*Math.cos(a))}).join(' ')+'"/>'
sheet('学生材料　/　按需复印','沿实线剪下，试一试能怎样拼','<p>先把同一种图形的角围住一点，看看有空隙还是有重叠。换一种形状，再向外多拼一排。</p><svg viewBox="0 0 620 630" fill="none" stroke="#30595c" stroke-width="1.5">'+[3,4,5,6].map((n,j)=>Array.from({length:[6,4,4,4][j]},(_,i)=>poly(n,72+i*(j?154:95),55+j*125,j===3?65:77)).join('')).join('')+Array.from({length:4},(_,i)=>'<path d="M'+(6+i*154)+' 617l28 -95 109 95Z"/>').join('')+'</svg><h2>我的发现</h2><p>我用 __________ 形，拿 ______ 个角围住一点，共 ______ 度。</p><p>两张相同的三角形可以拼成 __________ 形。我把其中一张 ____________________ 。</p>')
sheet('学生材料　/　项目记录单','请验收我和艾文的梦想广场','<p>小老师 ____________　　同伴 ____________　　日期 ______________</p><div class="intro">平行四边形广场底 12 米、高 6 米、斜边 7.5 米。外侧三角花台底 6 米、高 2 米，梯形花台两底 4 米和 8 米、高 2 米，两座花台互不重叠。地砖与广场相似且同向，底 2 米、高 1 米，每块 5 元。</div>'+section(logbook.slice(0,3))+'<svg viewBox="0 0 550 210" fill="none" stroke="#467374" stroke-width="1"><g transform="matrix(48 0 -18 24 185 25)">'+Array.from({length:36},(_,i)=>'<rect x="'+i%6+'" y="'+Math.floor(i/6)+'" width="1" height="1" vector-effect="non-scaling-stroke"/>').join('')+'</g></svg>'+section(logbook.slice(3)))
for(const c of UNIT)sheet('第 '+c.week+' 周　/　'+weeks[c.week-1],pad(c.id)+'　'+c.name,'<p class="tag">'+c.place+'　·　'+c.source+'　·　先修 '+before(c)+'</p><div class="intro">'+c.goal+'</div><div class="task">'+unitDiagram(c.id)+'<div><b>艾文来问</b><p>'+c.ask+'</p>'+c.task+'</div></div>'+section(items(c).slice(3)))
write('Alvin-guide.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Elvin小镇 · 五年级数学教学资源</title><style>'+
 '@page{size:A4;margin:0}*{box-sizing:border-box}body{background:#f0f6f4;margin:0;color:#203e42;font:15px/1.65 "Microsoft YaHei",sans-serif}article{width:210mm;min-height:296mm;padding:15mm 16mm;margin:16px auto;background:white;break-after:page}article:last-child{break-after:auto}header,span,b,.tag{color:#087565}header{border-bottom:2px solid #198571;padding:0 0 12px;font-weight:bold;font-size:14px}span{float:right}h1{font-size:28px;margin:16px 0 12px}h2{font-size:20px;margin:20px 0 6px}p{margin:7px 0 12px}.intro{background:#edf8f2;padding:14px;border-left:4px solid #148771;margin:14px 0}.line{display:grid;grid-template-columns:120px 1fr;gap:10px;border-bottom:1px solid #dae6e3;padding:10px 0}.task{display:grid;grid-template-columns:48% 1fr;align-items:center;gap:16px;margin:16px 0}table{border-collapse:collapse;font-size:13px;line-height:1.38;width:100%}td,th{border:1px solid #c6dcd4;text-align:left;padding:4px 6px}th{background:#dff5eb}td:first-child{width:21%;color:#0a6b61}td:nth-child(2),td:nth-child(3){min-width:68px}svg{width:100%;display:block}hr{border:0;border-top:1px solid #c4dcd4;margin-top:22px}@media print{body{background:white;print-color-adjust:exact}article{margin:0;min-height:0}}@media screen and (max-width:800px){article{width:auto;padding:18px;min-height:0}.task{display:block}.line{grid-template-columns:1fr}td,th{padding:3px}td:nth-child(2),td:nth-child(3){min-width:0}}'+
'</style><body>'+pages.join('')+'</body></html>')
console.log(UNIT.length+' lessons, 60 numeric checks, '+pages.length+' printable sheets, all prerequisites verified')
const pupil=UNIT.map(c=>`<article>
 <header>Elvin小镇　　·　　第 ${c.week} 周　${weeks[c.week-1]}<span>小老师 ____________　日期 ____________</span></header>
 <h1>${pad(c.id)}　${c.name}</h1>
 <div class="intro"><b>艾文想问你　</b>${c.ask}</div>
 <div class="task">${c.id===19?unitDiagram(18).replace('#ffda82','#fbfdfb'):unitDiagram(c.id)}<div>${c.task}<p><b>我算出　</b> _________ ${c.unit}</p></div></div>
 <h2>画一画，讲给艾文听</h2>
 <p>${c.id===19?'请在上图设计双色的四格图案，把它重复铺满。':''}${c.simple}</p>
 <div class="space"></div>
 <p><b>我用过的帮助</b>　□ 先自己试　□ 看提示　□ 看例子　□ 看完整示范　□ 其他 ________</p>
 <p>我用什么办法检查了自己的想法？有修改的地方吗？</p><hr>
 <div class="detach">教师请沿虚线剪下，留到课堂再发</div>
 <header>独立验证　/　${pad(c.id)}　${c.name}<span>姓名 ____________　日期 ____________</span></header>
 <p class="problem">${c.check}</p><p>我的答案　_________ ${c.measure}　　请用图或算式说明理由。</p>
 <div class="proofspace"></div>
 </article>`).join('')
const base=read('Alvin-guide.html').split('<body>')[0].replace('五年级数学教学资源','小老师任务单').replace('</style>',
 'article{padding:11mm 16mm}h1{margin:9px 0}h2{margin:5px 0;font-size:17px}.intro{margin:7px 0;padding:10px}.task{height:164px;margin:5px 0}.task svg{max-height:158px}header{padding-bottom:8px}p{margin:5px 0}.space,.proofspace{height:143px;border:1px solid #bcd8cf;border-radius:8px}hr{height:20px;border:0;border-bottom:1px solid #bcd8cf;margin:0}.detach{margin:22px 0 14px;border-top:1.5px dashed #6d8985;text-align:center;padding-top:3px;font-size:12px;color:#526963}.problem{font-size:17px;font-weight:bold;margin-top:8px}.proofspace{height:114px;margin-top:10px} @media screen and (max-width:800px){article{padding:16px}.task{height:auto}} </style>')
write('Alvin-student.html',base+'<body>'+pupil+'</body></html>')
if(process.argv.includes('--guide'))process.exit(0)
const asset=n=>'data:image/png;base64,'+fs.readFileSync('assets/'+n+'.png').toString('base64')
const assets=Object.fromEntries(['motion-bg','alvin','puzzle','happy'].map(n=>[n,asset(n)]))
for(let i=1;i<=25;i++)assets['walk'+i]=asset('walk/'+String(i).padStart(2,'0'))
const app=read('app.js').replace('src="assets/alvin.png"','src="${images.alvin}"')
const town=read('town.js').replace(/function stepSources\(\)\{[\s\S]*?\n\}/,"function stepSources(){return Array.from({length:25},(_,i)=>images['walk'+(i+1)])}").replace('src="assets/motion-bg.png"','src="${images[\'motion-bg\']}"').replace('"assets/\'+(mood?', '"\'+images[mood?').replace("'alvin')+'.png", "'alvin']+'")
if((app+town).includes('assets/'))throw Error('asset paths left')
const html=read('index.html').replace('<link rel="stylesheet" href="teaching.css">','').replace('<link rel="stylesheet" href="unit.css">','').replace(/<link rel=.*?>/,()=>'<style>'+read('style.css')+'\n'+read('unit.css')+'\n'+read('teaching.css')+'</style>').replace(/<script src=.*/,()=>'<script>const images='+JSON.stringify(assets)+';<\/script>\n<script>'+[town,read('course.js'),...scripts.slice(2,-1).map(read)].join('\n')+'<\/script>\n<script>'+app+'<\/script>')
fs.writeFileSync('Alvin-Unit.html',html);console.log(html.length)
