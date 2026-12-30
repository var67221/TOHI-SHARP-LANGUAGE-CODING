const {app,BrowserWindow,dialog,ipcMain,utilityProcess,session,Menu}=require('electron')
const fs=require('node:fs'),path=require('node:path')
const {randomUUID}=require('node:crypto')
const {pathToFileURL}=require('node:url')
const {docs}=require('../language-server/catalog.cjs')
const {suffix}=require('../cli/build.cjs')
const {assist}=require('../cli/intelligence.cjs')
const home=path.join(__dirname,'index.html')
let win,dirty=false,busy=false,asking=false
const paths=new Map(),opened=new Map()
const filter=[{name:'TOHI#',extensions:['tohi']}]
const fileInfo=f=>{
 const abs=path.resolve(f)
 if(!abs.toLowerCase().endsWith('.tohi'))throw Error('Expected a .tohi file')
 const id=Array.from(paths).find(([,v])=>v===abs)?.[0]||randomUUID()
 paths.set(id,abs)
 return {id,name:path.basename(abs)}
}
function read(id){
 const file=paths.get(id)
 if(!file)throw Error('Open a file first')
 const st=fs.lstatSync(file)
 if(st.isSymbolicLink()||!st.isFile()||st.size>1048576)throw Error('Select a regular .tohi file up to 1 MiB')
 const src=fs.readFileSync(file,'utf8')
 opened.set(id,src)
 return {id,name:path.basename(file),src}
}
const examples={budget:'budget',art:'tigris',core:'systems/core',orbit:'orbit',library:'library',functions:'functions'}
function example(key){
 if(!Object.hasOwn(examples,key))throw Error('Unknown example')
 return {name:path.basename(examples[key])+'.tohi',src:fs.readFileSync(path.join(__dirname,'../examples',examples[key]+'.tohi'),'utf8')}
}
function compileTask(data){
 return new Promise((resolve,reject)=>{
  const child=utilityProcess.fork(path.join(__dirname,'worker.cjs'),[],{execArgv:['--max-old-space-size=256'],serviceName:'TOHI Compiler'})
  let finished=false
  const timer=setTimeout(()=>finish(null,Error('Compiler timeout')),data.op==='build'?600000:10000)
  function finish(value,error){
   if(finished)return
   finished=true;clearTimeout(timer);child.kill()
   if(error)reject(error);else resolve(value)
  }
  child.once('message',r=>finish(r))
  child.once('exit',()=>finish(null,Error('Compiler process ended')))
  child.once('spawn',()=>child.postMessage(data))
 })
}
const handler=async(op,a)=>{
 if(op==='init')return {docs:[...docs.values()],starter:example('budget'),targets:suffix}
 if(op==='dirty'){dirty=Boolean(a);return}
 if(op==='example')return example(a)
 if(op==='open'||op==='folder'){
  const r=await dialog.showOpenDialog(win,{properties:[op==='open'?'openFile':'openDirectory'],filters:filter})
  if(r.canceled)return null
  const f=r.filePaths[0]
  if(op==='open')return read(fileInfo(f).id)
  const files=[],pending=[f]
  let scanned=0
  while(pending.length&&files.length<500&&scanned++<128){
   const dir=pending.shift()
   for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(entry.name.startsWith('.')||entry.isSymbolicLink()||entry.name==='node_modules')continue
    const name=path.join(dir,entry.name)
    if(entry.isDirectory()&&pending.length<128)pending.push(name)
    if(entry.isFile()&&name.endsWith('.tohi'))files.push({...fileInfo(name),name:path.relative(f,name)})
    if(files.length===500)break
   }
  }
  return {name:path.basename(f),files}
 }
 if(op==='read')return read(a)
 if(op==='assist'){
  if(asking)throw Error('Request in progress')
  asking=true
  try{return await assist(a)}finally{asking=false}
 }
 if(typeof a?.src!=='string'||a.src.length>1048576)throw Error('File size limit')
 const name=path.basename(a.name||'main.tohi'),file=paths.get(a.id)
 if(op==='save'||op==='saveAs'){
  if(op==='save'&&file&&opened.has(a.id)){
   if(fs.lstatSync(file).isSymbolicLink()||fs.readFileSync(file,'utf8')!==opened.get(a.id))throw Error('File changed on disk. Save As a new file.')
   fs.writeFileSync(file,a.src)
   return read(a.id)
  }
  const r=await dialog.showSaveDialog(win,{defaultPath:name,filters:filter})
  if(r.canceled)return null
  const info=fileInfo(r.filePath)
  if(fs.existsSync(r.filePath)&&fs.lstatSync(r.filePath).isSymbolicLink())throw Error('No symbolic links')
  fs.writeFileSync(r.filePath,a.src)
  return read(info.id)
 }
 if(!['run','check','build','format','asm'].includes(op))throw Error('Unknown command')
 if(busy)throw Error('Compiler busy')
 busy=true
 try{
  const data={op,file:file||name,virtual:!file,src:a.src,target:a.target,buffers:[]}
  for(const [id,src] of a.buffers||[])if(opened.has(id)&&typeof src==='string')data.buffers.push([paths.get(id),src])
  if(op==='build'){
   if(!Object.hasOwn(suffix,a.target))throw Error('Unknown target')
   if(a.release===true&&['apk','aab'].includes(a.target)){
    Object.assign(data,{release:true,id:a.id,versionCode:a.versionCode,versionName:a.versionName})
   }
   const r=await dialog.showSaveDialog(win,{title:'TOHI Build · '+a.target,defaultPath:path.parse(name).name+(data.release?'-release':'')+'.'+suffix[a.target]})
   if(r.canceled)return null
   data.dest=r.filePath
   data.runner=app.isPackaged?path.join(path.dirname(process.execPath),'tohi.exe'):path.resolve(__dirname,'../../tohi.exe')
  }
  return await compileTask(data)
 }finally{busy=false}
}
app.whenReady().then(()=>{
 Menu.setApplicationMenu(null)
 session.defaultSession.setPermissionRequestHandler((_,__,cb)=>cb(false))
 session.defaultSession.setPermissionCheckHandler(()=>false)
 win=new BrowserWindow({title:'TOHI XS CODE',width:1480,height:930,minWidth:950,minHeight:620,backgroundColor:'#f6f2fb',show:false,
  webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webviewTag:false}})
 const wc=win.webContents
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('will-navigate',e=>e.preventDefault())
 wc.on('will-frame-navigate',(e,details)=>{if(!details.isMainFrame&&!['about:srcdoc','about:blank'].includes(details.url))e.preventDefault()})
 ipcMain.handle('xs',async(event,op,a)=>{
  if(event.senderFrame!==wc.mainFrame||event.senderFrame.url!==pathToFileURL(home).href)throw Error('Blocked sender')
  return handler(op,a)
 })
 win.on('close',e=>{
  if(dirty&&dialog.showMessageBoxSync(win,{message:'Discard unsaved changes? · تجاهل التغييرات غير المحفوظة؟',buttons:['Cancel','Discard'],cancelId:0,defaultId:0})!==1)e.preventDefault()
 })
 win.once('ready-to-show',()=>win.show())
 win.loadFile(home)
})
app.on('window-all-closed',()=>app.quit())
