const test=require('node:test'),assert=require('node:assert/strict')
const {system}=require('../native/system.cjs')
const {runTool}=require('../ai/tools.cjs')
const {compile}=require('../compiler/service.cjs')
const {createTohiVM}=require('../vm/index.cjs')
const fs=require('node:fs'),cp=require('node:child_process'),os=require('node:os'),path=require('node:path')
const sample=n=>fs.readFileSync('examples/systems/'+n+'.tohi','utf8')
const wasm=src=>new WebAssembly.Instance(new WebAssembly.Module(system(src,{},'wasm'))).exports
const run=async src=>{
 const out=[]
 await createTohiVM(compile(src),{print:v=>out.push(v)}).run()
 return out
}
test('i32 branches, nested counting loops, ternary, signed constants and early returns',()=>{
 const src=`TEACH sum(n)
 LET result BE 0
 REPEAT n TIMES
   REPEAT 4 TIMES
     NOW result IS result + 2
   ENOUGH
   IF result > 16
     GIVE ME BACK -2147483648
   ELSE
     NOW n IS 0
   ENOUGH
 ENOUGH
 GIVE ME BACK result > 0 ? result : -1
ENOUGH`
 const m=wasm(src)
 assert.deepEqual([-1,0,1,2,3].map(m.sum),[-1,-1,8,16,-2147483648])
 assert.throws(()=>system(src+'\nTEACH kernel() = sum(2)',{},'kernel64'),/literal/)
 const iq=wasm('سوي inc(س)\nخلي ن = س + ١\nاذا ن > ٤\nرجع ن\nبس\nرجع ٠\nبس')
 assert.equal(iq.inc(5),6)
 assert.equal(iq.inc(-2),0)
})
test('private i32 words and FIFO wrap, saturation and isolation',async()=>{
 const src=sample('dispatch')+'\nTEACH poke(i,v) = RAM_WRITE(i,v)\nTEACH peek(i) = RAM_READ(i)'
 const a=wasm(src),b=wasm(src)
 assert.equal(a.kernel(),75)
 assert.equal(a.schedule(),123123)
 a.queueClear()
 for(let i=0;i<64;i++)assert.equal(a.queuePush(i+100),1)
 assert.equal(a.queuePush(9),0)
 for(let i=0;i<64;i++)assert.equal(a.queuePop(),i+100)
 assert.equal(a.queueSize(),0)
 assert.equal(a.poke(1023,-7),-7)
 assert.equal(a.poke(1024,4),0)
 assert.equal(a.poke(-1,12),0)
 assert.equal(a.peek(-1),0)
 assert.equal(a.peek(1023),-7)
 assert.equal(b.peek(1023),0)
 assert.ok(!('memory' in a))
 assert.deepEqual(await run(src+'\nSAY kernel()\nSAY schedule()\nSAY poke(-1,7)\nSAY peek(1023)'),[75,123123,0,-5])
})
test('systems diagnostics reject missing returns, leaking locals, excessive work, cycles and invalid interfaces',()=>{
 for(const src of [
  'TEACH kernel()\nIF true\nGIVE ME BACK 7\nENOUGH\nENOUGH',
  'TEACH kernel()\nIF true\nLET x BE 2\nENOUGH\nGIVE ME BACK x\nENOUGH',
  'TEACH kernel()\nREPEAT 65535 TIMES\nREPEAT 100 TIMES\nLET n BE 2\nENOUGH\nENOUGH\nGIVE ME BACK 1\nENOUGH',
  'TEACH kernel() = other()\nTEACH other() = kernel()',
  'TEACH kernel() = RAM_READ(0,2)',
  'TEACH cell(x,y,s) = s'
 ])assert.throws(()=>system(src,{},'kernel64'))
 assert.throws(()=>system(sample('core'),{},'console'))
})
test('Monitor transitions are deterministic on the VM and WebAssembly',async()=>{
 const src=sample('monitor'),m=wasm(src)
 let state=m.init()
 const expected=[],commands=['LET s BE init()']
 for(const key of [57,48,48,48,28,19]){
  state=m.step(state,key)
  commands.push('NOW s IS step(s, '+key+')','SAY s')
  expected.push(state,m.blocksUsed(),m.queueSize(),m.result(0),m.result(1),m.result(2))
  commands.push("SAY blocksUsed()","SAY queueSize()","SAY result(0)","SAY result(1)","SAY result(2)")
  for(const [x,y] of [[3,1],[40,5],[50,21],[50,10],[61,14]]){
   commands.push('SAY cell('+x+','+y+',s)');expected.push(m.cell(x,y,state))
  }
 }
 assert.deepEqual(await run(src+'\n'+commands.join('\n')),expected)
})
test('MCP and CLI target coverage checks are read-only and diagnose unsupported targets',t=>{
 const source=sample('monitor')
 const report=runTool('tohi_matrix',{source})
 assert.equal(report.checks.length,10)
 for(const target of ['kernel','kernel64','console','s','wasm','arm64','riscv64']){
  assert.ok(report.checks.find(x=>x.target===target).bytes>0)
  assert.ok(runTool('tohi_build_check',{source,target}).ok)
 }
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'matrix-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 fs.writeFileSync(path.join(dir,'main.tohi'),source)
 const cli=cp.execFileSync(process.execPath,[path.resolve('cli/tohi.cjs'),'matrix','.','--json'],{cwd:dir})
 assert.deepEqual(JSON.parse(cli),JSON.parse(JSON.stringify(report)))
 assert.deepEqual(fs.readdirSync(dir),['main.tohi'])
 assert.equal(report.checks.find(x=>x.target==='linux').ok,false)
})
test('block pool rejects exhaustion, misalignment and duplicate release, clears reused blocks',()=>{
 const m=wasm(sample('dispatch')+'\nTEACH save(i,v) = RAM_WRITE(i,v)\nTEACH readBack(i) = RAM_READ(i)')
 const blocks=Array.from({length:16},()=>m.blockAlloc())
 assert.deepEqual(blocks,Array.from({length:16},(_,i)=>128+i*32))
 assert.equal(m.blocksUsed(),16)
 assert.equal(m.blockAlloc(),-1)
 assert.equal(m.save(129,77),77)
 for(const i of [-1,0,127,129,640,1024])assert.equal(m.blockFree(i),0)
 assert.equal(m.blockFree(128),1)
 assert.equal(m.blockFree(128),0)
 assert.equal(m.blockAlloc(),128)
 assert.equal(m.readBack(129),0)
})
test('worker outputs match independent reference calculations, all blocks released',()=>{
 const m=wasm(sample('monitor'))
 for(let pass=0;pass<3;pass++){
  let s=m.init()
  const input=Array.from({length:96},(_,i)=>(i*73+19)%256)
  for(let i=0;i<36;i++){
   s=m.step(s,57)
   assert.equal(m.lastTask(),i%3)
  }
  assert.equal(m.queueSize(),0)
  assert.equal(m.blocksUsed(),0)
  assert.equal(m.result(0),input.reduce((a,v)=>Math.floor((3*a+v)/4),0))
  assert.equal(m.result(1),input.filter(x=>x>=192).length)
  assert.equal(m.result(2),input.slice(-32).reduce((a,b)=>a+b,0))
 }
 const str=wasm('TEACH at(i) = ASCII_AT("abc", i)')
 assert.deepEqual([-1,0,1,2,3].map(str.at),[0,97,98,99,0])
})
test('wasm-app templates embed exactly one validated binary without evaluating HTML',t=>{
 const {make}=require('../cli/build.cjs')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'app-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const template=path.join(dir,'index.html.in'),dest=path.join(dir,'app.html')
 const build=fast=>make({target:'wasm-app',file:'main.tohi',src:sample('dispatch'),options:{},template,dest,fast})
 for(const html of ['missing','__WASM____WASM__']){
  fs.writeFileSync(template,html)
  assert.throws(()=>build(false),/exactly one/)
  assert.equal(fs.existsSync(dest),false)
 }
 fs.writeFileSync(template,'__WASM__')
 assert.ok(build(true).bytes>0)
 assert.equal(fs.existsSync(dest),false)
 build(false)
 assert.equal(WebAssembly.validate(Buffer.from(fs.readFileSync(dest,'utf8'),'base64')),true)
 assert.throws(()=>build(false),/exists/)
})
