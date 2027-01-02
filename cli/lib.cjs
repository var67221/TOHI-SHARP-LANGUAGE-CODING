const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const libs=require('../compiler/libraries.cjs')
const hash=data=>crypto.createHash('sha256').update(data).digest('hex')
const version=src=>src.match(/^NOTE TOHI [A-Z]+ (\d+\.\d+\.\d+)/)?.[1]||'1.0.0'
function regular(file){
 try{
  const s=fs.lstatSync(file)
  if(!s.isFile()||s.size>2097152)throw Error('Expected regular file up to 2 MB: '+file)
  return fs.readFileSync(file,'utf8')
 }catch(e){if(e.code!=='ENOENT')throw e}
}
function put(file,text){
 const tmp=file+'.'+crypto.randomUUID()
 fs.writeFileSync(tmp,text,{flag:'wx'})
 try{fs.renameSync(tmp,file)}finally{fs.rmSync(tmp,{force:true})}
}
module.exports=([op='list',arg,...rest])=>{
 if(op==='list')return console.log(Object.entries(libs).map(([name,src])=>name+'@'+version(src)).join('\n'))
 if(!['add','update','verify'].includes(op)||rest.length)throw Error('tohi lib list | add name | update name | verify')
 const dir=path.resolve('lib'),lockfile=path.resolve('tohi.lock.json')
 if(op!=='verify'&&!fs.existsSync(dir))fs.mkdirSync(dir)
 if(!fs.lstatSync(dir).isDirectory())throw Error('Expected local lib directory')
 const lock=JSON.parse(regular(lockfile)||'{}')
 if(!lock||Array.isArray(lock)||typeof lock!=='object')throw Error('Invalid library lock')
 const check=name=>{
  if(!/^[a-z]+$/.test(name)||!Object.hasOwn(lock,name))throw Error('Unknown package')
  const content=regular(path.join(dir,name+'.tohi'))
  if(content===undefined||hash(content)!==lock[name].sha256)throw Error('Local library missing or modified: '+name)
 }
 if(op==='verify'){
  if(!Object.keys(lock).length)throw Error('Empty library lock')
  for(const name of Object.keys(lock))check(name)
  return console.log('OK '+Object.keys(lock).length+' libraries')
 }
 if(!arg)throw Error('Expected bundled name or local file')
 if(arg==='animition'&&op==='add')arg='animation'
 if(arg==='liquidglass'&&op==='add')arg='design'
 const bundled=Object.hasOwn(libs,arg)||arg==='animition',name=bundled?arg:path.basename(arg,'.tohi')
 if(!/^[a-z]+$/.test(name)||(!bundled&&!arg.endsWith('.tohi')))throw Error('Invalid package name')
 const src=bundled?libs[name==='animition'?'animation':name]:regular(arg)
 if(!src)throw Error('No library source')
 const file=path.join(dir,name+'.tohi')
 if(op==='update')check(name)
 else if(Object.hasOwn(lock,name)||regular(file)!==undefined)throw Error('Already exists. Use lib update.')
 require('../compiler/service.cjs').compile('USE "./lib/'+name+'.tohi"',{read:id=>id==='./lib/'+name+'.tohi'?src:undefined})
 lock[name]={version:version(src),sha256:hash(src)}
 put(file,src)
 put(lockfile,JSON.stringify(lock,null,2)+'\n')
 console.log(name+'@'+version(src)+' · USE "./lib/'+name+'.tohi"')
}
