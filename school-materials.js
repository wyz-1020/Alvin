// Keep the selected source and generated questions across teacher tab switches.
const booksPanel=document.createElement('div')
booksPanel.className='bookGrid'
const bookEl=s=>booksPanel.querySelector(s)
function updateBooks(){
 bookEl('#bookConnect').hidden=data.connected
}
function bookNotice(message,error=false){
 const p=bookEl('#bookStatus')
 p.textContent=message;p.classList.toggle('bookError',error)
}
function showQuestions(cards=[]){
 bookEl('#drafts').innerHTML=cards.map((item,i)=>`<article class="bookDraft">
  <div class="row"><b>第 ${i+1} 题　${esc(item.topic)}</b><button class="quiet" data-copy-one>复制题目</button></div>
  <p class="bookQuestion">${esc(item.question)}</p>
  ${item.answer||item.quote?`<details><summary>查看参考${item.answer?'答案':''}${item.quote?(item.answer?'与教材依据':'依据'):''}</summary>
  ${item.answer?'<p>'+esc(item.answer)+'</p>':''}${item.quote?'<blockquote>教材原文　'+esc(item.quote)+'</blockquote>':''}</details>`:''}
 </article>`).join('')
 bookEl('#copyQuestions').hidden=!cards.length
}
function materials(){
 if(!booksPanel.childElementCount){
  booksPanel.innerHTML=`<section><h1>上传教材</h1>
   <fieldset id="sourcePanel">
    <label class="bookFile">选择教材文件<input type="file" accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.bmp,.webp" id="bookFile">
    <small>支持 PDF、DOCX、PPTX、图片和纯文字，最大 200 MB</small></label>
    <div class="bookRange"><label>起始页<input id="bookStart" type="number" min="1" value="1"></label><label>结束页<input id="bookEnd" type="number" min="1" placeholder="自动"></label><button class="secondary" id="readPages">读取选页</button></div>
    <p id="bookScope" class="muted">PDF 和 PPTX 按文件页序选择，扫描页每次最多识别 16 页。</p>
    <label>教材内容<textarea id="bookText" rows="7" placeholder="上传后可以核对文字和公式，也可以直接粘贴课文。"></textarea></label>
    <small id="bookLength"></small>
   </fieldset>
   <p id="readStatus" role="status"></p></section>
   <section class="bookPreview"><h2>AI 出题</h2>
   <fieldset id="questionPanel">
    <div class="bookRange"><label>教学重点（选填）<input id="bookFocus" maxlength="100" placeholder="如 平行四边形的面积"></label>
    <label>题数<select id="bookCount">${[1,2,3,4,5,6].map(n=>'<option '+(n===3?'selected':'')+'>'+n+'</option>').join('')}</select></label></div>
    <p class="muted">文件在本机读取。点击生成后，所选文字和教学重点会发送给 DeepSeek，请先移除个人信息。</p>
    <p id="bookConnect"><a class="secondary" href="/connect" target="_blank" rel="noopener">连接 DeepSeek ↗</a>　连接后回到本页即可出题。</p>
    <button class="primary bookWide" id="generateBooks">AI 生成题目</button>
   </fieldset>
   <p id="bookStatus" role="status"></p>
   <div class="row"><p class="muted">题目仅供教师查看，刷新前请复制保存。</p><button class="secondary" id="copyQuestions" hidden>复制全部题目</button></div>
   <div id="drafts"></div></section>`
  bookEl('#bookFile').onchange=readBook
  bookEl('#readPages').onclick=readBook
  bookEl('#bookText').oninput=bookLength
  bookEl('#generateBooks').onclick=generateBooks
  booksPanel.addEventListener('click',async e=>{
   const b=e.target.closest('[data-copy-one],#copyQuestions')
   if(!b)return
   const txt=b.id==='copyQuestions'?[...booksPanel.querySelectorAll('.bookQuestion')].map((el,i)=>(i+1)+'．'+el.textContent).join('\n\n'):b.closest('article').querySelector('.bookQuestion').textContent
   try{await navigator.clipboard.writeText(txt);note('已复制题目')}catch{note('请选中题目文字进行复制。')}
  })
 }
 root.replaceChildren(booksPanel);updateBooks()
}
function bookLength(){
 const n=bookEl('#bookText').value.trim().length
 bookEl('#bookLength').textContent=n+' 字'+(n>20000?' · 出题时将均匀选取全文的 20 个片段，共约 1.9 万字。要指定课时请缩小页码范围。':'')
}
function bookBusy(value){
 bookEl('#sourcePanel').disabled=value
 bookEl('#questionPanel').disabled=value
}
function readNotice(message,error=false){
 const p=bookEl('#readStatus')
 p.textContent=message;p.classList.toggle('bookError',error)
}
async function readBook(){
 const file=bookEl('#bookFile').files[0]
 if(!file)return readNotice('请先选择教材文件。',true)
 if(file.size>200*1024*1024)return readNotice('文件过大，请分成几份上传。',true)
 const kind=file.name.split('.').pop().toLowerCase(),paged=['pdf','pptx'].includes(kind)
 const start=paged&&bookEl('#bookStart').value||'1',end=paged&&bookEl('#bookEnd').value||'0'
 bookBusy(true)
 bookNotice('')
 readNotice('正在本机读取教材，扫描页需要一些时间…')
 try{
  let text,scope
  if(['txt','md'].includes(kind)){
   const bytes=await file.arrayBuffer()
   try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{text=new TextDecoder('gb18030').decode(bytes)}
   scope=text.length>300000?'文字较长，已读取前 30 万字。':'已读取全文。'
   text=text.slice(0,300000)
  }else{
   const res=await fetch('/api/desk',{method:'POST',headers:{'X-Alvin':'1','Content-Type':'application/octet-stream','X-Book-Type':kind,'X-Book-Start':start,'X-Book-End':end},body:file,signal:AbortSignal.timeout(110000)})
   const d=await res.json()
   if(!res.ok)throw Error(d.error)
   text=d.text
   scope=kind==='docx'?'已读取文档中的文字段落。':`已读取第 ${d.start}–${d.end} 页，共 ${d.total} 页。`
   if(d.ocr)scope+=' 已识别 '+d.ocr+' 页图片，请核对公式。'
   if(d.missed.length)scope+=' 第 '+d.missed.join('、')+' 页未识别到图片文字。'
   if(d.end<d.total)scope+=' 可修改页码后重新读取。'
   if(d.truncated)scope+=' 仅保留前 30 万字。'
  }
  bookEl('#bookScope').textContent=scope
  bookEl('#bookText').value=text;bookLength()
  showQuestions();bookEl('#generateBooks').textContent='AI 生成题目'
  readNotice('教材已读取，请核对内容后生成题目。')
 }catch(e){readNotice(e.message+' 已保留原文字。',true);note(e.message)}
 finally{bookBusy(false)}
}
async function generateBooks(){
 const text=bookEl('#bookText').value.trim()
 if(!text)return bookNotice('请先选择教材或粘贴正文。',true)
 if(!data.connected)return bookNotice('请先连接 DeepSeek。连接后回到本页即可继续。',true)
 const source=text.length<=20000?text:Array.from({length:20},(_,i)=>text.slice(Math.floor(i*(text.length-950)/19),Math.floor(i*(text.length-950)/19)+950)).join('\n…\n')
 const count=Number(bookEl('#bookCount').value)
 bookBusy(true);bookEl('#generateBooks').textContent='正在生成题目…'
 bookNotice('正在根据教材设计问题…')
 try{
  const {cards}=await post('bookGenerate',{source,focus:bookEl('#bookFocus').value.trim(),count})
  showQuestions(cards)
  bookNotice('已生成 '+cards.length+' 道题，点击题目下方可查看参考。')
  bookEl('#drafts').firstElementChild?.scrollIntoView({block:'nearest'})
 }catch(e){bookNotice(e.message,true)}
 finally{bookBusy(false);bookEl('#generateBooks').textContent=bookEl('#drafts').childElementCount?'重新生成题目':'AI 生成题目'}
}
