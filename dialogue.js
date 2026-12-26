// One teaching plan per lesson. Cues select questions, never a mastery grade.
// [cue, focus, first probe, deeper probe, check the tempting answer, transfer misconception]
const TEACH_PLANS = [
 [/缺|减|去掉|少了|逐行|一行|分行|每排|第.{0,2}排|5[+＋]5|15[−－-]2/, '格子怎么数',
 '底下那一排和上面的一样长吗？你是怎样把三排合起来的？',
 '要是我把缺口也补齐了，算完还要做哪一步？',
 '我数满了三排，可右下角那两格也要种草吗？你帮我重新数一数。'],
 [/垂直|直角|90|最短/, '直角在哪里',
 '你会把直角尺的两条边分别贴在哪里？',
 '斜边也连着上下两条边。为什么量它和量高会不一样？',
 '这条邻边和底围成直角了吗？我该把尺子往哪个方向放？', /不变|变大|更大/],
 [/移|搬|不重|没有增|不多|不变|不漏|没变/, '剪拼前后',
 '剪下的三角形放在哪儿，才能刚好变成长方形？',
 '移动以后，长和宽分别来自原图的哪两条线段？',
 '要是按斜边算，拼好的长方形的宽也得和斜边一样长。是这样吗？', /会变大|会变小/],
 [/10000|一万|万平方|100[×*乘]100/, '一公顷有多大',
 '边长 100 米的正方形就是 1 公顷。用平方米说，怎么求它的面积？',
 '从平方米换到公顷，数字会变大还是变小？为什么？',
 '100 米只量了一个方向。求一整块正方形地，还要量哪个方向？', /^(?:10|十)个?$/],
 [/100公顷|一百公顷|1000000|百万|10行|十行|两个方向/, '一平方千米里的方格',
 '大正方形一边排 10 格，要把整个正方形排满，该怎么数？',
 '如果每格都是 1 公顷，为什么要把一行的格数再乘一次？',
 '我只数了最上面一行。你能把下面几行也算进去吗？', /前者大|后者大|更大/],
 [/两[面个块张]|2[面个块张]|一半|一分为二|平分|全等/, '两面旗和一面旗',
 '我把两面旗拼起来，底乘高算出的是哪一部分？',
 '如果两面旗大小不同，还能直接把总面积平分吗？为什么？',
 '这块布里藏着几面一样的旗？我只要一面，该怎么办？', /会变大|会变小/],
 [/平行|不变|一样|相同|没变|垂直/, '旗尖的位置',
 '旗尖挪动后，哪条线的长度决定高？',
 '旗尖跑到了底边外面，怎样量它到底边所在直线的距离？',
 '底乘高能做两面相同的旗。我只要一面，下一步怎么算？', /四倍|4倍|不变/],
 [/两[个块座]|2个|拼成|平分|一半|翻转|倒过来|旋转/, '两个梯形的拼法',
 '把两个一样的梯形拼起来，拼成的大图的底从哪里来？',
 '我把两条底都加进去了，为什么最后还要除以 2？',
 '我算出来的可能是拼好后的整块地。里面有几个一样的舞台？', /变大|变小|增加|减少/],
 [/翻倍|两[个座块]|[×*乘]2|[×*乘]以?二|48|两倍|平均/, '倒推花台的高',
 '拼成大图时，原来一个花台的面积要先怎么变？',
 '如果把你算出的高放回去，怎么算一遍就知道它对不对？',
 '你用的是一个花台的面积，还是两个拼起来的面积？再试试。', /加倍|两倍|不变/],
 [/减|去掉|扣|挖|分成|分开|切开|[−－-]/, '拐角的缺口',
 '右上角不在花园里。你会把哪一块的面积拿掉？',
 '如果让我拿剪刀把花园分成上下两块，分界线要画在哪儿？',
 '把外框全部种上花，会不会连右上角也算进去了？缺口有多大？'],
 [/半|凑|两格|合成|0\.5|[÷/]2/, '零头怎样合并',
 '水边的零头都接近半格，你会把几个零头凑成一格？',
 '我能在结果前写“正好”吗？为什么？',
 '弯弯的水边只占了格子的一部分。要把这些格子全算满吗？', /偏小|少算/],
 [/重[叠复]|叠|盖了两|压|空[格位白]|一格两/, '叠在一起的砖',
 '如果我拿走叠在上面的砖，地面会露出一个新格子吗？',
 '你能只搬动一块砖，就让每个位置都铺好吗？',
 '我们一格一格看。叠了两块的地方，盖住了几个不同的位置？', /^(算|算重叠|是重叠)$/],
 [/差|剩|减|360|一圈|空隙/, '围住一个点',
 '三个角合起来占了多少度？我要找的是占了的部分，还是没占的部分？',
 '再来一个完整的正五边形，为什么就会挤到别的砖上？',
 '把三个角合起来后还有个小缺口。要从一圈的度数里去掉多少度？'],
 [/每组|两块|一对|一组|[×*乘]2|[×*乘]二|转半圈/, '组数和块数',
 '拼成一个平行四边形，要拿几块三角砖？',
 '两块三角砖怎样转一转，就能让它们的边贴在一起？',
 '我数出的是组数。拆开每一组以后，砖的块数会怎样变？', /^(不行|不能|不可以)/],
 [/横|纵|方向|列|3[×*乘]3|三[排行]|[÷/]4/, '横向和纵向',
 '把左上角四格圈成一组，往右有几组？往下又有几组？',
 '一组占了四块砖。怎么用组数检查整面墙刚好铺满？',
 '我们刚刚只数了最上面两行。下面还能再排几层这样的图案？', /^(3|三)块?$/],
 [/垂直|直角|宽|与底|对应的高|剪开|剪拼|平移|90度/, '广场的高',
 '我觉得斜边也能当高。你能指着图告诉我，哪儿必须有直角吗？',
 '剪下一角放到右边，为什么面积不变？拼好以后哪条线变成宽？',
 '我也拿斜边乘了底。沿高剪开试试看，拼成长方形后，宽还等于斜边吗？'],
 [/相加|加起来|合计|分别|外[侧面]|不重叠|[+]12|6[＋+]12/, '两座花台',
 '三角形和梯形各占多大？你会把哪两个数合在一起？',
 '两个花台都在广场外。采购地砖时，我要减掉它们的面积吗？',
 '两种花台如果都用两块拼成大图，怎样才能分别取回原来的一块？'],
 [/每块|一块|每行|[÷/]2|6[×*乘]6|六行|6行|整除/, '砖数与铺法',
 '一块砖能盖住多少平方米？知道这个数后，你怎么算块数？',
 '块数算好了，还要怎样排列，才能让四条边都对齐？',
 '地有这么多平方米，砖就一定是同一个数吗？一块砖能盖多大？', /^(能|可以|够|能铺满)$/],
 [/每块|单价|[×*乘]5|[×*乘]五|六行|6行|每行/, '每行和总价',
 '一行有几块砖？付完这一行的钱，还要付几行？',
 '换个颜色会改变总价吗？你是从哪条信息看出来的？',
 '这笔钱能买一行还是六行？把每一行的费用合起来看看。', /^(9|九)块?$/],
 [/四倍|4倍|两个方向|都翻|12[×*乘]12|4个|四个|288/, '两个方向的变化',
 '底翻倍后每行要几块？高也翻倍后又要铺几行？',
 '你能在扩建后的图里圈出几个旧广场吗？怎么排的？',
 '我刚才只把每一行加长了。行数也变多以后，总块数还只翻一倍吗？']
]

