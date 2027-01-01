// Browser projects are explicit collections of local text buffers. The linker
// can resolve only this map and the four libraries bundled in the compiler.
const label=(en,ar)=>EN?en:ar
const workspace=(()=>{
  let assets=new Map()
  let entry='main.tohi',active=entry,docs=new Map(),loaded=false,dirty=false,warned=false
  function invalidate(){lastSource=null;lastBundle=null;dirty=true}
  function remember(){
    if(loaded && docs.get(active)!==code.value){docs.set(active,code.value);invalidate()}
  }
  function snapshot(){
    remember()
    return {entry,active,files:Array.from(docs),assets:Array.from(assets)}
  }
  function persist(){
    if(!loaded)return
    remember()
    if(!dirty)return true
    try{
      // One write keeps entry and all imports consistent if the quota runs out.
      localStorage.setItem('tohi9_project15',JSON.stringify(snapshot()))
      dirty=false;warned=false;return true
    }catch{
      if(!warned)toast(label('Browser storage is full. Download the files now.','تعذّر حفظ المسودة. نزّل ملفاتك الآن.'),'e')
      warned=true;return false
    }
  }
  function draw(){
    const strip=$('buffers')
    strip.replaceChildren()
    for(const name of docs.keys()){
      const b=document.createElement('button')
      b.textContent=name
      b.title=(name===entry?label('Entry point · ','الملف الرئيسي · '):'')+name
      b.setAttribute('aria-pressed',name===active)
      b.dir='ltr'
      if(name===entry)b.className='entry'
      b.onclick=()=>open(name)
      strip.append(b)
    }
    strip.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    $('set-entry').disabled=entry===active
    $('remove-file').disabled=entry===active
    $('run').title=entry+' · Ctrl + Enter'
  }
  function open(name,focus=true){
    if(!docs.has(name))return
    remember()
    active=name
    code.value=docs.get(active)
    code.scrollTop=code.scrollLeft=0
    dirty=true
    paint()
    scheduleFeedback(false)
    draw()
    persist()
    if(focus){tab('code');code.focus()}
  }
  let inMemoryBackup
  function backup(){
    const now=snapshot()
    inMemoryBackup=now
    try{localStorage.setItem('tohi9_project_backup',JSON.stringify(now))}
    catch{toast(label('Previous project retained in this tab only.','المشروع السابق محفوظ في التبويب الحالي فقط.'),'e')}
  }
  function replace(p,keep=true){
    if(keep&&loaded)backup()
    const next=new Map(p.files)
    if(!next.has(p.entry))throw Error('Missing entry file')
    assets=new Map(p.assets||[])
    docs=next;entry=p.entry;active=next.has(p.active)?p.active:entry
    code.value=docs.get(active)
    loaded=true
    invalidate()
    open(active,false)
  }
  function single(text,name='main.tohi'){
    replace({entry:name,files:[[name,text]]})
  }
  function restore(){
    const old=inMemoryBackup||store.get('project_backup')
    if(old?.files){replace(old);tab('code');return}
    const prior=store.get('backup',null)
    if(prior===null)return toast(label('No previous draft','لا توجد نسخة سابقة'),'e')
    single(prior);tab('code')
  }
  function start(text,reset){
    const saved=reset?null:store.get('project15',null)
    const fallback={entry:'main.tohi',files:[['main.tohi',text]]}
    try{
      if(saved?.files?.length && saved.files.every(([name,source])=>safe(name)&&typeof source==='string'))replace(saved,false)
      else replace(fallback,false)
    }catch{replace(fallback,false)}
    if(new URL(location.href).searchParams.get('from')==='playground'){
      try{
        const draft=sessionStorage.getItem('tohi-open-source')
        if(draft!==null){
          single(draft);sessionStorage.removeItem('tohi-open-source')
          const url=new URL(location.href)
          url.searchParams.delete('from')
          history.replaceState(null,'',url)
          toast(label('Opened from Playground. Restore the previous project from More.','انتقل الكود من ساحة التجربة. استعد المشروع السابق من القائمة.'))
          return true
        }
      }catch{}
    }
    return false
  }
  async function importFiles(files){
    const inputs=[...files]
    if(!inputs.length)return
    if(inputs.length>64||inputs.reduce((total,f)=>total+f.size,0)>2000000)
      throw Error(label('Select up to 64 files and 2 MB in total.','اختر حتى ٦٤ ملفًا بمجموع ٢ ميغابايت.'))
    const chosen=new Map()
    for(const f of inputs){
      const name=f.name.replace(/\.txt$/i,'.tohi')
      if(!safe(name)||chosen.has(name))throw Error(label('Invalid or duplicate name · ','اسم ملف غير صالح أو مكرر · ')+name)
      chosen.set(name,await f.text())
    }
    const name=chosen.has('main.tohi')?'main.tohi':chosen.keys().next().value
    replace({entry:name,files:chosen})
    tab('code')
  }
  const validPath=s=>typeof s==='string'&&s.length<=256&&s.split('/').every(k=>k&&k===k.trim()&&!k.startsWith('.')&&!/[\\:#?%\x00-\x1f]/.test(k))
  const safe=s=>validPath(s)&&/\.tohi$/i.test(s)
  async function importFolder(list){
    const files=new Map(),media=new Map(),types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',wav:'audio/wav',mp3:'audio/mpeg',ogg:'audio/ogg',json:'text',txt:'text',csv:'text'}
    let total=0
    for(const file of list){
      const name=file.webkitRelativePath.split('/').slice(1).join('/')
      if(!validPath(name)||name.split('/').includes('node_modules'))continue
      const ext=name.split('.').pop().toLowerCase()
      const module=safe(name)
      if(!module&&!(name.startsWith('assets/')&&Object.hasOwn(types,ext)))continue
      if(files.has(name)||media.has(name)||(total+=file.size)>2000000||files.size+media.size>=64)
        throw Error(label('Use unique paths, up to 64 files and 2 MB total.','اختر حتى ٦٤ ملفًا بمجموع ٢ ميغابايت دون أسماء مكررة.'))
      if(module){files.set(name,await file.text());continue}
      if(types[ext]==='text'){
        const text=await file.text()
        if(ext==='json')JSON.parse(text)
        media.set(name,text)
      }else{
        const data=await new Promise((ok,no)=>{
          const reader=new FileReader()
          reader.onload=()=>ok(reader.result)
          reader.onerror=()=>no(reader.error)
          reader.readAsDataURL(new Blob([file],{type:types[ext]}))
        })
        media.set(name,data)
      }
    }
    if(!files.has('main.tohi'))throw Error(label('Select a project folder containing main.tohi','اختر مجلد مشروع يحتوي على main.tohi'))
    replace({entry:'main.tohi',files,assets:media})
    tab('code')
    toast(label('Project opened · ','تم فتح المشروع · ')+files.size+' + '+media.size,'s')
  }
  function create(input){
    let name=input.trim()
    if(!/\.tohi$/i.test(name))name+='.tohi'
    if(!safe(name)||docs.has(name)||docs.size>=64)return false
    remember();docs.set(name,'');open(name)
    return true
  }
  function changeEntry(){
    remember()
    entry=active;invalidate();draw();persist();scheduleFeedback(false)
  }
  function remove(){
    if(active===entry||!confirm(label('Remove this file from the project? ','إزالة هذا الملف من المشروع؟ ')+active))return
    backup()
    docs.delete(active);active=entry;code.value=docs.get(entry)
    invalidate();open(entry)
  }
  function options(name=entry){
    remember()
    return {entry:'./'+name,read:id=>docs.get(id.slice(2)),readAsset:id=>id.startsWith('./assets/')?assets.get(id.slice(2)):undefined}
  }
  function source(){remember();return docs.get(entry)}
  function bundle(){
    const p=TOHI.loadProgram(source(),options())
    return TOHI.bundleSource(p.units)
  }
  function format(){
    const value=TOHI.format(code.value,options(active))
    if(value!==code.value){code.setRangeText(value,0,code.value.length,'start');code.oninput()}
    tab('code')
    toast(label('Formatted · ','تم التنسيق · ')+active,'s')
  }
  return {snapshot,start,persist,remember,options,source,open,importFiles,importFolder,create,restore,single,changeEntry,remove,bundle,format,
    get active(){return active},get entry(){return entry},get names(){return [...docs.keys()]}}
})()
