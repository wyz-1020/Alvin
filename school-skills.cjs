'use strict'
const {tasks}=require('./school-reports.cjs')
const {townPoints}=require('./town-points.js')
const {townTrail}=require('./town-evidence.js')
const tutor=require('./school-tutor.cjs')
const reasoning=require('./school-reason.cjs')
// Each classroom adjustment is a different problem on the same concept.
const practice={
 round:['沿边界指出需要围的部分，再检查门洞有没有重复扣。','长 10 米、宽 6 米的长方形花园，一条长边靠墙，另外留 2 米的门。篱笆要多长？','20 米。10＋6＋6－2＝20。'],
 unit:['把长度统一成同一单位，再画出每排和排数。','一块 3 米长、2 米宽的地面，铺边长 50 厘米的方砖，需要几块？','24 块。每排 6 块，共 4 排。'],
 para:['让孩子在图上指出对应的高，比较改变斜边时的面积。','平行四边形底 8 米、高 3 米，斜边从 4 米变到 5 米，底和高不变。面积变吗？','仍是 24 平方米。面积由底和对应的高决定。'],
 tri:['用两个全等三角形拼图，圈出原来的一份。','三角形面积 18 平方米，底 9 米，高多少米？为什么要先把 18 乘 2？','4 米。拼成的平行四边形有两份，18 × 2 ÷ 9＝4。'],
 trap:['把两块相同梯形拼起来，标出底边，区分一块和两块。','梯形上底 3 米、下底 7 米、高 4 米。上底加 1 米、下底减 1 米，面积怎么变？只改上底呢？','原来 20 平方米。两底之和不变时仍是 20，只加上底则为 22 平方米。'],
 mix:['先分割涂色，再核对有没有重复计算或漏掉。','长 8 米、宽 5 米的地面挖去底 4 米、高 3 米的三角形，余下多少平方米？','34 平方米。8 × 5－4 × 3 ÷ 2＝34。'],
 tile:['让孩子实际围一个顶点，说明空隙或重叠的位置。','只用一种正多边形砖，正六边形和正五边形哪种可以密铺？请解释。','正六边形可以。3 个 120° 正好围满 360°，108° 不能整数次围满。']
}
const observations={
 'garden.fence':'能沿四条边求周长，并扣除门洞。',
 'garden.path':'能先统一米和厘米，再按行列或面积计砖数。',
 'garden.lawn':'能说明底乘高从哪里来，解释剪拼前后面积相等，以及底、高和长、宽的关系。',
 'garden.flowerbed':'能先求三角形面积，再乘每平方米的株数。',
 'garden.pond':'能说明两底之和、高与取半的关系。',
 'garden.pavilion':'能把不规则地面分割成不重不漏的基本图形。',
 'garden.sea':'能从总面积中扣去已经占用的各块面积。',
 'puzzle.lawn':'能解释剪拼前后面积不变，底和高分别对应长和宽。',
 'puzzle.flowerbed':'能解释原三角形是拼成图形的一半。',
 'puzzle.pond':'能解释两个全等梯形怎样拼成平行四边形，以及为什么取半。',
 'farm.wheat':'能由底、高得到平方米数，再换算为公顷。',
 'farm.orchard':'能先求梯形面积，再按每棵占地求棵数。',
 'sky.deck':'能根据梯形面积和两底之和反求高。',
 'sky.rocket':'能分别计算长方形和三角形面积再相加。',
 'bay.shade':'能区分对应高与斜边，并进行小数面积计算。',
 'bay.sail':'能从三角形面积和高反求底。',
 'tiling.shapes':'能用围一个点或实际拼摆解释密铺条件。',
 'tiling.floor':'能统一单位，计算三角形砖面积，再求砖数。'
}
// A right answer alone or a finished scene is never evidence of transfer.
function profile(run){
 const byKey={}
 for(const t of tasks){
  const x=townTrail(run,t.key),r=run.reports[t.key]
  if(!x.list.length)continue
  const {turns,helps,retries}=tutor.dialogue(run.records,t)
  if(turns.length||helps.length||retries.length){
   const pending=retries.some(x=>x.round===turns.length+1)
   const facts=r?.facts||reasoning.evidence(t,turns[0],run.records.filter(e=>e.place===t.place&&e.task===t.task&&e.round===2))
   const live=turns.some(a=>a.support)?{tried:true,wrong:false,status:'理由待补',cause:'专家已补讲，待课堂验证。'}:pending?{tried:true,wrong:false,status:turns.length===1?'理由待补':'需再核实',cause:'第 '+(turns.length+1)+' 轮正在补充讲解，尚未通过。'}:
    {tried:false,status:'尚在操作',cause:'已完成 '+turns.length+' / 3 轮，完成后生成报告。'}
   byKey[t.key]={...(r?.kind==='lesson'?tutor.review(r.ratings):live),lesson:true,turns,hints:helps.length,facts,
    time:x.list.at(-1).at}
   continue
  }
  const tried=t.place==='puzzle'?x.reasons.length>0:!!x.last
  const right=tried&&(t.place==='puzzle'?x.list.some(e=>e.type==='build'):x.last.ok)
  const lastQuiz=x.quiz.at(-1),transfer=lastQuiz?.ok??null
  const reason=x.reasons.at(-1)?.words||x.first?.words||''
  const clear=!!(right&&reason.trim()&&r?.ratings[0].level===3)
  const corrected=!!x.fixed&&right,helped=x.hints.some(h=>h.at<=(x.last?.at||0))
  const wrong=tried&&(!right||transfer===false)
  const status=!tried?'尚在操作':wrong?'需再核实':!clear?'理由待补':transfer===true?'迁移有证据':'待换题验证'
  const cause=!tried?'还没有可判断的完整作答。':!right?'最近一次作答与题库不符。':
   transfer===false?'原题已完成，换情境后暂未做对。':!clear?'已得到正确结果，需要听孩子具体解释依据。':
   transfer===true?'有原题理由和变式正确记录，可核对解题过程。':'已出现关键理由，还需要另一道题验证。'
  const clue=t.mistakes.find(m=>m.value===x.wrong?.value)
  byKey[t.key]={target:observations[t.key],status,cause,reason,clear,tried,right,wrong,corrected,helped,transfer,
   first:x.first?.value??null,latest:x.last?.value??null,hints:x.hints.length,tries:x.tries.length,
   firstOK:x.first?.ok??null,quizValue:lastQuiz?.value??null,quizFirst:x.quiz[0]?.ok??null,
   misconception:clue?.why||'',time:x.list.at(-1).at}
 }
 const topics=townPoints.map(p=>{
  const items=p.tasks.map(k=>byKey[k]).filter(x=>x?.tried),n=items.length
  const misses=items.filter(x=>x.wrong).length,reasons=items.filter(x=>x.clear).length
  const correct=items.filter(x=>x.right).length,transfer=items.filter(x=>x.transfer===true).length
  const status=!n?(p.tasks.some(k=>byKey[k]?.lesson)?'尚在操作':'尚无证据'):
   misses||items.some(x=>x.lesson&&x.status==='需再核实')?'需再核实':
   !reasons||items.some(x=>x.lesson&&!x.clear)?'理由待补':
   items.some(x=>x.lesson&&!x.transfer)?'待换题验证':correct+transfer>=2?'证据较充分':'待换题验证'
  return {id:p.id,name:p.name,status,n,misses,reasons,correct,transfer}
 })
 return {byKey,topics}
}
module.exports={profile,practice,observations}
