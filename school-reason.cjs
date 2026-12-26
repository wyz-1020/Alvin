'use strict'
// Each item is a relationship the pupil can explain, a conservative offline
// recognizer, a follow-up for a gap and a concrete cue for a second attempt.
const rectangle=[
 ['剪移后拼成长方形',/(剪|切|拼|挪|移|搬|补|割|转化).{0,28}(长方形|矩形)|长方形.{0,12}(拼成|剪拼)/,
  '要是我只会算长方形，这块斜斜的地可以怎么剪、怎么拼呀？','沿着高剪下一块小三角形，把它移到另一头。现在拼成了什么形状？'],
 ['只移动原来的几块，面积不变',/(面积|大小|草皮|地盘|总量).{0,8}(不变|没变|没有变|不会变|一样大|相等|相同|一样)|不重不漏|没[有啥]?(多|少|丢|增加|减少).{0,10}没[有啥]?(多|少|丢|增加|减少)|没有增加.{0,6}减少|只是?(把.{0,8})?(挪|移|换了位置|换个位置|平移)/,
  '移过去以后，怎么知道这块地还是原来那么大呀？','看看拼好的每一块，有没有多出一块或少掉一块？面积呢？'],
 ['长方形的长对应原来的底',/长(?!方)(边)?(实际上?|也|就|正好|刚好|原来)?(是|等于|对应|来自|变成|为|当作|用|=)[^乘×，,。]{0,12}底|底(边)?(就是|变成|对应|成了|当|做|作|为|等于|是|=)[^乘×，,。]{0,10}长(?!方)|长[、和与]宽.{0,12}底[、和与]高|底[、和与]高.{0,12}长[、和与]宽/,
  '沿着长方形下面这条长边看，拼之前它是哪条线？','给原来的底涂上颜色，拼完它成了长方形的哪条边？'],
 ['长方形的宽对应原来的高',/宽(边)?(实际上?|也|就|正好|刚好|原来)?(是|等于|对应|来自|变成|为|用|=)[^乘×，,。]{0,12}高|高(就是|变成|对应|成了|当|做|作|为|等于|是|=)[^乘×，,。]{0,10}宽|长[、和与]宽.{0,12}底[、和与]高|底[、和与]高.{0,12}长[、和与]宽/,
  '长方形的宽，在原来的平行四边形里是哪条线呀？','顺着剪开的直边比一比，这条宽是原来的斜边还是高？'],
 ['从长乘宽得到底乘高',/长[度边]?(乘以?|[xX×*])宽|宽(乘以?|[xX×*])长/,
  '长方形的面积怎么算？把刚才找到的两条线换回原来的名字呢？','试着接一句，长方形的面积是长乘什么，换回去就是底乘什么？']
]
const triangle=[
 ['用两个一样的三角形拼成平行四边形',/(两|2|再|复制|另).{0,24}(拼|合|组成|凑).{0,8}(平行四边形|长方形)|平行四边形.{0,6}(两|2).{0,10}三角形/,
  '再拿一块一模一样的三角形，转一转，可以拼成什么图形？','把两个一样的三角形沿着一条边拼好，看看两组对边。'],
 ['拼好后沿用原来的底和高',/(同底|底.{0,8}(相同|不变|没变|一样)).{0,12}(等高|高.{0,6}(相同|不变|没变|一样))|底和?高.{0,8}(相同|不变|没变|一样)|底[、和与跟]高.{0,8}(一样|没变|不变|原来|相同)|同底等高/,
  '拼成的大图形，底和高跟原来的一块比有什么变化？','标出原来的底和高，再比比拼好后的底和高。'],
 ['一块占两块总面积的一半',/一半|平分|两份.{0,5}一份|两倍|2倍|两块.{0,6}(除以?[二2]|÷2)/,
  '底乘高算到的是几块？我们只要一块，怎么办？','把拼好的图形涂两种颜色，一种颜色占整个图形的多少？']
]
const trapezoid=[
 ['两块相同梯形拼合，或沿对角线分成三角形',/(两|2|再|复制|另).{0,24}(拼|合|组成|凑).{0,8}平行四边形|平行四边形.{0,6}(两|2).{0,10}梯形|(分|切|拆|画|连).{0,14}(两|2).{0,5}三角形/,
  '能把梯形拼成或分成我会算面积的图形吗？','把另一个一样的梯形倒过来拼，或者试着连一条对角线。'],
 ['新底是上底与下底的和，或两三角形分别取上下底',/上底.{0,9}(加|和|与|连|接|拼|\+).{0,6}下底|两底.{0,6}(和|加|合)|上下底.{0,8}(加|分别|各|当|作|做|和)|分别.{0,8}上下底/,
  '算面积时，原来的上底和下底都用到哪儿了？','把两条底涂成不同颜色，找找新图形里的这两种颜色。'],
 ['两条平行线间的高不变',/同高|等高|共用.{0,4}高|高.{0,12}(不变|没变|一样|相同|原来|都是|不动)|距离.{0,8}(一样|没变|不变)/,
  '变成新图形以后，高和原来的高有什么关系？','看看两条平行线之间的距离有没有变。'],
 ['取一半的依据',/一半|平分|两份.{0,5}一份|两倍|2倍|三角形.{0,10}(除以?[二2]|÷2)|两块.{0,10}(除以?[二2]|÷2)/,
  '这里为什么还要除以二呀？','想想拼好的大图形里有几块一样的梯形。要是分开算，想想三角形的面积公式。']
]
const split=['每一块都算到，且只算一次',/不重不漏|没[有]?重.{0,8}没[有]?漏|没[有]?漏.{0,8}没[有]?重|不重叠.{0,10}(刚好|正好|不漏|全部)|正好铺满|刚好拼满|各算一次|每.{0,6}(只算|算一)次|没[有]?多.{0,6}没[有]?少/,
 '为什么把这几块合起来，算出的面积刚刚好？','给每部分涂不同的颜色，有没有涂两次或者没涂到的地方？']