function taskCard(r=s){
 if(r.day)return unitCard(r)
 const [b,h,l]=sets[r.id]
 return {...UNIT[15],name:r.title,answer:b*h,wrong:b*l,
   task:'梦想广场是一块平行四边形的地。底 '+b+' 米，高 '+h+' 米，斜边 '+l+' 米。要铺多大面积？',
   ask:'我用斜边乘底算出 '+(b*l)+' 平方米。小老师，你会怎么量？',
   solution:'沿高剪下三角形，平移到右边，长方形的长是 '+b+' 米，宽是 '+h+' 米。没有丢掉纸片，面积还是 '+b+' × '+h+'＝'+(b*h)+' 平方米。',
   project:'用 36 块砖给小镇铺好广场。'}
}
function openQuestion(c){
 return c.ask+' 先把你的办法讲给我听吧。'
}
function makeLesson(c){
 return {mode:'talk',events:[{role:'alvin',key:'open',text:openQuestion(c)}],used:[],pending:[],turn:0}
}
function pushSpeech(d,role,key,text,fields={}){
 d.events.push({role,key,text,at:new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),...fields})
}
function latestAsk(d){return d.events.findLast(x=>x.role==='alvin')}
function normalLine(t){
 return t.normalize('NFKC').replace(/[\s。！!，,？?]/g,'').replace(/平方公尺/g,'平方米')
}
// Interpret common spoken quantities for routing only. Keep the child's transcript unchanged.
function spokenAmount(line){
 return line.replace(/[零〇一二两三四五六七八九十百千万]+(?:点[零〇一二三四五六七八九]+)?(?=平方|厘米|分米|千米|米|公顷|块|度|元|个|格|$)/g,raw=>{
  const digits='零一二三四五六七八九'
  const [num,decimal]=raw.replaceAll('两','二').replaceAll('〇','零').split('点')
  let amount=0,pending=0,total=0
  if(!/[十百千万]/.test(num))total=Number([...num].map(c=>digits.indexOf(c)).join(''))
  else for(const char of num){
   if(char==='万'){total+=(amount+pending)*10000;amount=pending=0}
   else if('十百千'.includes(char)){amount+=(pending||1)*({十:10,百:100,千:1000})[char];pending=0}
   else pending=digits.indexOf(char)
  }
  return String(total+amount+pending)+(decimal?'.'+[...decimal].map(c=>digits.indexOf(c)).join(''):'')
 })
}
function extractConclusion(c,input){
 // Use only explicit conclusions. Intermediate quantities and quotes are not graded.
 const line=spokenAmount(normalLine(input)).replace(/(不是|不能用|不该是|不能算|不对|错的是)\d+(?:\.\d+)?/g,'')
 const unit='(?:'+c.unit+'|m²|m2|㎡|°)?'
 const end=new RegExp('(?:^|[=]|等于|算出|结果是|应该是|答案是|一共|合计|需要|只要|面积是|面积为|所以是|还剩|要用|总共|是|得|有|约)(?:约|大约)?(\\d+(?:\\.\\d+)?)'+unit+'(?:左右|呀|吧|啦|了|呢|的|才对|就够了)?$','i')
 const match=line.match(end)
 if(match)return Number(match[1])
 if(new RegExp('(^|[^0-9.])'+c.answer+'(?:'+c.unit+'|[。！])').test(line))return c.answer
 return null
}
function shortReply(line){
 return /^(嗯+|好[的吧]?|对[的呀]?|是[的呀]?|就这样|是啊|明白了|知道了|ok|没错|可以|不对|是的|下一步|继续|随便|哈哈+|[.。?？!！…]+)$/i.test(line)
}
function bareNumber(c,line){
 return new RegExp('^(?:答案是?|结果是?|应该是|我觉得是|我算出|等于|约|是|有|还剩|一共|答)?[0-9.一二三四五六七八九十百千万零两]+(?:'+c.unit+'|m2|°)?(?:吧|了|呀)?$','i').test(line)
}
// Each short first-person retelling is shown only after the child teaches and replies.
// The utterances are authored for this unit. They are not inferred assessments.
const STARTERS=[
 '我想一排一排地数，第一排','我先把直角尺的一条边放在','我想把左边的三角形','我先算出这块地有多少','我把大正方形分成',
 '我想先拼两面旗，因为','旗尖动了，可是','如果再拿一个一样的梯形，我会','把两个花台拼起来，面积就','我打算从这个缺口',
 '我会把不满一格的地方','我先找一找叠起来的砖，然后','围住一个点要凑成','我把两块三角砖当成','我先看一组图案占了',
 '我想先找一条和底','我会把两个花台分开算，先算','我想先算一块砖能盖住','我先算一行要花','我想分别看看每行的块数和'
]
function changedQuestion(c){
 return c.id===20?'假如旧砖都能接着用，我们该怎样算还要买几块？':c.why
}
function alvinSummary(c,d){
 const words=normalLine(d.events.filter(x=>x.role==='kid').map(x=>x.text).join(' '))
 switch(c.id){
 case 1:return /减|缺口|15[-−]2/.test(words)?
 '我先把花圃补成 3 排，每排 5 格。再拿掉缺口的 2 格，15－2＝13，要买 13 平方米草皮。':
 '我从上往下数，5 格、5 格、3 格，一共 13 格。每格 1 平方米，所以要买 13 平方米草皮。'
 case 2:return '我把直角尺贴着底边量，量到对边是 4 米。5 米那条边是斜的，不能当这条底边上的高。'
 case 3:return '我把左边的三角形平移到右边，没有丢掉纸片。长方形的长是原来的底，宽是原来的高，所以面积是 10 × 4＝40 平方米。'
 case 4:return '我先用底乘高，得到 60000 平方米。每 10000 平方米是 1 公顷，所以这块农田有 6 公顷。'
 case 5:return '我画了一个边长 1 千米的大正方形，里面能排 10 行，每行 10 个 1 公顷的小方格。所以 2 平方千米就是 200 公顷。'
 case 6:return '我把两面一样的旗拼在一起，8 × 5＝40 平方分米。两面一样大，所以一面是 20 平方分米。'
 case 7:return '旗尖沿着平行线滑动，底还是 10 分米，高还是 6 分米。所以用布量没变，10 × 6 ÷ 2＝30 平方分米。'
 case 8:return '我把两个一样的梯形拼成平行四边形，底是 4＋10＝14 米，高还是 3 米。14 × 3＝42 平方米，这是两个舞台的面积！一个舞台要除以 2，得 21 平方米。'
 case 9:return '我把两个花台拼起来，面积共 48 平方米，底是 4＋8＝12 米。所以高是 48 ÷ 12＝4 米。'
 case 10:return /分成|分割|上下/.test(words)?
 '我把花园横着分开。下面是 10 × 4，上面是 6 × 2，合起来是 52 平方米。':
 '我先补回缺角，外框有 10 × 6＝60 平方米，再去掉 4 × 2＝8 平方米的缺角，还剩 52 平方米。'
 case 11:return '我把 6 个差不多半格的零头凑成约 3 格。加上 12 个整格，池塘约有 15 平方米。'
 case 12:return '两块砖叠在一起只盖住一格。12 块实际只盖了 11 格，还有 1 格空着。把上面那块移过去就好了。'
 case 13:return '三个角一共是 108° × 3＝324°，还差 360°－324°＝36°。再放一整块就会叠起来。'
 case 14:return '我先数出 5 × 3＝15 组，每组有两块三角砖，所以要 30 块。'
 case 15:return '我用四格做一组，横着能摆 3 组，竖着也能摆 3 组。3 × 3＝9，一共要 9 组。'
 case 16:return c.solution
 case 17:return '我算出三角花台占 6 平方米，梯形花台占 12 平方米，合起来是 18 平方米。它们都在广场外，广场上照样铺 72 平方米。'
 case 18:return '一块砖盖 2 平方米，72 ÷ 2＝36 块。砖和广场形状一样、方向一致，每行 6 块，排 6 行，仓库里还有 4 块多的。'
 case 19:return '两种颜色的砖都是 5 元一块。6 行，每行 6 块，共 36 块，所以要付 36 × 5＝180 元。'
 case 20:return '我刚才只想着每行要多一倍，其实行数也翻倍了！现在每行 12 块、铺 12 行，共要 144 块，是原来的 4 倍。'
 }
}

