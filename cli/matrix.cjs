// Compile-only coverage. Do not package, sign, execute, or infer runtime success.
const targets=['vm','exe','linux','wasm','s','arm64','riscv64','kernel','kernel64','console']
function matrix(src,options={}){
 const {validate}=require('./build.cjs')
 const checks=targets.map(target=>{
  try{return {target,ok:true,...validate(src,options,target)}}
  catch(e){return {target,ok:false,message:e.message,line:e.line,file:e.file}}
 })
 return {version:require('../package.json').version,stage:'compile',ok:checks.some(c=>c.ok),checks}
}
function command(args){
 const fs=require('node:fs')
 const {project,entryFile}=require('../compiler/project.cjs')
 const rest=args.filter(a=>!['--json','--locked'].includes(a))
 if(rest.length!==1||rest[0].startsWith('-'))throw Error('tohi matrix main.tohi [--json] [--locked]')
 const file=entryFile(rest[0])
 const result=matrix(fs.readFileSync(file,'utf8'),project(file,undefined,{locked:args.includes('--locked')}))
 if(args.includes('--json'))console.log(JSON.stringify(result))
 else {
  console.log('TOHI# '+result.version+' · Compile only · packaging and execution are separate')
  for(const c of result.checks)console.log(c.target.padEnd(10)+(c.ok?'OK   '+(c.bytes?c.bytes+' bytes':c.instructions+' instructions'):'--   '+c.message))
 }
 if(!result.ok)process.exitCode=1
}
module.exports={matrix,command}