const unit=['先把长度或面积换成同一种单位',/统一.{0,5}单位|单位.{0,7}(一致|相同|统一|一样|不同)|都.{0,5}(厘米|米)|[米].{0,4}(换|变|化|改|等于|=).{0,9}厘米|厘米.{0,5}(换|化|改).{0,8}米|1米(是|有)100厘米/,
 '小路和砖用的单位不同，怎么让它们能放在一起比？','把两把尺子放在一起，1 米相当于多少厘米？']
const count=['按每行块数乘行数，或算总面积里有几份砖',/(每排|一排|一行|一列|每行|每列).{0,18}(乘|×|几排|行数|列数|几行|排数)|行数.{0,8}列数|(总|地|路|整个|大).{0,8}面积.{0,12}(除以?|÷|几块|几个|几份)|每平方米.{0,10}(乘|×)/,
 '数完一排，怎样知道全部铺满要几块？','横着数一排，再竖着看有几排。也可以比较一块砖和整片地的面积。']
const origin='底乘高这个公式是怎么来的呀？'
const plans={
 'garden.lawn':[origin,rectangle],
 'puzzle.lawn':[origin,rectangle],
 'bay.shade':[origin,rectangle],
 'garden.flowerbed':['三角形的面积是底乘高再除以二，这个公式是怎么来的呀？',triangle],
 'puzzle.flowerbed':['底乘高以后为什么要除以二，这个公式是怎么来的呀？',triangle],
 'garden.pond':['梯形面积要把上底和下底加起来，乘高再除以二，这个公式是怎么来的呀？',trapezoid],
 'puzzle.pond':['梯形的面积公式是怎么来的呀？',trapezoid],
 'garden.fence':['围一圈要用的篱笆长度是怎么算出来的呀？',[
  ['长方形有两条长和两条宽',/两.{0,3}长.{0,6}两.{0,3}宽|长.{0,4}宽.{0,8}(两次|两条|两份|乘[以]?[2二两]|×2)|四条边.{0,6}(加|和)/,'我沿花园走一圈，长和宽分别会走几次？','从一个角出发，走一圈，数数经过了几条长、几条宽。'],
  ['门洞包含在周长内，只扣一次',/(门|出入).{0,12}(不围|不需要|不用|减|留|空|扣|不装|不放)|[减扣].{0,6}门/,'门洞也在刚才那一圈里吗，篱笆要怎么留？','用手沿着门口走过的那一段，要装篱笆吗？']]],
 'garden.path':['铺满整条小路的砖数，你是怎么数出来的呀？',[unit,count]],
 'garden.pavilion':['这块地有个尖角，你怎么知道算出来的刚好是整块地呀？',[
  ['分成长方形和三角形，或两个梯形',/三角形.{0,9}长方形|长方形.{0,9}三角形|(两|2).{0,6}梯形/,'你画的线把地分成了哪些图形？','从尖角旁边分开，看看左右两块各是什么形状。'],split]],
 'garden.sea':['怎么从整座花园里找到花海的面积呀？',[
  ['从总面积扣掉已用部分',/(总|整个|花园|全部).{0,12}(扣|减|去掉|剩)|(扣|减).{0,8}(占用|占地|用掉|用过)/,'已经建好的地方，还能再种花海吗？','从整块地开始，把已经用过的地方划掉。'],
  ['扣掉的是面积，不能扣株数或长度',/(花坛|已用|占地|地面|每块|各[块处]).{0,9}(面积|平方米)|面积.{0,10}(株|数量|长度|平方米)|株数.{0,8}(面积|单位)/,'花坛有两个数，能拿种花的株数去减吗？','看看施工单里哪些数的单位是平方米。']]],
 'farm.wheat':['一公顷等于一万平方米，这个一万是怎么来的呀？',[
  ['一公顷可看作边长一百米的正方形',/(边长|长和宽|长宽|正方形).{0,8}(100|一百)米|(100|一百)米.{0,8}正方形/,'一公顷的正方形田地，每条边有多长？','想象用四段一百米长的绳子围出一个正方形。'],
  ['一百乘一百，合一万平方米',/(100|一百)[米]?(×|乘以?|\*)(100|一百)|(一万|10000)平方米/,'这个正方形里面有多少个一平方米呢？','每排能放多少个一平方米，一共有几排？']]],
 'farm.orchard':['为什么知道果园面积，就能算出最多种多少棵树呀？',[
  ['每棵树占一份相同的面积',/每(一)?棵.{0,12}(相同|一样|占|面积|平方)|一棵.{0,8}(占|平方)/,'一棵树要给它留多大的一块地？','给一棵树圈出一块地，看看每棵需要的地是不是一样大。'],
  ['用总面积求包含多少份',/(总|果园|面积).{0,12}(除|几份|几个|多少个|分成)|有多少.{0,6}(份|块)/,'整个果园里能放下多少个这样的小块，怎么算？','把总面积按每棵树需要的面积分成一样大的几份。']]],
 'sky.deck':['算观星台的高时，面积为什么要先乘二呀？',trapezoid],
 'sky.rocket':['箭身和尖顶要用的铁皮，你怎么知道合起来刚刚好？',[
  ['箭身是长方形，尖顶是三角形',/长方形.{0,16}三角形|三角形.{0,16}长方形|箭身.{0,12}尖顶/,'你把火箭分成了哪两块？','从尖顶的底边画一条线。'],
  ['尖顶是同底等高长方形的一半',/一半|两倍|两个.{0,6}三角形.{0,8}拼/,'尖顶要是按一整块长方形来算，会多算多少呀？','再想一块完全一样的三角形，一块占拼好的图形的多少？'],split]],
 'bay.sail':['用船帆的面积求底，为什么要先乘二呀？',triangle],
 'tiling.shapes':['为什么正五边形砖挤在一起还是铺不满呀？',[
  ['围住一个顶点需要刚好一周',/360|三百六十|围.{0,6}(一圈|一周|一个点|顶点)/,'几块砖碰在一起，中间这个点的周围得围满多少度呀？','想象绕着交点走一整圈。'],
  ['正五边形的角不能正好凑满一周',/(108|一百零八).{0,12}(不|没|差|多|剩|缝|超)|(三个|3个|三块|3块).{0,12}(缝|空|不够|缺|剩)|(四个|4个|四块|4块).{0,8}(重叠|叠|多|超)|360.{0,6}(不是|不能|除不尽).{0,8}108/,'把几个正五边形的角围在一起，哪里会空着或叠起来？','一个角是 108 度，先试三个，再试四个。']]],
 'tiling.floor':['数完小长方形，为什么还要再算一次砖的块数呀？',[
  ['两块三角形砖拼成一块长方形',/(两|2).{0,14}(拼|合).{0,8}长方形|三角形.{0,12}长方形.{0,6}一半|长方形.{0,8}(两|2).{0,6}三角/,'一块小长方形里藏了几块三角形砖？','沿着长方形的对角线分一分。'],
  ['按两倍换算，或直接用三角形面积计数',/(乘以?[两二2]|×2|两倍|加倍|翻倍)|除以?.{0,8}三角形.{0,6}面积/,'小长方形的个数变成三角形砖的块数，要怎么换？','给每块长方形涂两种颜色，一种颜色就是一块砖。']]]
}
const compact=s=>s.normalize('NFKC').replace(/\s/g,'').replace(/[，。？！,.!？?]+$/,'')
const labels=t=>plans[t.key][1].map(p=>p[0])
function conflict(t,w){
 if(/(高不需要垂直|高与底平行|高和底平行|用不着除以二|面积(会|就|变得)?变[大小]|面积(不一样|不相等|变了|增加了|减少了))/.test(w))return true
 if(plans[t.key][1]===rectangle){
  if(/宽(就是|是|对应|等于)(原来[的]?|那条)?斜边|斜边(是|变成|就是|对应)宽|宽(就是|是|对应|等于)(原来的?)?底(?!乘|×)|长(就是|是|对应|等于)(原来的?)?高(?!乘|×)|高(变成|是)(长方形的)?长(?!方|乘|×)|底(变成|是)(长方形的)?宽(?!乘|×)|底乘斜边(得到|才|就能)|长[加+除减]宽|长乘宽(再)?(除以?|÷)[二2]/.test(w))return true
  if(t.key==='garden.lawn'&&/宽(就是|是|等于|有)?[五5六6]米|长(就是|是|等于|有)?[四4五5]米/.test(w))return true
 }
 return /(不用|不需要|不用再|不应该)(除以?二|除以?2|取一半)/.test(w)
}
// Only credit the student's own statements. In particular, do not concatenate
// the teacher's question or an expert hint with a fragment from the child.
function matches(t,answer,target){
 const w=compact(answer).replace(/就刚好是|正好就是|就正好是/g,'就是').replace(/没有发生变化/g,'没有变'),items=plans[t.key][1]
 if(conflict(t,w)||/不知道|不清楚|不会做|不懂|没想好|随便|猜的|[?？]$/.test(answer))return []
 const found=items.flatMap(([,re],i)=>re.test(w)?[i]:[])
 if(items===rectangle){
  if(t.key==='garden.lawn'&&/长[是为]?[6六]米/.test(w)&&!found.includes(2))found.push(2)
  if(t.key==='garden.lawn'&&/宽[是为]?[4四]米/.test(w)&&!found.includes(3))found.push(3)
  // An alternative valid argument using the diagonal and two triangles.
  if(/对角线/.test(w)&&/(两|2).{0,10}三角形/.test(w)&&/同底等高|底和高.{0,5}(相同|一样)/.test(w)&&/底乘高(再)?(除以?|÷)[二2]|底乘高的一半/.test(w)&&/合起来|加起来|两倍|相加/.test(w))return ['alternative']
  const short=[/^(拼成|变成|是)?(一个)?长方形$/, /^(面积)?(不变|没变|一样大|没有变)$/, /^(就是|是|原来的)?(原来的)?底边?$/, /^(就是|是|原来的)?(原来的)?高$/, /^宽$/]
  if(short[target]?.test(w.replace(/[呀啦啊了呢]+$/,''))&&!found.includes(target))found.push(target)
 }
 return found
}
function priorFacts(t,first,retries){
 const firstHits=first?matches(t,first.answer):[]
 const seen=new Set(firstHits)
 for(const r of retries)for(const i of r.explain?.hits||[])seen.add(i)
 return {firstHits,seen}
}
function nextStep(t,first,retries){
 const [opening,items]=plans[t.key],{seen}=priorFacts(t,first,retries)
 const missing=items.findIndex((_,i)=>!seen.has(i))
 const attempts=retries.filter(r=>r.explain?.target===missing).length
 const item=items[missing]
 return {opening,missing,attempts,question:item?.[2]||opening,hint:item?.[3]||opening}
}
// The checklist is for the teacher. A child only needs to explain the main idea.
function gist(t,seen,w){
 const items=plans[t.key][1]
 if(seen.has('alternative'))return true
 if(items===rectangle){
  return seen.has(0)&&(seen.size>1||/(剪|切|挪|平移|移到).{0,25}(长方形|矩形)/.test(w))||
   seen.has(2)&&seen.has(3)&&seen.has(4)
 }
 if(items===triangle)return seen.has(0)&&seen.has(2)||seen.has(2)&&/(两|2).{0,10}(三角形|份|帆)/.test(w)
 if(items===trapezoid)return seen.has(0)&&seen.size>=2||seen.has(1)&&seen.has(3)
 if(t.key==='tiling.shapes')return seen.has(1)
 if(t.key==='farm.wheat'||t.key==='sky.rocket')return seen.has(0)&&seen.has(1)
 if(t.key==='garden.path'||t.key==='farm.orchard'||t.key==='garden.fence')return seen.has(1)
 return seen.has(0)
}
function explain(t,answer,prior,{first,helps=[],ai,block}={}){
 const w=compact(answer),{seen}=priorFacts(t,first,prior)
 const copied=helps.some(h=>compact(h.note)===w)||w===compact(plans[t.key][0])
 const falseClaim=conflict(t,w),empty=/^(因为|就是|用|公式是|因为公式是|因为面积公式是|平行四边形的?面积是)?(底乘以?高|高乘以?底|高与底垂直|垂直|直角|平移|剪拼|公式|老师教的)$/.test(w)
 const hard=!!(block||falseClaim||copied||empty)
 const rejected=hard||ai?.wrong
 let hits=rejected?[]:matches(t,answer)
 if(!rejected&&ai?.quotes){
  hits=ai.quotes.flatMap((quote,i)=>quote?[i]:[])
  if(ai.alternative)hits=['alternative']
 }
 const additional=hits.filter(i=>!seen.has(i))
 for(const i of hits)seen.add(i)
 const pass=!!(!rejected&&(ai?ai.gist||ai.alternative:gist(t,seen,w)))
 const reason=pass?'ok':block||((falseClaim||ai?.wrong)?'wrong':copied?'copy':'explain')
 return {pass,text:'',reason,hard,explain:{hits:additional,assisted:helps.length>0,gist:pass}}
}

