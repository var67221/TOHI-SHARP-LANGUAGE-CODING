const {test}=require('node:test')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
test('LSP stdio framing, diagnostics, folding, hover, completion and formatting',{timeout:7000},async t=>{
 const child=spawn(process.execPath,['language-server/server.cjs'])
 t.after(()=>child.kill())
 let buf=Buffer.alloc(0)
 const messages=[],waiters=[]
 child.stdout.on('data',data=>{
   buf=Buffer.concat([buf,data])
   while(buf.includes('\r\n\r\n')){
     const offset=buf.indexOf('\r\n\r\n')+4
     const size=Number(buf.toString('ascii',0,offset).match(/Length: (\d+)/)[1])
     if(buf.length<offset+size)return
     const msg=JSON.parse(buf.toString('utf8',offset,offset+size))
     buf=buf.subarray(offset+size)
     if(waiters.length)waiters.shift()(msg);else messages.push(msg)
   }
 })
 function send(method,params,id){
   const raw=JSON.stringify({jsonrpc:'2.0',method,params,id})
   child.stdin.write('Content-Length: '+Buffer.byteLength(raw)+'\r\n\r\n')
   child.stdin.write(raw)
   return messages.length?Promise.resolve(messages.shift()):new Promise(resolve=>waiters.push(resolve))
 }
 assert.equal((await send('initialize',{},1)).result.capabilities.hoverProvider,true)
 const textDocument={uri:'file:///one.tohi',version:1,text:'لف i من 1 الى 3\nگول i\nبس'}
 assert.deepEqual((await send('textDocument/didOpen',{textDocument})).params.diagnostics,[])
 const p={textDocument,position:{line:1,character:1}}
 assert.match((await send('textDocument/hover',p,2)).result.contents.value,/Print/)
 assert.ok((await send('textDocument/completion',p,3)).result.some(x=>x.label==='خلي'))
 assert.equal((await send('textDocument/foldingRange',p,4)).result.length,1)
 assert.match((await send('textDocument/formatting',p,5)).result[0].newText,/  گول/)
 const change={textDocument:{uri:textDocument.uri,version:2},contentChanges:[{text:'كرر 3 مرات'}]}
 assert.equal((await send('textDocument/didChange',change)).params.diagnostics.length,1)
 assert.equal((await send('textDocument/didClose',p)).params.diagnostics.length,0)
 assert.equal((await send('shutdown',{},6)).result,null)
 send('exit',{})
})
