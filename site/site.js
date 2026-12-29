const el=id=>document.getElementById(id)
const ar=document.documentElement.lang==='ar'
const menu=el('menu')
menu.onclick=()=>menu.setAttribute('aria-expanded',el('nav').classList.toggle('open'))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){el('nav').classList.remove('open');menu.setAttribute('aria-expanded','false')}
})
if(el('search')){
  el('search').oninput=e=>{
    const q=e.target.value.trim().toLowerCase()
    let matches=0
    for(const d of document.querySelectorAll('details')){
      const ok=d.textContent.toLowerCase().includes(q)
      d.hidden=!ok
      d.open=ok&&!!q
      if(ok)matches++
    }
    el('empty').hidden=!!matches
  }
}
if(el('samples')){
  const buttons=document.querySelectorAll('[data-sample]')
  for(const b of buttons)b.onclick=()=>{
    for(const item of buttons)item.setAttribute('aria-pressed',item===b)
    for(const item of document.querySelectorAll('[data-code]'))item.hidden=item.dataset.code!==b.dataset.sample
    el('edit').href=el('edit').href.split('?')[0]+'?example='+b.dataset.sample
  }
}
if(el('editor')){
 const examples=JSON.parse(el('source-data').textContent)
 const editor=el('editor'),selector=el('selector'),output=el('preview'),statusLine=el('status')
 const requested=new URLSearchParams(location.search).get('example')
 if(Object.hasOwn(examples,requested))selector.value=requested
 function run(){
   try{
     const bundle=TOHI.compileBytecode(TOHI.parseProgram(editor.value))
     output.srcdoc=makeWebPage(bundle,{},2,TOHI_ENGINE_SOURCE)
     statusLine.textContent=ar?'قيد التنفيذ…':'Running…'
   }catch(e){
     statusLine.textContent=(e.line?'Line '+e.line+' · ':'')+e.message
     output.srcdoc=''
   }
 }
 const drafts=new Map()
 function select(){
   editor.value=drafts.get(selector.value)??examples[selector.value]
   run()
 }
 editor.oninput=()=>drafts.set(selector.value,editor.value)
 editor.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}}
 selector.onchange=select
 el('run').onclick=run
 el('stop').onclick=()=>{output.srcdoc='';statusLine.textContent=ar?'توقف التنفيذ':'Stopped'}
 el('save').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([editor.value],{type:'text/plain'}))
   a.download=selector.value+'.tohi';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 addEventListener('message',e=>{
   if(e.source!==output.contentWindow||!e.data)return
   if(e.data.stats)statusLine.textContent=e.data.stats.ops+(ar?' تعليمة في الآلة الافتراضية':' VM instructions')
   if(e.data.c==='e')statusLine.textContent=String(e.data.tohi)
 })
 select()
}