function recap(d,c){
 d.mode='recap'
 const extension=d.used.includes('change')?'\n再想想刚才的新问题。'+c.reasoning:''
 pushSpeech(d,'alvin','recap','轮到我讲啦！'+alvinSummary(c,d)+extension+'\n小老师，我讲清楚了吗？')
}
function nextQuestion(r,c,text,files){
 const d=r.dialogue,prev=latestAsk(d),key=prev.key
 const [cue,topic,how,deeper,fix,trap]=TEACH_PLANS[c.id-1]
 const line=normalLine(text),numeral=bareNumber(c,line)
 const repeated=key!=='result'&&line&&d.events.some(x=>x.role==='kid'&&normalLine(x.text)===line)
 const change=key==='change'||key==='recheck'
 const value=change||d.mode==='revise'?null:extractConclusion(c,text)
 // A number in a reply about an intermediate step may count objects, not the original answer.
 const conclusion=['open','result'].includes(key)||value===c.answer?value:null
 const ask=(name,q)=>pushSpeech(d,'alvin',name,q)
 const probe=(name,q)=>{
  if(!d.used.includes(name))d.used.push(name)
  ask(name,q)
 }
 d.turn++
 pushSpeech(d,'kid',key,text,{files,turn:d.turn})
 if(d.mode==='revise'){
  if(!files.length&&(shortReply(line)||line.length<2))return ask('revise','能说出要改的那一步吗？也可以画给我看。')
  d.mode='recap'
  return ask('supplement','我把你的补充记在这一步旁边了。我们再对照原图，看看还需要改哪里。')
 }
 const stalled=!files.length&&(!line||line===normalLine(STARTERS[c.id-1])||/^[a-z.?!]+$/i.test(line)||/^(?:我也?|还是|真的|我还是)?(?:不[会懂]|不知道|没听懂|忘了|看不懂|不清楚|想不出|不确定|帮帮我|给提示|求助)(?:啊|呀|了|怎么办)?$/.test(line)||shortReply(line)||repeated)
 if(stalled){
  d.stuck=(d.stuck||0)+1
  const small=change?('把新条件和原题比一比。'+(d.stuck%2?changedQuestion(c):'你觉得哪一个量变了？')):d.stuck%2?c.hint:c.simple
  return ask(key,(repeated?'我记得这句。换个说法试试。':'咱们先想一小步。')+small+(d.stuck>=2?' 还没想好，可以请专家举个例子。':''))
 }
 d.stuck=0
 if(!files.length&&d.events.some(e=>e.role==='expert'&&normalLine(e.text).endsWith(line)&&line.length>12)){
  return ask(key,'这句和刚才的示范很像。你能指着图，用自己的话教我其中一步吗？')
 }
 if(conclusion!=null){
  d.result=conclusion
  ;(r.responses??=[]).push(conclusion)
 }
 if(key==='open'||key==='result'){
  if(conclusion!=null&&conclusion!==c.answer){
   if(!r.day&&conclusion===c.wrong)r.wrong.height=true
   if(!d.used.includes('repair'))return probe('repair',conclusion===c.wrong?fix:'我记下了 '+conclusion+' '+c.unit+'。能带我核对一步吗？'+c.hint)
   return ask('result','咱们可以请专家做个示范，再对照着算一次。或者让我先试着讲。')
  }
 }
 if(!files.length&&numeral&&['detail','explain','recheck'].includes(key)){
  d.stuck=1
  if(change)return ask('recheck','我还不知道理由。你可以画图，或者用“因为……”把判断讲给我听。')
  return ask('explain','只有数字我还学不会。你能画一步、说一句或写出算式吗？'+c.simple)
 }
 if(key==='result'){
  if(conclusion===c.answer||files.length||!numeral)return recap(d,c)
  return ask('result','我还没记清最后的数。你可以把算式写下来，或让我先试着讲。')
 }
 if(change){
  if(key==='change'&&trap?.test(line)&&!/(不是|不会|不一定|不能说|不等于)/.test(line)){
   return ask('recheck','咱们再试一次。'+changedQuestion(c)+' 能用图或一个例子检查一下吗？')
  }
  if(!files.length&&(numeral||/^(变|不变|不会|能|不能|一样|不一样|偏大|偏小|变大|变小|不需要|不算|不可以)$/.test(line))&&key==='change')
   return ask('recheck','你是怎么判断的？请把刚才的变化画一画，或者告诉我理由。')
  if(d.result===c.answer)return recap(d,c)
  return ask('result','回到最开始的题，最后我该记下多少'+c.unit+'？你也可以把算式讲给我听。')
 }
 if(key==='open'){
  if(numeral&&!files.length)return probe('how','我记住了这个数，可我还不会算。'+how)
  if(!text&&files.length)return probe('how','我收到了你的'+files.map(f=>f.kind).join('和')+'。'+how)
  if(cue.test(line)){
   const phrase=text.split(/[，。！？,;；\n]/).find(part=>cue.test(normalLine(part))&&part.trim().length<=24)
   return probe('deeper',(phrase?'你说“'+phrase.trim()+'”。':'关于“'+topic+'”，我还有个问题。')+deeper)
  }
  return probe('how',how)
 }
 if(!files.length&&numeral){
  return probe('detail','这个数从哪儿来？'+(key==='how'?deeper:how))
 }
 if(key==='repair'&&!d.used.includes('how')&&!cue.test(line))return probe('how',how)
 if(!d.used.includes('change'))return probe('change','那我接着问一个问题。'+changedQuestion(c))
 return recap(d,c)
}
function dialogueState(r){
 const d=r.dialogue
 if(r.complete)return d?'已确认复述':'已交讲解'
 if(!d?.turn)return '等小老师开讲'
 return {talk:'艾文正在追问',recap:'待孩子核对复述',revise:'正在补充讲解',tiles:'正在铺砖',count:'正在核对砖数'}[d.mode]||'教学中'
}
