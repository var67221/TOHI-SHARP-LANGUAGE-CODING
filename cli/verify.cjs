// Record the inputs actually read by the linker, including nested modules and assets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {project}=require('../compiler/project.cjs')
const {compile}=require('../compiler/service.cjs')
const hash=x=>crypto.createHash('sha256').update(x).digest('hex')
const version=require('../package.json').version
async function changed(dir,run){
 const names=fs.readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()&&/\.test\.tohi$/i.test(f.name)).map(f=>f.name).sort()
 if(!names.length)throw Error('No *.test.tohi files in '+dir)
 const cache=path.join(dir,'.tohi-tests.json')
 let old={}
 try{if(fs.lstatSync(cache).isFile())old=JSON.parse(fs.readFileSync(cache,'utf8'))}catch{}
 const tests={},report={passed:[],failed:[],skipped:[]}
 for(const name of names){
  try{
   const file=path.join(dir,name),p=project(file),src=fs.readFileSync(file,'utf8')
   const entry=hash(src),inputs=[],previous=old?.version===version&&old.tests?.[name]
   if(previous?.entry===entry&&Array.isArray(previous.inputs)&&previous.inputs.every(item=>{
    try{
     const [kind,id,digest]=item
     if(!['read','readAsset'].includes(kind)||typeof id!=='string'||!id.startsWith('./'))return false
     return hash(p[kind](id))===digest
    }catch{return false}
   })){
    tests[name]=previous;report.skipped.push(name);continue
   }
   for(const kind of ['read','readAsset']){
    const read=p[kind]
    p[kind]=id=>{const value=read(id);if(value!=null)inputs.push([kind,id,hash(value)]);return value}
   }
   await run(compile(src,p))
   tests[name]={entry,inputs};report.passed.push(name)
  }catch(e){report.failed.push(name);console.error(name,e.message)}
 }
 if(fs.existsSync(cache)&&!fs.lstatSync(cache).isFile())throw Error('Invalid cache path')
 const tmp=cache+'.'+crypto.randomUUID()
 fs.writeFileSync(tmp,JSON.stringify({version,tests}),{flag:'wx'})
 fs.renameSync(tmp,cache)
 console.log(JSON.stringify(report))
 if(report.failed.length)process.exitCode=1
}
async function probe(args,run){
 const [file,fn,n='100',seed='17']=args
 if(args.length>4||!/^[_\p{L}][\p{L}\p{N}_]*$/u.test(fn||'')||!file||
 !Number.isInteger(+n)||+n<1||+n>10000||!Number.isSafeInteger(+seed))throw Error('tohi probe file.tohi predicate [1..10000] [seed]')
 const src=fs.readFileSync(file,'utf8'),p=project(file)
 const bundle=compile(src,p)
 if(!bundle.functions.some(f=>f.name===fn&&f.params?.length===1))throw Error('Expected one argument for '+fn)
 let state=+seed>>>0
 async function trial(x){
  const b=compile(src+'\nASSERT '+fn+'('+x+'), "PROBE_FALSE"\n',p)
  try{await run(b);return true}catch(e){if(!e.message.includes('PROBE_FALSE'))throw e;return false}
 }
 for(let i=0;i<+n;i++){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  let x=[0,1,-1,32767,-32768][i]??(state>>>16)-32768
  if(await trial(x))continue
  const original=x
  for(let step=32768;step;step>>=1){
   const next=x-Math.sign(x)*step
   if(Math.abs(next)<Math.abs(x)&&!await trial(next))x=next
  }
  throw Error(JSON.stringify({predicate:fn,seed:+seed,trial:i+1,original,counterexample:x}))
 }
 console.log(JSON.stringify({predicate:fn,seed:+seed,passed:+n}))
}
module.exports={changed,probe}
