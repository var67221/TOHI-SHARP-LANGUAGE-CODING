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
 const problems=(await send('textDocument/didChange',change)).params.diagnostics
 assert.equal(problems.length,1)
 const actions=await send('textDocument/codeAction',{...p,context:{diagnostics:problems}},7)
 assert.equal(actions.result[0].kind,'quickfix')
 assert.equal(actions.result[0].edit.changes[textDocument.uri][0].newText,'\nبس')
 assert.equal((await send('textDocument/didClose',p)).params.diagnostics.length,0)
 assert.equal((await send('shutdown',{},6)).result,null)
 // Wait for the server to leave on its own. Killing it while the last message is
 // still being written raises a stray pipe error on Windows.
 send('exit',{})
 const [code]=await require('node:events').once(child,'exit')
 assert.equal(code,0)
})

test('UTF-16 definitions, references, outlines, Arabic signature help and unsaved modules',()=>{
 const {analyze}=require('../language-server/features.cjs')
 const {pathToFileURL}=require('node:url')
 const uri=pathToFileURL('/tmp/main.tohi').href,lib=pathToFileURL('/tmp/دوال.tohi').href
 const text='جيب "./دوال.tohi"\nخلي س = ٢\nگول ضعف(س، ٣)\nگول "ضعف"\n# ضعف\nسوي اطبعها(س)\n  گول س\nبس'
 const files=new Map([[uri,text],[lib,'سوي ضعف(قيمة، عامل) = قيمة × عامل']])
 const index=analyze(uri,files),point=(line,character)=>index.at({line,character})
 assert.equal(point(0,9).definition().uri,lib)
 assert.equal(point(2,5).definition().uri,lib)
 assert.equal(point(2,5).references(true).length,2)
 assert.equal(point(2,5).references(false).length,1)
 assert.equal(point(3,6).hover(),null)
 assert.equal(point(6,6).definition().range.start.line,5)
 assert.equal(point(1,4).references(true).length,2)
 assert.equal(point(2,12).signature().activeParameter,1)
 assert.deepEqual(index.outline().map(x=>x.name),['س','اطبعها'])
 files.set(uri,'USE "numbers"\nSAY gcd(1, MIN(4, 3), ')
 const incomplete=analyze(uri,files).at({line:1,character:99})
 assert.equal(incomplete.signature().signatures[0].label,'gcd(a, b)')
 assert.equal(incomplete.signature().activeParameter,1)
 files.set(uri,'USE "ge')
 assert.ok(analyze(uri,files).at({line:0,character:7}).completion().some(x=>x.label==='geometry'))
})

test('a file URI with no local path is still checked instead of silencing the server',()=>{
 const {optionsFor}=require('../language-server/features.cjs')
 const uri='file://remote-host:bad/one.tohi'
 assert.deepEqual(optionsFor(uri,new Map([[uri,'SAY 1']])),{})
})
