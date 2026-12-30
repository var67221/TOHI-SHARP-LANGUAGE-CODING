#!/usr/bin/env node
// MCP stdio uses newline-delimited JSON-RPC, unlike LSP's Content-Length frames.
const fs=require('node:fs')
const path=require('node:path')
const {Worker}=require('node:worker_threads')
const {tools}=require('./tools.cjs')
const {names,assets}=require('./install.cjs')
const {libraries}=require('../compiler/index.cjs')
const {version}=require('../package.json')
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
function resources(){
  const entries=new Map()
  for(const name of names)for(const file of assets(name)){
    const uri='tohi://skills/'+file.split(path.sep).join('/')
    entries.set(uri,{uri,name:file,mimeType:file.endsWith('.md')?'text/markdown':'text/plain',
      text:fs.readFileSync(path.join(__dirname,'skills',file),'utf8')})
  }
  for(const [name,text] of Object.entries(libraries)){
    const uri='tohi://lib/'+name+'.tohi'
    entries.set(uri,{uri,name:name+'.tohi',mimeType:'text/plain',text})
  }
  return entries
}
function serve(input=process.stdin,output=process.stdout){
  const catalog=resources(),active=new Map()
  let ready=false
  function send(obj){output.write(JSON.stringify({jsonrpc:'2.0',...obj})+'\n')}
  function dispatch(msg){
    if(!msg||msg.jsonrpc!=='2.0'||typeof msg.method!=='string')return send({id:null,error:{code:-32600,message:'Invalid request'}})
    const {id,method,params={}}=msg
    if(id===undefined){
      if(method==='notifications/cancelled')active.get(params?.requestId)?.cancel()
      return
    }
    const result=data=>send({id,result:data})
    const error=(code,message)=>send({id,error:{code,message}})
    if(method==='initialize'){
      ready=true
      return result({protocolVersion:versions.includes(params?.protocolVersion)?params.protocolVersion:versions[0],
        serverInfo:{name:'tohi',version},capabilities:{tools:{},resources:{}},
        instructions:'TOHI# compiler inspection only. Supply source strings. Programs and exported binaries are never executed.'})
    }
    if(method==='ping')return result({})
    if(!ready)return error(-32002,'Initialize first')
    if(method==='tools/list')return result({tools})
    if(method==='resources/list')return result({resources:[...catalog.values()].map(({uri,name,mimeType})=>({uri,name,mimeType}))})
    if(method==='resources/templates/list')return result({resourceTemplates:[]})
    if(method==='resources/read'){
      const item=catalog.get(params?.uri)
      if(!item)return error(-32002,'Unknown TOHI# resource')
      const {uri,mimeType,text}=item
      return result({contents:[{uri,mimeType,text}]})
    }
    if(method!=='tools/call')return error(-32601,'Unknown method')
    if(!tools.some(t=>t.name===params?.name))return error(-32602,'Unknown tool')
    if(active.has(id)||active.size>=4)return error(-32001,'Too many pending calls or duplicate id')
    // A pathological parse cannot stall the host or other callers indefinitely.
    // SEA workers cannot inherit the parent VFS. Use the fixed bundled compiler,
    // never user-supplied text, as the worker entry point.
    const embedded=require('node:sea').isSea()
    const worker=new Worker(embedded?fs.readFileSync(path.join(__dirname,'embedded-worker.cjs'),'utf8'):path.join(__dirname,'worker.cjs'),{
      eval:embedded,
      workerData:{name:params.name,args:params.arguments},
      resourceLimits:{maxOldGenerationSizeMb:96,maxYoungGenerationSizeMb:16,stackSizeMb:4}
    })
    const finish=(reply)=>{
      if(active.get(id)?.worker!==worker)return
      active.delete(id)
      clearTimeout(timer)
      worker.terminate()
      if(reply)result(reply)
    }
    const stop=()=>finish({isError:true,content:[{type:'text',text:'Compiler worker exceeded its time or resource limit.'}]})
    const timer=setTimeout(stop,5000)
    active.set(id,{worker,cancel:()=>finish()})
    worker.once('message',finish)
    worker.once('error',stop)
    worker.once('exit',stop)
  }
  let pending='',skip=false
  input.setEncoding('utf8')
  input.on('data',chunk=>{
    const parts=chunk.split('\n')
    for(let i=0;i<parts.length;i++){
      if(!skip)pending+=parts[i]
      if(pending.length>524288){skip=true;pending=''}
      if(i===parts.length-1)break
      if(skip)send({id:null,error:{code:-32600,message:'Request exceeds 512 Ki characters'}})
      else if(pending.trim()){
        try{dispatch(JSON.parse(pending))}
        catch{send({id:null,error:{code:-32700,message:'Invalid request'}})}
      }
      pending='';skip=false
    }
  })
}
module.exports={serve}
if(require.main===module)serve()
