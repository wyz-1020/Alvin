// Shared by the teacher view and the local assessment service.
const townKey=x=>x.place+'.'+x.task
const townEscape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const townValue=e=>e.value==null?'':townEscape(e.value)+(e.unit?' '+townEscape(e.unit):'')
// 同一道题的记录，加上几个常用的结论
function townTrail(d,key){
 const list=d.records.filter(e=>townKey(e)===key),of=t=>list.filter(e=>e.type===t)
 const tries=[...of('first'),...of('revise')].sort((a,b)=>a.at-b.at),last=tries.at(-1)
 return {list,tries,last,first:of('first')[0],hints:of('hint'),reasons:of('reason'),quiz:of('quiz'),
  wrong:tries.find(e=>!e.ok),fixed:tries.find((e,i)=>e.ok&&tries.slice(0,i).some(x=>!x.ok))}
}
function townSteps(d,key){
 const steps=[]
 for(const e of townTrail(d,key).list){
  if(e.type==='first'||e.type==='quiz')steps.push({type:e.type,value:e.value,words:e.words,unit:e.unit,at:e.at})
  if(e.type==='hint')steps.push({type:'hint'})
  if(e.type==='revise')steps.push({type:'revise',value:e.value,words:'',unit:e.unit,at:e.at})
  if(e.type==='reason'){
   const prior=steps.at(-1)
   if(prior?.type==='revise'&&prior.at===e.at)prior.words=e.words
   else steps.push({type:'reason',value:null,words:e.words,unit:'',at:e.at})
  }
 }
 return steps
}
function townBrief(t,x){
 if(!x.list.length)return t.done?'已修好，没有过程记录':'还没开始'
 if(t.place==='puzzle')return x.reasons.length?'拼好了，讲了发现':'拼好了'
 return [x.first?'先写 '+townValue(x.first):'',
  x.tries.length>1?'改了 '+(x.tries.length-1)+' 次':x.first?.ok?'一次做对':'',
  x.hints.length?'看了 '+x.hints.length+' 条提示':'没有求助',
  t.quiz&&t.done?x.quiz.length?x.quiz[0].ok?'小题一次做对':x.quiz.some(e=>e.ok)?'小题第 '+(x.quiz.findIndex(e=>e.ok)+1)+' 次做对':'小题还没做对':'小题还没做':''].filter(Boolean).join('，')
}

