const {compile,format}=require('../compiler/service.cjs')
const {project}=require('../compiler/project.cjs')
const {validate,make}=require('../cli/build.cjs')
const {web}=require('../cli/tohi.cjs')
const {disassemble}=require('../compiler/index.cjs')
process.parentPort.on('message',({data})=>{
 const {op,src,file,virtual,buffers}=data
 try{
  const options=virtual?{}:project(file,new Map(buffers))
  let value
  if(op==='build')value=make({...data,options})
  else if(op==='format')value=format(src,options)
  else if(op==='asm')value=disassemble(compile(src,options)).slice(0,50000)
  else if(op==='run')value=web(compile(src,options))
  else value=validate(src,options,data.target||'vm')
  process.parentPort.postMessage({ok:true,value})
 }catch(e){process.parentPort.postMessage({ok:false,line:e.importLine||e.line||1,error:String(e.message).slice(0,1800)})}
})
