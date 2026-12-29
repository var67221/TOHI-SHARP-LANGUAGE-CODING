#!/usr/bin/env node
// LSP 3.17 over stdio. Full text synchronization, UTF-16 document positions.
const {diagnostics, format, layout}=require('../compiler/service.cjs')
const {symbols}=require('./catalog.cjs')
function serve(input=process.stdin,output=process.stdout){
  const files=new Map()
  let stopped=false,buffer=Buffer.alloc(0)
  function send(data){
    const body=JSON.stringify({jsonrpc:'2.0',...data})
    output.write('Content-Length: '+Buffer.byteLength(body)+'\r\n\r\n'+body)
  }
  function dispatch({id,method,params:p={}}){
    const uri=p.textDocument?.uri
    const reply=result=>send({id,result})
    const fail=(code,message)=>{if(id!==undefined)send({id,error:{code,message}})}
    if(method==='exit'){process.exit(stopped?0:1)}
    if(stopped)return fail(-32600,'Server shutting down')
    const text=files.get(uri)||''
    try{
      switch(method){
        case 'initialize':return reply({serverInfo:{name:'TOHI#',version:require('../package.json').version},capabilities:{
          textDocumentSync:{openClose:true,change:1},hoverProvider:true,completionProvider:{resolveProvider:false},
          foldingRangeProvider:true,documentFormattingProvider:true}})
        case 'shutdown':stopped=true;return reply(null)
        case 'textDocument/didClose':
        case 'textDocument/didOpen':
        case 'textDocument/didChange':{
          const closed=method.endsWith('Close')
          if(closed)files.delete(uri)
          else files.set(uri,p.contentChanges?.at(-1)?.text??p.textDocument.text)
          return send({method:'textDocument/publishDiagnostics',params:{uri,version:p.textDocument.version,
            diagnostics:closed?[]:diagnostics(files.get(uri))}})
        }
        case 'textDocument/completion':
          return reply([...symbols(text).values()].map(({label,detail,example})=>({label,kind:14,detail,documentation:example})))
        case 'textDocument/hover':{
          const row=text.split(/\r?\n/)[p.position.line]||''
          const pos=p.position.character
          const word=/[\p{L}\p{N}_]/u
          for(const d of [...symbols(text).values()].sort((a,b)=>b.label.length-a.label.length)){
            let i=row.indexOf(d.label)
            while(i!==-1){
              const end=i+d.label.length
              if(i<=pos&&end>=pos&&!word.test(row[i-1]||'')&&!word.test(row[end]||''))
                return reply({contents:{kind:'plaintext',value:[d.label,d.detail,d.example].filter(Boolean).join('\n')}})
              i=row.indexOf(d.label,i+1)
            }
          }
          return reply(null)
        }
        case 'textDocument/foldingRange':return reply(layout(text).ranges)
        case 'textDocument/formatting':{
          if(diagnostics(text).length)return reply([])
          const rows=text.split('\n')
          return reply([{range:{start:{line:0,character:0},end:{line:rows.length-1,character:rows.at(-1).length}},newText:format(text)}])
        }
        default:return fail(-32601,'Method not found')
      }
    }catch(e){fail(-32603,e.message)}
  }
  input.on('data',chunk=>{
    buffer=Buffer.concat([buffer,chunk])
    for(;;){
      const sep=buffer.indexOf('\r\n\r\n')
      if(sep<0)return
      const size=Number(buffer.toString('ascii',0,sep).match(/^Content-Length:\s*(\d+)/im)?.[1])
      if(!Number.isSafeInteger(size)||size>32*1024*1024){input.destroy();return}
      const end=sep+4+size
      if(buffer.length<end)return
      const raw=buffer.toString('utf8',sep+4,end)
      buffer=buffer.subarray(end)
      try{dispatch(JSON.parse(raw))}catch{send({id:null,error:{code:-32700,message:'Invalid JSON'}})}
    }
  })
}
module.exports={serve}
if(require.main===module)serve()