const townQuote=e=>({text:[e.value==null?'':'<i>写的数</i>'+townValue(e),e.words?'<i>原话</i>“'+townEscape(e.words)+'”':''].filter(Boolean).join('　')})
// Conservative local cues. A lone answer, an unrelated formula or a guess needs teacher review.
function townReason(t,text){
 const w=text.replaceAll('＝','=').replace(/乘以?|[xX*]/g,'×').replace(/除以?|[/]/g,'÷')
 if(/乱猜|瞎猜|随便|猜的|不知道|不会算|不清楚|抄的|蒙的|不懂/.test(w))return false
 const half=/一半|取半|平分|÷[2二两]|[乘×]0\.5/.test(w)
 const product=/底.*×.*高|高.*×.*底|[底高].*[高底].*相乘|底和高的积|[底高].*[高底].*相×/.test(w)
 const raw=t.key||t.place+'.'+t.task
 switch(raw){
  case 'garden.fence':return /一圈|周长|四条边|两长两宽|40|四十/.test(w)&&/扣|减|去掉|不用围|不围|[−-]/.test(w)&&/门|2|二|两/.test(w)
  case 'garden.path':return /排|行|列|每平方米|每平方|厘米|平方厘米/.test(w)&&/×|÷|共|铺|换算/.test(w)
  case 'garden.lawn':case 'bay.shade':return product||/剪|平移|拼/.test(w)&&/长方形/.test(w)&&/底|高|长和宽/.test(w)
  case 'garden.flowerbed':return half&&/每平方|9|九|株/.test(w)&&/底|高|三角形|5×4/.test(w)
  case 'garden.pond':return half&&(/上底.*下底|两底|两个底|2[+＋加]4/.test(w)||/分.*三角形/.test(w))
  case 'garden.pavilion':case 'sky.rocket':return /三角形|梯形/.test(w)&&/长方形|两个|两块/.test(w)&&/加|合|分|拼|[+＋]/.test(w)
  case 'garden.sea':return /总|花园|全部|96|九十六/.test(w)&&/减|扣|去掉|[−-]/.test(w)
  case 'puzzle.lawn':return /长方形|平移|剪拼/.test(w)&&/不变|没变|一样|底.*高|长.*宽/.test(w)
  case 'puzzle.flowerbed':case 'puzzle.pond':return half&&/拼|两个|两块|两份/.test(w)
  case 'farm.wheat':return /万|10000/.test(w)&&/公顷|平方米/.test(w)
  case 'farm.orchard':return /÷|每棵/.test(w)&&/梯形|面积|800|八百/.test(w)
  case 'sky.deck':case 'bay.sail':return /×[二2]|两倍|加倍|双倍/.test(w)&&/÷|底|高/.test(w)
  case 'tiling.shapes':return /五边形|108|一百零八/.test(w)&&/空隙|有缝|留.*缝|围不|拼不|360|三百六十|重叠/.test(w)
  case 'tiling.floor':return /厘米|长方形|两块|两个/.test(w)&&/拼|每排|一排|×|÷/.test(w)
  default:return false
 }
}
// 没有 DeepSeek 时的五维观察，只看记录里有没有依据
function townObserve(t,x){
 const said=[...x.tries.map(e=>({...e,words:e.type==='first'?e.words:x.reasons.find(r=>r.at===e.at)?.words||''})),...x.reasons.filter(r=>!x.tries.some(e=>e.at===r.at))].sort((a,b)=>a.at-b.at)
 const key=w=>t.words.some(k=>w.includes(k.replace(/\s/g,'')))||/[×÷+−\-*/=乘除加减]/.test(w)
 const flat=e=>String(e.words||'').replace(/\s/g,'')
 const why=e=>flat(e).length>=4&&townReason(t,flat(e))
 const quote=townQuote
 const row=(level,note,ask,...from)=>({level,note,ask,quotes:from.filter(Boolean).map(quote)})
 const good=said.filter(e=>e.ok!==false&&why(e)),spoken=said.filter(e=>flat(e)),last=said.at(-1),right=x.last?.ok
 const ask='你能指着图，再讲一遍为什么这样算吗？',fixed=said.find(e=>x.fixed&&e.at===x.fixed.at),before=x.fixed&&said.filter(e=>e.at<x.fixed.at&&e.ok===false).at(-1)
 const helped=x.hints.length&&said.filter(e=>e.at>x.hints[0].at)
 const quizLast=x.quiz.at(-1)
 return [
  !said.length?row(0,'还没有写过想法。',ask):
   t.answer!=null&&!right?row(2,'最后写的数和答案不一样。',t.hints[0]||ask,last):
   good.length?row(3,t.answer==null?'说到了图形之间的关系。':'结果正确，也说到了关键的数量关系。',ask,good.at(-1)):
   row(1,t.answer==null?'写了发现，关系还可以说得更清楚。':'结果正确，理由还可以再问一问。',ask,last),
  !spoken.length?row(0,'还没有写过文字。','先做什么，再做什么？'):
   spoken.filter(why).length>1||spoken.some(e=>why(e)&&flat(e).length>=16)?row(3,'能用自己的话说出做法和理由。','换一种说法，讲给没做过的同学听听？',spoken.find(why)):
   spoken.some(why)?row(1,'说出了一部分理由。','先做什么，再做什么？',spoken.find(why)):
   row(2,'写得比较短，还看不出想法。','先做什么，再做什么？',spoken[0]),
  !x.wrong?row(0,t.answer==null?'这一处没有对错可比较。':'一次做对，没有改的过程。',t.mistakes[0]?'如果有人写 '+t.mistakes[0].value+(t.unit?' '+t.unit:'')+'，你觉得他是怎么想的？':ask):
   !x.fixed?row(2,'写错以后还没有改对。',t.hints[0]||ask,said.find(e=>e.ok===false)):
   why(fixed||{})&&/原来|错|刚才|之前|漏|忘|不该|不能|多算|少算|当成|应该改/.test(flat(fixed))?row(3,'改对了，也提到了原来的问题。','原来的数算的是哪一部分？',before,fixed):
   row(1,'改对了，错在哪里还可以再问一问。','原来的数算的是哪一部分？',before,fixed),
  !t.quiz?row(0,'这一处没有换情境的小题。','换一组数，你还会这样算吗？'):
   !quizLast?row(0,'小题还没有做。',t.quiz.ask):
   !quizLast.ok?row(2,'小题还没有做对。','这道小题和刚才那道，哪里一样，哪里不一样？',quizLast):
   flat(quizLast).length>=4&&key(flat(quizLast))&&!/猜|不知道|随便/.test(flat(quizLast))?row(3,x.quiz.length>1?'小题改对了，有算法可核对。':'换了情境也做对了，有算法可核对。','你怎么知道要这样算？',quizLast):
   row(1,'小题做对了，算法还需要核实。','你怎么知道要这样算？',quizLast),
  !x.hints.length?row(0,'没有求助，不影响评价。','卡住的时候，你会先看图还是先看提示？'):
   !helped.length?row(0,'看了提示，还没有新的想法。','这条提示让你想到了什么？'):
   helped.some(why)&&(right||t.answer==null)?row(3,'看过提示后，用自己的话说出了理由。','不看提示，你能自己再讲一遍吗？',helped.find(why)):
   right?row(1,'看过提示后改对了，怎么用上提示还可以问一问。','这条提示让你想到了什么？',helped.at(-1)):
   row(2,'看过提示后还没有改对。','这条提示让你想到了什么？',helped.at(-1))]
}

if(typeof module!=='undefined'&&module.exports){
 module.exports={townKey,townTrail,townSteps,townObserve,townReason}
}
