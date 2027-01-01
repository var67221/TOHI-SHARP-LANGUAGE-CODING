const studioIcon=k=>'<svg aria-hidden="true" viewBox="0 0 960 960" class="mi"><use href="#i-'+k+'"></use></svg>'
const action=(id,fn)=>$(id).onclick=()=>{
  $('menu').open=false
  try{fn()}catch(e){toast(diagnostic(e),'e')}
}
$('home').href='https://tohi-82x.pages.dev/'+(EN?'':'ar/')
action('mobile-bench',runBenchmark)
action('format',workspace.format)
action('bundle',()=>saveFile(new Blob([workspace.bundle()],{type:'text/plain'}),'project.bundle.tohi'))
action('set-entry',workspace.changeEntry)
action('remove-file',workspace.remove)
for(const id of ['file-add','add-file'])action(id,()=>{
  $('new-name').value=''
  $('file-error').textContent=''
  $('new-file').showModal()
  $('new-name').focus()
})
$('cancel-file').onclick=()=>$('new-file').close()
$('file-form').onsubmit=e=>{
  e.preventDefault()
  if(!workspace.create($('new-name').value)){
    $('file-error').textContent=label('Choose a unique .tohi file name.','اختر اسمًا صالحًا وغير مكرر لملف .tohi')
    return
  }
  $('new-file').close();code.focus()
}
function closeOpenBlocks(){
  const fix=TOHI.closeBlocks(code.value,workspace.options(workspace.active))
  if(!fix)return toast(label('No safe block fix found.','لم يتوفر إصلاح آمن للكتل.'))
  code.setRangeText(fix.newText,code.value.length,code.value.length,'end')
  code.oninput();tab('code');code.focus()
  toast(label('Inserted · ','تمت إضافة · ')+fix.endings.join(' · '),'s')
}
// Keyboard-friendly picker. The actions call the same controls used by touch.
const commandBox=$('command-box'),commandQuery=$('command-q')
const commands=[
 ['play_arrow','Run program','نفّذ البرنامج','Ctrl Enter',()=>run()],
 ['format_align_left','Format document','تنسيق الملف','Shift Alt F',workspace.format],
 ['code','Close open blocks','إغلاق الكتل المفتوحة','',closeOpenBlocks],
 ['check_circle','Check project','فحص المشروع','',()=>exec('check')],
 ['wand_stars','Complete code','إكمال الكود','Ctrl Space',()=>showCompletions(true)],
 ['add','New file','ملف جديد','',()=>$('file-add').click()],
 ['folder_open','Open files','فتح ملفات','',()=>$('import').click()],
 ['save','Save current file','حفظ الملف الحالي','',()=>$('source').click()],
 ['layers','Bundle project','جمع المشروع بملف','',()=>$('bundle').click()],
 ['terminal','Terminal','الطرفية','',()=>tab('term')],
 ['memory','View bytecode','عرض التعليمات','',()=>exec('asm')],
 ['menu_book','Language guide','دليل اللغة','',()=>tab('guide')],
 ['download','Linux x86-64 export','تصدير Linux x86-64','',()=>$('exportNative').click()],
 ['code','Web export','تصدير الويب','',()=>$('web').click()],
 ['palette','Appearance','المظهر','',()=>TOHIAppearance.open()],
 ['tune','Studio settings','تخصيص الاستوديو','',()=>$('prefs').showModal()],
 ['undo','Restore previous project','استعادة المشروع السابق','',workspace.restore],
 ['stop','Stop program','إيقاف البرنامج','',()=>exec('stop')]
]
function listCommands(){
  const list=$('command-items'),q=commandQuery.value.trim().toLowerCase()
  list.replaceChildren()
  const extra=workspace.names.map(n=>['description',n,n,'',()=>workspace.open(n)])
  for(const [icon,en,ar,key,fn] of commands.concat(extra)){
    if(!(en+' '+ar+' '+key).toLowerCase().includes(q))continue
    const b=document.createElement('button')
    b.innerHTML=studioIcon(icon)+'<span></span><kbd dir="ltr"></kbd>'
    b.querySelector('span').textContent=label(en,ar)
    b.querySelector('kbd').textContent=key
    b.onclick=()=>{
      commandBox.close()
      try{fn()}catch(e){toast(diagnostic(e),'e')}
    }
    list.append(b)
  }
  if(!list.children.length)list.textContent=label('No matches','لا توجد نتائج')
}
function showCommands(){
  commandQuery.value=''
  listCommands()
  commandBox.showModal()
  commandQuery.focus()
}
action('commands',showCommands)
action('mobile-commands',showCommands)
$('command-close').onclick=()=>commandBox.close()
commandQuery.oninput=listCommands
commandBox.addEventListener('keydown',e=>{
 const options=Array.from($('command-items').children)
 const i=options.indexOf(document.activeElement)
 if(e.key==='Enter'&&e.target===commandQuery){e.preventDefault();options[0]?.click()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   ;(options[i+(e.key==='ArrowDown'?1:-1)]||commandQuery).focus()
 }
})
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();showCommands()
  }else if(e.altKey&&e.shiftKey&&e.code==='KeyF'){
    e.preventDefault();$('format').click()
  }
})
const choices=$('completions')
let chosen=0,feedbackTimer,hintTimer
$('hints').checked=store.get('hints',true)
$('hints').onchange=()=>store.set('hints',$('hints').checked)
function hideCompletions(){
  choices.hidden=true
  choices.replaceChildren()
  code.setAttribute('aria-expanded','false')
  code.removeAttribute('aria-activedescendant')
}
function highlightChoice(){
  for(const [i,b] of [...choices.children].entries()){
    b.setAttribute('aria-selected',String(i===chosen))
    if(i===chosen){
      b.scrollIntoView({block:'nearest'})
      code.setAttribute('aria-activedescendant',b.id)
    }
  }
}
function showCompletions(forced=false){
  hideCompletions()
  if(forced){tab('code');code.focus()}
  if(document.activeElement!==code||code.selectionStart!==code.selectionEnd)return
  const end=code.selectionStart
  const source=code.value.slice(0,end),line=source.split('\n').at(-1)
  const word=line.match(/[\p{L}\p{M}\p{N}_$]+$/u)?.[0]||''
  const imp=line.match(/^\s*(?:USE|جيب|استخدم|استعمل)\s+["']([^"']*)$/)
  if(!imp&&(/^\s*(?:#|\/\/|NOTE\b)/.test(line)||/["'\x60]/.test(line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,''))))return
  if(!forced&&!imp&&word.length<2)return
  const prefix=imp?imp[1]:word
  const entries=new Map()
  if(imp){
    for(const k of Object.keys(TOHI.libraries))entries.set(k,label('Bundled module','مكتبة مضمّنة'))
    for(const k of workspace.names)if(k!==workspace.active)entries.set('./'+k,label('Project file','ملف المشروع'))
  }else{
    const help=TOHI.symbols(code.value)
    for(const d of help.values())entries.set(d.label,d.detail.split(' · ')[EN?0:1]||d.detail)
    try{
      const header=workspace.source().split('\n').filter(r=>/^\s*(?:USE|جيب|استخدم|استعمل)\s+/.test(r)).join('\n')
      for(const fn of TOHI.loadProgram(header,workspace.options()).ast.body)entries.set(fn.name,fn.name+'('+fn.params.join(', ')+')')
    }catch{}
  }
  const list=[...entries].filter(([name])=>name.toLowerCase().startsWith(prefix.toLowerCase())&&name!==prefix)
    .sort((a,b)=>Number(/[\u0600-\u06ff]/.test(a[0])===EN)-Number(/[\u0600-\u06ff]/.test(b[0])===EN))
  for(const [name,detail] of list.slice(0,24)){
    const el=document.createElement('button')
    el.innerHTML='<strong></strong><span dir="auto"></span>'
    el.firstChild.textContent=name
    el.lastChild.textContent=detail
    el.id='option-'+choices.children.length
    el.setAttribute('role','option')
    el.onmousedown=e=>e.preventDefault()
    el.onclick=()=>{
      code.focus()
      code.setRangeText(name,end-prefix.length,end,'end')
      hideCompletions()
      code.oninput()
      clearTimeout(hintTimer)
    }
    choices.append(el)
  }
  if(!list.length){
    if(forced)toast(label('No completions','لا توجد اقتراحات'))
    return
  }
  choices.hidden=false
  chosen=0
  code.setAttribute('aria-expanded','true')
  const y=(source.split('\n').length*parseFloat(getComputedStyle(code).lineHeight))-code.scrollTop
  choices.classList.toggle('above',y>code.clientHeight/2)
  highlightChoice()
}
function assistKey(e){
  if(e.isComposing)return false
  if(e.ctrlKey&&e.code==='Space'){e.preventDefault();showCompletions(true);return true}
  if(choices.hidden)return false
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    chosen=(chosen+choices.children.length+(e.key==='ArrowUp'?-1:1))%choices.children.length
    highlightChoice();return true
  }
  if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();choices.children[chosen]?.click();return true}
  if(e.key==='Escape'){e.preventDefault();hideCompletions();return true}
  hideCompletions()
  return false
}
function scheduleFeedback(suggest=true){
  clearTimeout(feedbackTimer);clearTimeout(hintTimer)
  hideCompletions()
  $('problems').hidden=true
  if(code.value.length>140000)return
  if(suggest&&$('hints').checked)hintTimer=setTimeout(()=>showCompletions(false),145)
  feedbackTimer=setTimeout(()=>{
    const first=TOHI.diagnostics(workspace.source(),workspace.options())[0]
    $('problems').hidden=!first
    if(first){
      $('problems').textContent=label('Check line ','افحص سطر ')+(first.range.start.line+1)
      $('problems').title=first.message
    }
  },420)
}
action('problems',()=>exec('check'))
action('suggest',()=>showCompletions(true))
choices.setAttribute('role','listbox')
code.setAttribute('aria-controls','completions')
code.setAttribute('aria-autocomplete','list')
code.addEventListener('pointerdown',hideCompletions)
code.addEventListener('scroll',hideCompletions)
code.addEventListener('blur',()=>{clearTimeout(hintTimer);if(!choices.contains(document.activeElement))hideCompletions()})
window.addEventListener('resize',()=>{tab(document.body.dataset.tab);sync()})
document.addEventListener('pointerdown',e=>{if(!choices.contains(e.target)&&e.target!==code)hideCompletions()})
document.addEventListener('tohi-appearance',e=>{
  $('h').value=Math.round(e.detail.hue)
  if(e.target===document&&document.activeElement!==$('theme'))$('theme').value='material'
})

// ZIP store mode preserves module paths and binary media without a web service.
action('zip-project',()=>{
  const {files,assets}=workspace.snapshot(),enc=new TextEncoder()
  const parts=[],directory=[]
  let offset=0,size=0
  const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
  const entries=[...files,...assets]
  for(const [path,value] of entries){
    if(/[\\:\x00-\x1f]/.test(path)||path.split('/').some(p=>!p||p.startsWith('.')))throw Error('Invalid project path')
    const name=enc.encode(path)
    const data=/\.(png|jpe?g|webp|wav|mp3|ogg)$/i.test(path)
      ?Uint8Array.from(atob(value.split(',')[1]),c=>c.charCodeAt(0)):enc.encode(value)
    let crc=-1
    for(const byte of data){
      crc^=byte
      for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1
    }
    const fields=[...u16(20),...u16(2048),0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0]
    parts.push(new Uint8Array([80,75,3,4,...fields]),name,data)
    directory.push(new Uint8Array([80,75,1,2,20,0,...fields,...Array(10).fill(0),...u32(offset)]),name)
    offset+=30+name.length+data.length;size+=46+name.length
  }
  const count=u16(entries.length)
  const end=new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,...u32(size),...u32(offset),0,0])
  saveFile(new Blob([...parts,...directory,end],{type:'application/zip'}),'tohi-project.zip')
})
