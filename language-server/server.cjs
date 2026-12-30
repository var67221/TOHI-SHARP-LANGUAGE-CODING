#!/usr/bin/env node
// LSP 3.17 over stdio. Full text synchronization, UTF-16 document positions.
const {diagnostics, format, layout, closeBlocks}=require('../compiler/service.cjs')
const {optionsFor,analyze}=require('./features.cjs')
function serve(input=process.stdin,output=process.stdout){
  const files=new Map(),versions=new Map(),cache=new Map()
  const features=uri=>{
    if(!cache.has(uri))cache.set(uri,analyze(uri,files))
    return cache.get(uri)
  }
  function publish(uri){
    send({method:'textDocument/publishDiagnostics',params:{uri,version:versions.get(uri),
      diagnostics:files.has(uri)?diagnostics(files.get(uri),optionsFor(uri,files)):[]}})
  }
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
          textDocumentSync:{openClose:true,change:1,save:true},hoverProvider:true,completionProvider:{resolveProvider:false,triggerCharacters:['"',"'"]},
          codeActionProvider:{codeActionKinds:['quickfix']},definitionProvider:true,referencesProvider:true,documentSymbolProvider:true,
          signatureHelpProvider:{triggerCharacters:['(',',','،'],retriggerCharacters:[',','،']},
          foldingRangeProvider:true,documentFormattingProvider:true}})
        case 'shutdown':stopped=true;return reply(null)
        case 'textDocument/didClose':
        case 'textDocument/didOpen':
        case 'textDocument/didSave':
        case 'textDocument/didChange':{
          cache.clear()
          if(method.endsWith('Close')){files.delete(uri);versions.delete(uri)}
          else if(!method.endsWith('Save')){
            files.set(uri,p.contentChanges?.at(-1)?.text??p.textDocument.text)
            versions.set(uri,p.textDocument.version)
          }
          publish(uri)
          for(const [key,text] of files)if(key!==uri&&/^\s*(?:USE|جيب|استعمل|استخدم)\s+/m.test(text))publish(key)
          return
        }
        case 'textDocument/codeAction':{
          if(p.context?.only&&!p.context.only.includes('quickfix'))return reply([])
          const problems=(p.context?.diagnostics||[]).filter(d=>d.source==='TOHI#'&&d.code==='002')
          if(!problems.length)return reply([])
          const fix=closeBlocks(text,optionsFor(uri,files))
          if(!fix)return reply([])
          const {range,newText,endings}=fix
          const title='Close blocks · إغلاق الكتل ('+endings.join(', ')+')'
          return reply([{title,kind:'quickfix',isPreferred:true,diagnostics:problems,edit:{changes:{[uri]:[{range,newText}]}}}])
        }
        case 'textDocument/completion':return reply(features(uri).at(p.position).completion())
        case 'textDocument/hover':return reply(features(uri).at(p.position).hover())
        case 'textDocument/signatureHelp':return reply(features(uri).at(p.position).signature())
        case 'textDocument/definition':return reply(features(uri).at(p.position).definition())
        case 'textDocument/references':return reply(features(uri).at(p.position).references(p.context?.includeDeclaration))
        case 'textDocument/documentSymbol':return reply(features(uri).outline())
        case 'textDocument/foldingRange':{
          try{return reply(layout(text).ranges)}catch{return reply([])}
        }
        case 'textDocument/formatting':{
          const options=optionsFor(uri,files)
          if(diagnostics(text,options).length)return reply([])
          const rows=text.split('\n')
          return reply([{range:{start:{line:0,character:0},end:{line:rows.length-1,character:rows.at(-1).length}},newText:format(text,options)}])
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
