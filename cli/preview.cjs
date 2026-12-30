// Isolated compiler subprocess for the desktop editor. Input includes unsaved
// buffers. Compilation generates an HTML document without running the VM.
const {project}=require('../compiler/project.cjs')
const {compile}=require('../compiler/service.cjs')
const {web}=require('./tohi.cjs')
process.stdin.setEncoding('utf8')
let request=''
process.stdin.on('data',chunk=>{request+=chunk})
process.stdin.on('end',()=>{
  try{
    const {file,text,buffers}=JSON.parse(request)
    process.stdout.write(web(compile(text,file?project(file,new Map(buffers)):{})))
  }catch(e){
    console.error((e.file||'TOHI#')+':'+(e.line||1)+' '+e.message)
    process.exitCode=1
  }
})
