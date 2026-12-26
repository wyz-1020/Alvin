// Evidence levels describe this attempt. The model, Alvin's recap and expert replies
// cannot contribute a child's argument. A lack of help/corrections is not a penalty.
const dimensions=['知识理解','表达能力','反思纠错','知识迁移','AI 协作能力']
const evidenceLevels=['暂无证据','初步表现','需要进一步验证','证据充分']
// One original-problem concept and one transfer condition per unit lesson.
const lessonEvidence=[
 [/每排|逐行|每格|缺口|减去|扣掉/,/漏|重复|相加|补齐|减去|缺口/],
 [/垂直|直角|90度|最短距离/,/高.{0,6}(变小|变短|降低|减小|更低)/],
 [/沿高|长方形|宽.{0,5}高/,/底.{0,6}高.{0,8}(不变|没变)|平行线.{0,6}距离/],
 [/一万|10000|100×100/,/10行|十行|10×10|100个|一百个/],
 [/一百公顷|100公顷|一百万|1000000/,/50万|五十万|500000|1000000/],
 [/一半|平分|除以二|除以2|÷2/,/不重叠|纸.{0,4}没变|没有.{0,6}(空隙|缺口|增加)/],
 [/底.{0,8}高|平行|垂直/,/(两倍|2倍|翻倍).{0,12}(高|底)|(底|高).{0,12}(两倍|2倍|翻倍)/],
 [/(一半|平分|除以[二2]|÷2|分成两)/,/两底|两条底|上下底|上底|底边|底的和/],
 [/两底|上底|底之和|两倍|乘2|乘二|翻倍/,/减半|一半|二分之一|除以2/],
 [/缺口|减去|分成|扣掉|相加/,/6[×*乘]6.{0,12}4[×*乘]4|4[×*乘]4.{0,12}6[×*乘]6/],
 [/半格|凑成|两格|估算/,/偏大|多算|高估/],
 [/重叠|压住|空格|缝隙/,/共用|共边|边界|内部/],
 [/360|三百六十|一圈|周角/,/(6|六).{0,12}(3|三)/],
 [/两块|一组|成对|旋转/,/旋转|半圈|180度|中点/],
 [/平移|每组|每行|每列|重复/,/每组.{0,6}(1|一)|9组|九组/],
 [/高|垂直|剪拼/,/边界|试铺|斜角|底.{0,6}高/],
 [/三角形|梯形|相加|分开/,/减去|72[-−]18|剩下54/],
 [/每行|每块|长边|平铺/,/直角|斜角|贴合|裁剪|空隙/],
 [/每块|砖数|单价|总价/,/每组|9[×*乘]2|九组|9组/],
 [/倍|行数|列数|相乘/,/减去|144[-−]36|旧砖|原有/]
]
// Track what preceded the change separately from how well the child explained it.
function repairContext(r){
 const c=taskCard(r),events=r.dialogue?.events||[]
 let wrong=false,asked=false,expert=false,demo=false,attempt=false,route=''
 for(const e of events){
  if(e.role==='expert'){
   expert=true
   if(/完整示范/.test(e.text))demo=true
   continue
  }
  if(e.role==='alvin'&&wrong&&!['done','recap','supplement'].includes(e.key))asked=true
  if(e.role!=='kid'||['expertQuery','change','recheck','revise'].includes(e.key))continue
  const n=extractConclusion(c,e.text||'')
  if(n!=null&&n!==c.answer&&['open','result'].includes(e.key)){
   wrong=true;asked=false;route='';attempt=false
   continue
  }
  if(demo)attempt=true
  if(wrong&&n===c.answer){
   route=demo?'完整示范后改答':expert?'专家提示后改正':asked?'艾文追问后改正':'主动改正'
   wrong=false
  }
  if(!wrong&&!asked&&!expert&&!route&&n===c.answer&&/我原来|我刚才|我算错|改成|不对.{0,6}应该/.test(e.text))route='主动修正了说法'
 }
 if(route)return route
 if(demo&&!attempt)return '看过完整示范，尚未看到自己的解释'
 if(wrong)return '原答待核对，尚未看到改正'
 return ''
}
function assessEvidence(r){
 const c=taskCard(r),events=r.dialogue?.events||[]
 const rows=events.map((event,index)=>({event,index,text:String(event.text||'')}))
 const turns=rows.filter(x=>x.event.role==='kid'&&x.event.key!=='expertQuery')
 const change=x=>['change','recheck'].includes(x.event.key)
 const transfer=turns.filter(change),original=turns.filter(x=>!change(x))
 const [concept,extension]=lessonEvidence[c.id-1]
 const copy=x=>!!x&&x.text.length>10&&rows.some(y=>y.index<x.index&&y.event.role==='expert'&&normalLine(y.text).endsWith(normalLine(x.text)))
 const engaged=x=>x&&x.text.trim()&&!/^(我也?|我还是)?(不懂|不知道|不会|不确定|还不会|没听懂|看不懂|没想好|帮帮我)[了啊吗。？！]*$/.test(x.text.trim())&&!copy(x)
 const method=x=>engaged(x)&&concept.test(normalLine(x.text))&&x.text.length>=6
 const explain=x=>engaged(x)&&x.text.length>=9&&/(因为|所以|先|再|最后|拼|一半|分成|等于|减去|除以|垂直|每|如果|平移|还是|不变|没变|平均|一共|得到|只占|[×÷+＝=])/.test(x.text)
 const conclusion=x=>extractConclusion(c,x.text)
 const numbered=original.filter(x=>engaged(x)&&conclusion(x)!=null&&(['open','result'].includes(x.event.key)||conclusion(x)===c.answer))
 const result=numbered.at(-1),right=result&&conclusion(result)===c.answer
 const wrong=numbered.find(x=>conclusion(x)!==c.answer)
 const corrected=wrong&&numbered.find(x=>x.index>wrong.index&&conclusion(x)===c.answer)
 const idea=original.findLast(method),speech=original.findLast(explain)
 const move=transfer.at(-1)
 const sum=/((上底.{0,8}下底|两条底|两底|上下底|底边|底).{0,5}(和|加起来|相加).{0,8}(不变|没.{0,2}变|相同|一样|还是14|仍.{0,2}14)|一.{0,3}加.{0,7}一.{0,3}减)/
 const sameHeight=/高.{0,6}(不变|没.{0,2}变|还是3|仍.{0,2}3|相同|一样)/
 // 变式里最后一句对面积的判断。“我不同意面积不变”“面积会变大”都算会变，假设句不算
 const areaChanges=text=>{
  let last='',supposed=false
  for(const part of String(text).split(/[，。！？；,.!?;\s]+/)){
   const at=part.indexOf('面积'),condition=/如果|要是|假如|除非/.test(part),skip=condition||supposed
   supposed=condition
   if(at<0||skip)continue
   const tail=part.slice(at),differs=/不一样|不相等|不相同/.test(tail)
   const same=!differs&&/不变|没有?变|不会变|一样|相等|相同/.test(tail)
   if(!same&&!differs&&!/变[大小了]|增加|减少/.test(tail))continue
   const denied=/不同意|不赞成|不认为|不觉得|不相信|不可能|不是说/.test(part.slice(0,at))
   last=same!==denied?'same':'change'
  }
  return last==='change'
 }
 const misconception=x=>{
  if(!x||!engaged(x))return false
  const t=normalLine(x.text)
  if(c.id===8){
   if(change(x)&&areaChanges(x.text))return true
   if(/(不能说|并不是|不是只要|不能只看|不一定相等)/.test(t))return false
   if(sum.test(t)&&sameHeight.test(t)&&/面积.{0,4}(不变|没变|一样|相等)/.test(t)&&!/(任何|所有)梯形/.test(t))return false
   return /(只要|仅凭|只看|只需|光看).{0,4}高.{0,16}(一样|相等|相同|不变)|高.{0,5}(相等|一样|不变|相同).{0,6}(所有|任何|就一定|就都)|面积(会|就|要)?变[大小]|两底.{0,5}和变了/.test(t)
  }
  const trap=TEACH_PLANS[c.id-1][5]
  return !!(change(x)&&trap?.test(t)&&!/(不是|不会|不一定|不能|并非|没有|不需要)/.test(t))
 }
 const conflict=misconception(move)||misconception(original.at(-1))
 const grade=(level,note,ask,...sources)=>({level,label:evidenceLevels[level],note,ask,
  quotes:[...new Set(sources.filter(x=>x?.text))].map(x=>({turn:turns.indexOf(x)+1,text:x.text}))})
 const empty=(note,ask)=>grade(0,note,ask)
 const focus=c.id===8?'为什么拼成的大图面积要除以 2？':c.hint
 const understood=right&&idea&&(c.id!==8||original.some(x=>engaged(x)&&/两[个块座]|2个|拼成|一半.{0,4}舞台/.test(x.text)))
 const knowledge=conflict?grade(2,'讲解中出现了需要核对的数学理由。',c.id===8?'高相同但两底之和不同，面积还相等吗？':c.why,move||original.at(-1)):
  !original.length?empty('还没有收到原题讲解。',focus):
  result&&!right?grade(2,'最后识别到的原题数值与题库不一致。',focus,result):
  understood?grade(3,'说到了本课的关键做法，原题数值也相符。',focus,idea,result):
  right?grade(1,'数值与原题相符，还要听计算依据。',focus,result):
  idea?grade(1,'提到了关键做法，仍需核对完整推理。',focus,idea):
  grade(2,'现有文字不足以解释关键步骤。',focus,original.at(-1))
 const expressive=original.filter(explain)
 const expression=!turns.length?empty('还没有收到学生表达。',c.simple):
  speech?grade(expressive.length>1||/因为.{3,}所以|先.{3,}再/.test(speech.text)?3:1,'能用语言描述操作或数量关系，数学正确性另看知识理解。',c.simple,expressive[0],speech):
  grade(2,'只见简短回答、附件或示范原文，尚未看到自己的解释。',c.simple,turns[0])
 const revision=turns.findLast(x=>x.event.key==='revise'&&engaged(x))
 const route=repairContext(r)
 const reflection=wrong?corrected&&right?grade(method(corrected)&&explain(corrected)?3:1,method(corrected)&&explain(corrected)?'改正了数值，也说明了相关的数学关系。':'已经改对数值，还需要听听错因。','原来的答案算的是哪一部分？为什么要改？',wrong,corrected):
  grade(2,'记录了与原题不符的数值，尚未看到有效改答。',focus,wrong):
  route==='主动修正了说法'?grade(1,'在讲解中修正了原先的说法。','你发现原来哪一步不合适？',result):
  revision?grade(1,'在艾文试讲后主动补充了说明。','你补充的内容解决了哪个问题？',revision):
  empty('当前没有可比较的纠错过程。','假如艾文算成 '+c.wrong+' '+c.unit+'，你会怎样检查？')
 let transferLevel=0,reason='还没收到孩子对变式的回答。'
 if(move){
  const t=normalLine(move.text)
  const justified=c.id===8?sum.test(t)&&sameHeight.test(t)&&/面积.{0,4}(不变|没变|一样|相等)/.test(t):extension.test(t)&&explain(move)
  if(misconception(move)||!engaged(move)){transferLevel=2;reason='需要核实变式中的判断依据。'}
  else if(justified){transferLevel=3;reason=c.id===8?'同时说明了两底之和与高保持不变。':'结合了新条件和本课相关的理由。'}
  else{transferLevel=1;reason='回应了变式，还需核对变化的条件和理由。'}
 }
 const application=grade(transferLevel,reason,c.id===8?'如果只把上底加长 1 米，其他条件不动，面积会怎样？':c.why,move)
 const helper=rows.findLast(x=>x.event.role==='expert')
 const own=helper&&turns.find(x=>x.index>helper.index&&explain(x))
 const after=helper&&turns.find(x=>x.index>helper.index)
 const ask='先把提示收起来，换个例子讲给我听好吗？'
 const collaboration=!helper?empty('本课未记录到产品内求助，不据此推断独立程度。',ask):
  !after?empty('已查看帮助，尚无求助后的表达。',ask):
  own?grade(application.level===3&&move.index>helper.index&&method(own)?3:1,'求助后有新的解释，请结合原话核对是否消化了提示。',ask,own,move&&move.index>helper.index?move:null):
  grade(2,'求助后的文字还未显示新的解释。',ask,after)
 return [knowledge,expression,reflection,application,collaboration].map((item,i)=>({...item,name:dimensions[i]}))
}
function ratedEvidence(r,assessment){
 if(!assessment||assessment.kind!=='five'||assessment.ratings?.length!==5)return assessEvidence(r)
 const turns=evidenceFacts(r).turns
 return assessment.ratings.map((x,i)=>({
  name:dimensions[i],label:evidenceLevels[x.level],level:x.level,note:x.note,ask:x.ask||'可以再讲讲你的想法吗？',
  quotes:x.turns.map(t=>({turn:t,text:turns[t-1]?.text})).filter(q=>q.text)
 }))
}
function dimensionList(r,assessment){
 const route=repairContext(r)
 return '<div class="rubric"><h3>五维学习观察</h3><small>'+(assessment?'DeepSeek 五维评价 · 供教师复核':'本机规则观察')+' · 暂无证据不扣分</small>'+
  (route?'<p class="repair-track"><b>纠错过程</b>　'+esc(route)+'</p>':'')+
 ratedEvidence(r,assessment).map(item=>'<details><summary><b>'+item.name+'</b><span class="level l'+item.level+'">'+item.label+'</span></summary><p>'+esc(item.note)+'</p>'+
 item.quotes.map(q=>'<blockquote>第 '+q.turn+' 次　'+esc(q.text)+'</blockquote>').join('')+'<p><b>可以追问</b>　'+esc(item.ask)+'</p></details>').join('')+'</div>'
}