// A brief, checked explanation replaces a second attempt. Never quote it as
// something the child said, including when the model is offline.
const area='沿着高剪下一个直角三角形，平移到另一边，就拼成了长方形。只移动了位置，面积不变。长是原来的底，宽是原来的高，所以长乘宽就是底乘高。'
const tri='两个完全一样的三角形可以拼成一个平行四边形，底和高都不变。底乘高算出的是两块的面积，所以一块的面积要再除以二。'
const trap='两个完全一样的梯形可以拼成一个平行四边形。新图形的底是上底加下底，高不变。两底之和乘高算出两块的面积，除以二才是一块的面积。'
const examples={
 'garden.lawn':area,'puzzle.lawn':area,'bay.shade':area,
 'puzzle.flowerbed':tri,'garden.flowerbed':tri+'再把花坛面积乘每平方米的株数，就得到总株数。',
 'bay.sail':tri+'反过来，先把船帆的面积乘二，再除以高，就能求出底。',
 'garden.pond':trap,'puzzle.pond':trap,'sky.deck':trap+'已知面积求高，就先把面积乘二，再除以上底和下底的和。',
 'garden.fence':'绕花园一圈，要走两条长、两条宽。门洞也在这一圈里，但门口不用装篱笆，所以从周长里减去一次门宽。',
 'garden.path':'把长和宽都换成厘米。用小路的宽除以砖的边长，得到每排的块数，再用小路的长除以边长，得到排数。两者相乘就是总块数。',
 'garden.pavilion':'沿着尖角的底边分开，左边是长方形，右边是三角形。两块正好拼成整个地板，没有重叠也没漏掉，所以把两块面积相加。',
 'garden.sea':'先算整座花园的面积，再减去小路、草坪、花坛、水池和凉亭的占地面积。剩下的地方就是花海。花坛要减去的是平方米数。',
 'farm.wheat':'一公顷可以看成边长一百米的正方形。它有一百排，每排一百个一平方米，合起来就是一万平方米。',
 'farm.orchard':'每棵树占同样大的一块地。用果园的总面积除以每棵树占的面积，就知道能分出多少块，也就知道能种多少棵。',
 'sky.rocket':'沿尖顶下边分开，箭身按长方形算，尖顶按三角形算。尖顶是同底等高长方形的一半。两块没有重叠，加起来正好是整个正面。',
 'tiling.shapes':'围着一个点要正好拼满 360 度。正五边形的一个角是 108 度，三个角只有 324 度，留下空隙，四个角又会重叠，所以不能密铺。',
 'tiling.floor':'两块这样的直角三角形砖能拼成一个长方形。先数小长方形的个数，每个里面有两块砖，所以还要乘二。'
}
function demonstration(t,round,quiz){
 return round===2?examples[t.key]:quiz.method
}
function evidence(t,first,rows){
 const entries=rows.filter(r=>r.explain)
 if(!entries.length)return null
 const {firstHits}=priorFacts(t,first,[])
 const summary=labels(t).map((name,i)=>{
  const source=firstHits.includes(i)?first:entries.find(r=>r.explain.hits.includes(i))
  const status=!source?'待补充':source===first?(first.helps?.length?'求助后说明':'首轮已说明'):
   source.explain.assisted?'提示后说明':source===entries[0]?'首次说明':'追问后说明'
  return {name,status,quote:source?.answer||source?.words||''}
 })
 const alternative=entries.find(r=>r.explain.hits.includes('alternative'))
 if(alternative||firstHits.includes('alternative'))return [{name:'其他正确解法',status:'已说明',quote:alternative?.answer||alternative?.words||first.answer}]
 return summary
}
module.exports={plans,labels,origin,nextStep,explain,evidence,demonstration}
