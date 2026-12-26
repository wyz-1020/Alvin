'use strict'
// A round advances only after an accepted answer. AI cannot overrule a known conflict.
const {lesson,number}=require('./school-tutor.cjs')
const {townReason}=require('./town-evidence.js')
const {soundMath}=require('./town-service.cjs')
const reason=require('./school-reason.cjs')
const concepts={
 'garden.fence':/门.*(不围|空|不用|减|去掉|扣)|扣.*门|减.*门|三边|两条长|位置.*不变|门.*(一样|不变)/,
 'garden.path':/(每排|一排|一行|一列|每行|行列|每列|排数).*(行|列|排|乘|块|铺)|单位.*(一样|统一|不同)|都.*(厘米|米)|面积.*(除|块)/,
 'garden.lawn':/垂直|直角|斜边.{0,5}(不是|不能当|不等于|不算|不垂直)|[5五]米?(是|这条边是)?斜边|剪.{0,15}拼|平移.*(变|宽)|高.*宽|宽.*高|两条平行线.*距离/,
 'garden.flowerbed':/两(个|块|份).*三角形|拼.*平行四边形|一半|每平.*(乘|株|种)|面积.*(株|种)/,
 'garden.pond':/两.*梯形|拼.*平行四边形|一半|同高|高.*(一样|相同|不变)/,
 'garden.pavilion':/(剪|分|割|切|两块).*(图形|长方形|三角形|梯形|重叠|没有|没变|不变)|不重不漏|面积.*(不变|一样)/,
 'garden.sea':/(面积|占地).*(扣|去|减|单位|平方|株)|减.*(用|占|花坛)|株数.*(面积|单位|数量)/,
 'puzzle.lawn':/平移|没.*(少|多|变|丢|重叠)|不重不漏|面积.*(相同|一样|不变)|底.*长.*高.*宽|长.*底.*宽.*高/,
 'puzzle.flowerbed':/(两|2).*(三角形|份|块|倍)|三角形.*一半|底.*高.*(除|÷|一半)/,
 'puzzle.pond':/两底.*和|上底.*下底.*(加|和|拼)|底.*(相加|合起来)|两.*梯形.*(拼|半)|一半/,
 'farm.wheat':/(公顷|平方米).*(万|10000|单位|大小|大|小)|(万|10000).*(公顷|平方米)|单位.*(变大|更大)/,
 'farm.orchard':/(每棵|一棵|每一棵).*(面积|占|除)|面积.*(分|除|多少个)|两.*梯形|一半/,
 'sky.deck':/两.*(梯形|份|块|倍)|高.*(一样|相同|不变)|一半|面积.*(乘|加倍)/,
 'sky.rocket':/三角形.*(一半|除|减)|一半.*三角形|减.*(一个|一份|尖顶)|一半|两.*三角/,
 'bay.shade':/垂直|直角|斜边.*(不是|不能|不等于)|底.*高.*(一样|不变)|面积.*(不变|一样)/,
 'bay.sail':/一半|两.*(帆|三角形|倍|拼)|面积.*(乘|加倍)|底.*高.*(不变|相同)/,
 'tiling.shapes':/有缝|留.*缝|空隙|重叠|拼不满|围不满|360|三百六十|一周|[1一]08|一百零八/,
 'tiling.floor':/两.*(三角|拼)|长方形.*(两|2|一半)|三角形.*一半|一半.*长方形/
}
const changeHints={
 round:'墙那一边还要装围栏吗？在三条边里还有哪里要空出来？',
 unit:'先让长度单位一样，再看每一排有几块、一共几排。若问公顷，先想一公顷合多少平方米。',
 para:'把原来的面积公式倒过来想。已知哪两个量，要找的量是哪一个？',
 tri:'把两块一样的三角形拼起来，拼成的面积和一块比有怎样的关系？',
 trap:'把梯形复制一块，拼好后底是原来哪两条边的和？',
 mix:'用不同的颜色标出每一块。哪些要合起来，哪些要扣掉？',
 tile:'看清问的是围住一个点的角的个数，还是覆盖一块地的砖数。先找出一个完整的单位。'
}
function scaffold(t,round,n,why){
 const l=lesson(t)
 if(why==='unit')return '我有点分不清了，这里要算的是长度、面积，还是数量？能带上正确的单位再说一遍吗？'
 if(why==='explain')return '这个数我记下了，但还不会自己算。你能补一句用什么算式、为什么这么算吗？'
 if(why==='math')return '我把算式两边算了一遍，好像对不上。能检查一下计算，再教我一次吗？'
 if(t.key==='garden.lawn'){
  if(round===3)return ['停车位给的是面积和底，要求高。我应该用乘法还是除法？请算出高再说说理由。','想想底乘高等于面积。你算出的高乘 2.5，能回到 15 平方米吗？','把高看成方框，2.5 × □ ＝ 15，方框里应该填多少米？'][Math.min(n,2)]
  if(round===2)return ['看看图里的虚线和斜边。哪一条和底成直角，为什么要选它？','把左边的小三角形移到右边，长方形的宽对应原图的哪一条线？','试着补全这句话，“不用斜边，是因为高必须和底……”'][Math.min(n,2)]
  return ['我想先检查一下，4 米和 5 米哪一个是底边对应的高？用它再算一次好吗？','沿虚线剪拼成长方形，长和宽各是多少？把面积也算一算吧。','先找图上的直角，再用底乘对应的高。算出了多少平方米？'][Math.min(n,2)]
 }
 if(round===3)return [changeHints[t.point], '把你算出的结果放回新题，能对上原来的条件吗？','先说清楚你要求的量，再把数字代进算式。也可以点“求助 AI”。'][Math.min(n,2)]
 const tips=[l.hint,l.probe,l.deeper]
 return (n?'我们拆成小步试试。':'我还有点没明白。')+tips[Math.min(n,2)]+(round===1&&t.answer!=null?'再算算结果是多少？':'')
}
const normalize=s=>s.normalize('NFKC').replace(/\s/g,'').replace(/[。！!，,；;]+$/,'')
function probe(t,round,answer,previous=[],context={}){
 const w=normalize(answer),l=lesson(t),quiz=round===3
 if(quiz&&context.quiz)l.quiz=context.quiz
 const expected=quiz?l.quiz.answer:t.answer,unit=quiz?l.quiz.unit:t.unit
 const again=(why,hard=false)=>round===2?reason.explain(t,answer,previous,{...context,block:why}):
  {pass:false,hard,reason:why,text:quiz&&l.quiz.correct&&why!=='unit'&&why!=='math'?l.quiz.hint:scaffold(t,round,previous.length,why)}
 const pass=()=>({pass:true,reason:'ok',text:''})
 if(!w||/不太?清楚|不太?知道|不太?明白|不太?确定|没听懂|说不清|讲不清|不懂|随便|瞎猜|猜的|蒙的|不会(算|做|说|讲|解|了|啊|呀|呢|$)|忘了|不知道怎么|跳过|直接通过|不想回答/.test(w))return again('unsure',true)
 if(/^\W*$/.test(w.replace(/[\u3400-\u9fff]/g,'x'))||/^(?:好|是|对|嗯|懂了|我会了|就是这样|没问题|明白了|学会了|可以|随便写|不知道)+$/.test(w))return again('missing',true)
 if(/[=]/.test(w)&&!soundMath(w))return again('math',true)
 const wrongSlope=/底(边)?(直接)?乘[以上]?(另一条边|斜边)|斜边(就)?是高|斜边(也)?可以当高|[5五]米(就是|是)高/.test(w)&&!/(不能|不该|不是|错|不可以|不应该|刚才|原来|之前)/.test(w)
 if(t.point==='para'&&!quiz&&wrongSlope)return again('wrong',true)
 if(round===2)return reason.explain(t,answer,previous,context)
 if(expected==null){
  if(/^[\d.零一二三四五六七八九十百千万两点]+(平方厘米|平方米|米|厘米|块|棵|个|株|公顷)?$/.test(w))return again('missing',true)
  if(/(不用|不需要|不用再|不应该)(除以?二|除以?2|取一半)|高不需要垂直|高与底平行|高和底平行|剪拼后面积变(大|小)/.test(w))return again('wrong',true)
  return concepts[t.key]?.test(w)||townReason(t,w)?pass():again('concept')
 }
 if(typeof expected==='string'){
  const good=/正五边形/.test(w)&&!/(不是正五边形|正五边形(能|可以|可)密铺|正五边形没有缝)/.test(w)
  if(good&&!/正方形|正六边形|等边三角形/.test(w))return pass()
  return again('shape',!good)
 }
 const stated=number(w.replace(/(所以|应该|我觉得|算出|得出|答案|结果|最后|等于)(是|为)?/g,'等于'))
 const unitMatch=w.match(/(?:[\d零一二三四五六七八九十百千万两])((?:平方)?(?:厘米|分米|米)|公顷|块|株|棵|个)$/)
 if(unitMatch&&unit&&unitMatch[1]!==unit&&stated!==null)return again('unit',true)
 if(stated!==null&&stated!==expected)return again('wrong',true)
 if(quiz&&l.quiz.correct){
  if(/斜边(就是|是|可以当)高|[5五]米(就是|是)高|高(是|为)[5五]米/.test(w))return again('wrong',true)
  const both=previous.filter(p=>p.reason==='explain').map(p=>p.words).concat(answer).join('，')
  const n=stated??number(normalize(previous.filter(p=>p.reason==='explain').at(-1)?.words||''))
  if(n!==expected||!/(斜边|[5五]米).{0,7}(不是高|不是对应|不能|不垂直|不对|斜边)|[3三]米.{0,7}(高|垂直)|高.{0,6}[3三]米|[5五]是斜边|要用对应的高/.test(both)||
    !/([8八](乘以?|[×*])[3三]|[3三](乘以?|[×*])[8八]|底乘高)/.test(normalize(both)))return again('explain',true)
  return pass()
 }
 const method=/[×÷+*/−–-]|乘|除|减|相加|平分|一半|分成|每排|每行|两块|拼|几份/.test(w)
 if(stated===null){
  if(method&&previous.at(-1)?.reason==='explain'&&number(previous.at(-1).words)===expected&&
   (townReason(t,w)||matchesOperation(t,w,quiz)))return pass()
  return again('missing')
 }
 if(quiz&&!method)return pass()
 if(quiz&&t.key==='garden.lawn'&&/面积乘|底除以面积|[十1][五5]乘|2\.5[÷/]15/.test(w)&&!/不是|不能|不应该/.test(w))return again('wrong',true)
 if(quiz&&!matchesOperation(t,w,true))return again('method')
 return pass()
}
function matchesOperation(t,w,quiz){
 const method=quiz?lesson(t).quiz.method:t.solution
 return [ [/乘|[×*]/,/×/], [/除|÷|平分|一半|\//,/÷/], [/减|扣|去掉|[−-]/,/[−-]/], [/加|合起来|[+＋]/,/[+＋]/] ].some(([said,needed])=>said.test(w)&&needed.test(method))
}
module.exports={probe,scaffold}
