const fs=require('node:fs'),path=require('node:path')
const {compile}=require('../compiler/service.cjs')
const {bundleSource,loadProgram,disassemble}=require('../compiler/index.cjs')
const {project}=require('../compiler/project.cjs')
const {system}=require('../native/system.cjs')
const native=require('../native/cli.cjs')
const suffix={linux:'run',exe:'exe',html:'html',vm:'tohib',asm:'asm.txt',source:'bundle.tohi',s:'s',arm64:'arm64.s',riscv64:'riscv64.s',kernel:'elf',kernel64:'x64.elf',console:'console.html',wasm:'wasm','wasm-app':'app.html',android:'android',apk:'apk',aab:'aab',ios:'ios',ipa:'ipa',site:'site',pwa:'web'}
const aliases={web:'html',win:'exe',windows:'exe',elf:'linux',assembly:'s',bytecode:'vm',bundle:'source'}
function validate(src,options,target){
 if(target==='linux')return {bytes:native(src,options).out.length}
 if(['console','s','arm64','riscv64','kernel','kernel64','wasm'].includes(target)){
  const bytes=system(src,options,target)
  if(target==='wasm'&&!WebAssembly.validate(bytes))throw Error('Invalid WASM output')
  return {bytes:bytes.length}
 }
 const bundle=compile(src,options)
 if(target==='exe')require('./tohi.cjs').checkTerminal(bundle)
 return {instructions:bundle.stats.optOps,functions:bundle.functions.length}
}
function windows(bundle,runner){
 require('./tohi.cjs').checkTerminal(bundle)
 const exe=runner||process.env.TOHI_WINDOWS_RUNNER||(process.platform==='win32'&&require('node:sea').isSea()?process.execPath:path.resolve(__dirname,'../dist/tohi.exe'))
 if(!fs.existsSync(exe))throw Error('Use the Windows tohi.exe distribution or set TOHI_WINDOWS_RUNNER to that file')
 const base=fs.readFileSync(exe)
 if(base.toString('ascii',0,2)!=='MZ'||!base.includes('TOHI-VM-APP!'))throw Error('Invalid TOHI Windows runner')
 const data=require('node:v8').serialize(bundle)
 if(data.length>33554432)throw Error('Application exceeds 32 MiB')
 const len=Buffer.alloc(4);len.writeUInt32LE(data.length)
 return Buffer.concat([base,data,len,Buffer.from('TOHI-VM-APP!')])
}
function product(src,opts,target,name,id,runner,android){
 if(target==='linux')return Buffer.from(native(src,opts).out)
 if(['console','kernel','kernel64','s','arm64','riscv64','wasm'].includes(target))return system(src,opts,target)
 if(target==='source')return bundleSource(loadProgram(src,opts).units)
 const bundle=compile(src,opts)
 if(target==='exe')return windows(bundle,runner)
 if(target==='asm')return disassemble(bundle)
 if(target==='vm')return JSON.stringify({format:'tohi-bytecode-1',bundle})
 const html=require('./tohi.cjs').web(bundle)
 if(target==='html')return html
 if(target==='site'){
  const match=html.match(/<style>([\s\S]*?)<\/style>\s*<body>\s*<script>([\s\S]*)<\/script>/)
  if(!match)throw Error('Unexpected Web VM template')
  return {'index.html':html.replace(match[0],'<link rel="stylesheet" href="./style.css"><body><script src="./app.js"></script>'),
    'style.css':match[1]+'\n/* Override TOHI DESIGN here */\n',
    'app.js':match[2]}
 }
 if(target==='pwa')return {
  'index.html':html.replace('<style>','<link rel="manifest" href="./manifest.webmanifest"><script>if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js")</script><style>'),
  'manifest.webmanifest':JSON.stringify({name,short_name:name.slice(0,12),display:'standalone',start_url:'./index.html',icons:[{src:'icon.svg',type:'image/svg+xml',sizes:'any'}]}),
  'icon.svg':'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="36" fill="#593897"/><text x="14" y="86" fill="white" font-family="sans-serif" font-size="64">T#</text></svg>',
  'sw.js':`const key=self.registration.scope;self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg'])));self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(key))e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request))))}`}
 return require('./mobile.cjs').mobile(target,html,name,id,android)
}
function save(dest,data,mode){
 if(Buffer.isBuffer(data)||typeof data==='string')return fs.writeFileSync(dest,data,{flag:'wx',mode})
 fs.mkdirSync(dest)
 for(const [k,v] of Object.entries(data)){
  const fn=path.join(dest,k)
  fs.mkdirSync(path.dirname(fn),{recursive:true});fs.writeFileSync(fn,v,{flag:'wx'})
 }
}
function make({file,src,options,target,dest,id,template,runner,fast=false,release=false,versionCode,versionName}){
 const begin=performance.now()
 target=Object.hasOwn(aliases,target)?aliases[target]:target
 if(!Object.hasOwn(suffix,target))throw Error('Supported targets: '+Object.keys(suffix).join(', '))
 if(release&&!['apk','aab'].includes(target))throw Error('--release requires -t apk or -t aab')
 if(target==='aab'&&!release)throw Error('AAB requires --release')
 if(versionCode!==undefined||versionName!==undefined){
  if(!['apk','aab','android'].includes(target))throw Error('Version flags require an Android target')
  if(versionCode!==undefined&&(!/^[1-9][0-9]{0,9}$/.test(versionCode)||Number(versionCode)>2100000000))throw Error('Invalid --version-code')
  if(versionName!==undefined&&!/^[0-9A-Za-z][0-9A-Za-z._+-]{0,63}$/.test(versionName))throw Error('Invalid --version-name')
 }
 if(template&&target!=='wasm-app')throw Error('--template requires -t wasm-app')
 let app
 if(target==='wasm-app'){
  if(!template)throw Error('Use --template with a trusted HTML file containing __WASM__')
  const stat=fs.lstatSync(template)
  if(!stat.isFile()||stat.size>2097152)throw Error('Expected a regular template up to 2 MiB')
  const parts=fs.readFileSync(template,'utf8').split('__WASM__')
  if(parts.length!==2)throw Error('Expected exactly one __WASM__ marker')
  const bytes=system(src,options,'wasm')
  app=parts.join(bytes.toString('base64'))
  if(fast)return {ok:true,target,stage:'compile',bytes:bytes.length,ms:Math.round(performance.now()-begin)}
 }
 if(fast)return {ok:true,target,stage:'compile',...validate(src,options,target),ms:Math.round(performance.now()-begin)}
 const name=path.parse(file).name
 dest=path.resolve(dest||path.join(path.dirname(file),name+(release?'-release':'')+'.'+suffix[target]))
 if(fs.existsSync(dest))throw Error('Output exists: '+dest)
 const productData=app??product(src,options,target,name,id,runner,{release,versionCode,versionName})
 if(target==='ipa')require('./mobile.cjs').ipa(productData,dest)
 else save(dest,productData,target==='linux'?0o755:0o644)
 return {ok:true,target,output:dest,ms:Math.round(performance.now()-begin),...(release?{signing:'release'}:target==='apk'?{signing:'debug'}:{})}
}
function build(args){
 const json=args.includes('--json'),report=obj=>console.log(json?JSON.stringify(obj):obj.output||'OK '+obj.target+' · '+obj.ms+' ms')
 try{
  let locked=false,file,target,dest,id,template,fast=false,release=false,versionCode,versionName
  for(let i=0;i<args.length;i++){
   const a=args[i]
   if(a==='--locked'){locked=true;continue}
   if(a==='--json')continue
   if(a==='--release'){release=true;continue}
   if(a==='--fast'){fast=true;continue}
   if(['-o','--template','--target','-t','--id','--version-code','--version-name'].includes(a)){
    const v=args[++i];if(!v||v.startsWith('-'))throw Error('Missing value for '+a)
    if(a==='-o')dest=v
    else if(a==='--template')template=v
    else if(a==='--id')id=v
    else if(a==='--version-code')versionCode=v
    else if(a==='--version-name')versionName=v
    else target=v.toLowerCase()
   }else if(!file&&(a==='-'||!a.startsWith('-')))file=a
   else throw Error('Unexpected argument '+a)
  }
  if(!file)throw Error('tohi build file.tohi --target '+Object.keys(suffix).join('|')+' [-o path] [--fast] [--json]')
  if(fast&&dest)throw Error('--fast checks the compiler without writing files')
  target??=dest&&Object.hasOwn(suffix,path.extname(dest).slice(1).toLowerCase())?path.extname(dest).slice(1).toLowerCase():fast?'vm':'linux'
  if(file==='-'&&locked)throw Error('--locked requires a project file')
  if(file==='-'&&!fast)throw Error('stdin is allowed only for --fast')
  if(file!=='-')file=require('../compiler/project.cjs').entryFile(file)
  const result=make({file,src:fs.readFileSync(file==='-'&&fast?0:file,'utf8'),options:file==='-'?{}:project(file,undefined,{locked}),target,dest,id,template,fast,release,versionCode,versionName})
  report(result)
 }catch(e){
  if(!json)throw e
  console.log(JSON.stringify({ok:false,diagnostics:[{message:e.message,file:e.file,line:e.line||1}]}));process.exitCode=1
 }
}
module.exports={build,make,validate,suffix,save}
