const el=id=>document.getElementById(id)
const ar=document.documentElement.lang==='ar'
const tr=(en,arabic)=>ar?arabic:en
const menu=el('menu'),drawer=el('drawer')
const rootURL=ar?'/ar/':'/'
function toggleMenu(open){
 drawer.hidden=!open
 menu.setAttribute('aria-expanded',String(open))
}
menu.onclick=()=>toggleMenu(drawer.hidden)
document.addEventListener('click',e=>{
 if(!drawer.contains(e.target)&&!menu.contains(e.target))toggleMenu(false)
})
let clearNotice
function notice(text){
 el('notice').textContent=text
 clearTimeout(clearNotice)
 clearNotice=setTimeout(()=>el('notice').textContent='',2400)
}
function icon(k){return '<svg viewBox="0 0 960 960" aria-hidden="true" class="mi"><use href="#i-'+k+'"/></svg>'}
for(const pre of document.querySelectorAll('article pre,.install pre,.box pre')){
 const copy=document.createElement('button')
 copy.className='copy'
 copy.setAttribute('aria-label',tr('Copy code','نسخ الكود'))
 copy.title=copy.getAttribute('aria-label')
 copy.innerHTML=icon('content_copy')
 copy.onclick=async()=>{
   try{
     await navigator.clipboard.writeText(pre.querySelector('code').textContent)
     copy.innerHTML=icon('check')
     notice(tr('Copied','تم النسخ'))
     setTimeout(()=>copy.innerHTML=icon('content_copy'),1500)
   }catch{
     const selection=getSelection()
     selection.selectAllChildren(pre.querySelector('code'))
     notice(tr('Code selected. Press Ctrl+C to copy.','حُدّد النص. استخدم Ctrl+C للنسخ.'))
   }
 }
 pre.append(copy)
}
const finder=el('finder'),input=el('find-input'),results=el('find-results')
const pages=[...results.querySelectorAll('a')]
const normalize=s=>s.toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[إأآ]/g,'ا')
let catalog=[],requestedIndex=false
function search(){
 const q=normalize(input.value.trim())
 const matching=pages.filter(a=>normalize(a.textContent+' '+a.pathname).includes(q))
 const list=matching.map(a=>a.cloneNode(true))
 if(q){
   for(const [term,description] of catalog){
     if(list.length>=26)break
     if(!normalize(term+' '+description).includes(q))continue
     const a=document.createElement('a'),label=document.createElement('span')
     a.href=rootURL+'reference/?q='+encodeURIComponent(term)
     label.dir='ltr';label.textContent=term
     a.append(label)
     list.push(a)
   }
 }
 results.replaceChildren(...list)
 if(!list.length)results.textContent=tr('No matches','لا توجد نتائج')
}
function showSearch(){
 toggleMenu(false)
 input.value=''
 finder.showModal()
 input.focus()
 search()
 if(!requestedIndex){
   requestedIndex=true
   fetch(rootURL+'commands.json').then(r=>r.json()).then(d=>{catalog=d;search()}).catch(()=>{requestedIndex=false})
 }
}
input.oninput=search
el('find').onclick=showSearch
finder.querySelector('[data-close]').onclick=()=>finder.close()
finder.addEventListener('click',e=>{if(e.target===finder)finder.close()})
finder.onkeydown=e=>{
 const links=[...results.querySelectorAll('a')]
 const i=links.indexOf(document.activeElement)
 if(e.key==='Enter'&&e.target===input)links[0]?.click()
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   const next=i+(e.key==='ArrowDown'?1:-1)
   ;(links[next]||input).focus()
 }
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')toggleMenu(false)
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
   e.preventDefault();showSearch()
 }
})
if(el('search')){
 const field=el('search')
 field.oninput=()=>{
   const q=normalize(field.value.trim())
   let matches=0
   for(const d of document.querySelectorAll('article details')){
     const ok=normalize(d.textContent).includes(q)
     d.hidden=!ok
     d.open=ok&&!!q
     if(ok)matches++
     for(const dt of d.querySelectorAll('dt'))dt.classList.toggle('match',!!q&&normalize(dt.textContent).includes(q))
   }
   el('empty').hidden=!!matches
 }
 const q=new URLSearchParams(location.search).get('q')
 if(q){field.value=q;field.oninput();(document.querySelector('dt.match')||field).scrollIntoView({block:'center'})}
}
if(el('samples')){
 const buttons=document.querySelectorAll('[data-sample]')
 for(const b of buttons)b.onclick=()=>{
   for(const item of buttons)item.setAttribute('aria-pressed',item===b)
   for(const item of document.querySelectorAll('[data-code]'))item.hidden=item.dataset.code!==b.dataset.sample
   el('edit').href=rootURL+'playground/?example='+b.dataset.sample
 }
 const art=el('artwork')
 const examples=[['monitor',art.alt],['tigris',tr('Evening on the Tigris','أمسية على دجلة')],['bloom',tr('Polar flower drawn with geometry functions','وردة قطبية مرسومة بدوال الهندسة')],['dunes',tr('Dunes drawn with Bézier curves','كثبان مرسومة بمنحنيات بيزيه')]]
 let current=0
 function move(by){
   current=(current+by+examples.length)%examples.length
   const [name,description]=examples[current]
   art.classList.remove('reveal')
   art.alt=description
   art.onload=()=>art.classList.add('reveal')
   art.src=name==='monitor'?'/dashboard.png':'/'+name+'.svg'
   el('art-link').href=name==='monitor'?'/monitor/'+(ar?'?lang=ar':''):rootURL+'playground/?example='+name
   el('art-file').textContent=name+'.tohi'
 }
 el('art-prev').onclick=()=>move(-1)
 el('art-next').onclick=()=>move(1)
}
if(el('editor')){
 const examples=JSON.parse(el('source-data').textContent)
 const editor=el('editor'),selector=el('selector'),output=el('preview'),statusLine=el('status')
 const lines=document.querySelector('.play-lines'),drafts=new Map()
 const requested=new URLSearchParams(location.search).get('example')
 if(Object.hasOwn(examples,requested))selector.value=requested
 function status(text,bad=false){
   statusLine.textContent=text
   statusLine.classList.toggle('error',bad)
 }
 function problem(e){
   status((e.line?tr('Line ','السطر ')+e.line+' · ':'')+e.message,true)
 }
 function run(){
   try{
     const bundle=TOHI.compileBytecode(TOHI.parseProgram(editor.value))
     output.srcdoc=makeWebPage(bundle,{},2,TOHI_ENGINE_SOURCE,true)
     status(tr('Running…','قيد التنفيذ…'))
   }catch(e){problem(e);output.srcdoc=''}
 }
 function redraw(){
   const count=editor.value.split('\n').length
   if(lines.dataset.count!==String(count)){
     lines.dataset.count=count
     lines.textContent=Array.from({length:Math.min(20000,count)},(_,i)=>i+1).join('\n')
   }
   lines.scrollTop=editor.scrollTop
 }
 function select(){
   editor.value=drafts.get(selector.value)??examples[selector.value]
   editor.scrollTop=editor.scrollLeft=0
   redraw()
   const url=new URL(location.href)
   url.searchParams.set('example',selector.value)
   history.replaceState(null,'',url)
   el('locale').href=(ar?'/':'/ar/')+'playground/'+url.search
   run()
 }
 editor.oninput=()=>{drafts.set(selector.value,editor.value);redraw()}
 editor.onscroll=()=>lines.scrollTop=editor.scrollTop
 editor.onkeydown=e=>{
   if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}
 }
 selector.onchange=select
 el('run').onclick=run
 el('fmt').onclick=()=>{
   try{editor.value=TOHI.format(editor.value);editor.oninput();status(tr('Formatted','تم التنسيق'))}catch(e){problem(e)}
 }
 el('stop').onclick=()=>{output.srcdoc='';status(tr('Stopped','توقف التنفيذ'))}
 el('save').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([editor.value],{type:'text/plain'}))
   a.download=selector.value+'.tohi';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 el('open-studio').onclick=e=>{
   try{sessionStorage.setItem('tohi-open-source',editor.value)}
   catch{e.preventDefault();notice(tr('Save the file first. Storage is unavailable.','احفظ الملف أولًا، التخزين غير متاح.'))}
 }
 el('locale').addEventListener('click',()=>{try{sessionStorage.setItem('tohi-locale-buffers',JSON.stringify([...drafts]))}catch{}})
 addEventListener('message',e=>{
   if(e.source!==output.contentWindow||!e.data)return
   if(e.data.stats)status(e.data.stats.ops+tr(' VM instructions',' تعليمة في الآلة الافتراضية'))
   if(e.data.c==='e')status(String(e.data.tohi),true)
 })
 try{
   const values=JSON.parse(sessionStorage.getItem('tohi-locale-buffers')||'[]')
   sessionStorage.removeItem('tohi-locale-buffers')
   for(const [k,v] of values)if(Object.hasOwn(examples,k)&&typeof v==='string')drafts.set(k,v)
 }catch{}
 select()
}
