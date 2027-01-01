const test=require('node:test'),assert=require('node:assert/strict')
const {createPhysics}=require('../vm/physics.cjs')
const {system}=require('../native/system.cjs')
const {createTohiVM}=require('../vm/index.cjs')
const {compile}=require('../compiler/service.cjs')
const native=require('../native/cli.cjs')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process')
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t,a+' != '+b)
test('TOHI PHYSICS fixed time stepping, gravity and bounds',()=>{
 const p=createPhysics()
 for(const fps of [30,60,120]){
  const w=p.create(10,10,9.81,1)
  const b=p.disc(w,5,1,.2,1,0,0)
  for(let i=0;i<fps;i++)p.advance(w,1/fps)
  near(p.read(w,b).vy,9.81)
  near(p.read(w,b).y,1+9.81/2,.021)
  assert.throws(()=>p.advance(w,.251))
  assert.throws(()=>p.disc(w,0,1,.5,1,0,0))
  p.drop(w);assert.throws(()=>p.read(w,b))
 }
})
test('unequal elastic discs conserve linear momentum and kinetic energy',()=>{
 const p=createPhysics(),w=p.create(10,10,0,1)
 p.disc(w,4,5,.5,2,3,0);p.disc(w,6,5,.5,1,-2,0)
 p.advance(w,.25)
 const a=p.read(w,0),b=p.read(w,1)
 near(2*a.vx+b.vx,4);near(a.vx**2+b.vx**2/2,11)
 assert.ok(a.vx<b.vx)
})
test('spring damping, pinned anchor, impulse and wall rebound',()=>{
 const p=createPhysics(),w=p.create(10,10,0,.5)
 const a=p.disc(w,2,2,.1,0,0,0),b=p.disc(w,6,2,.1,1,0,0)
 p.spring(w,a,b,2,36,6)
 for(let i=0;i<20;i++)p.advance(w,.25)
 near(p.read(w,a).x,2);near(p.read(w,b).x,4,.001)
 const c=p.disc(w,9,8,.2,2,0,0)
 p.impulse(w,c,8,0);p.advance(w,.25)
 near(p.read(w,c).vx,-2)
})
test('ARM64 generation and signed 32 bit masks on the VM, WASM and kernel',async()=>{
 const src=fs.readFileSync('examples/systems/pixels.tohi','utf8')
 const w=new WebAssembly.Instance(new WebAssembly.Module(system(src,{},'wasm'))).exports
 assert.equal(w.sample(),50)
 assert.match(system(src,{},'arm64').toString(),/bl rgb565/)
 assert.equal(system(src+'\nTEACH kernel() = sample()',{},'kernel')[1],69)
 const out=[]
 await createTohiVM(compile(src+'\nSAY sample()'),{print:x=>out.push(x)}).run()
 assert.deepEqual(out,[50])
})
test('SSE2 register updates, exact translation and scalar fallback agree with VM',async t=>{
 if(process.platform!=='linux'||process.arch!=='x64')return t.skip()
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tohi19-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const f=path.join(tmp,'case')
 for(const source of [
  'LET x BE 1\nREPEAT 50 TIMES\nNOW x IS x + 0.125\nENOUGH\nSAY x',
  'LET x BE 0.2\nREPEAT 50 TIMES\nNOW x IS x + 0.1\nENOUGH\nSAY x',
  'LET a BE 1\nLET b BE 2\nREPEAT 5 TIMES\nNOW a IS a + b\nNOW b IS b + a\nENOUGH\nSAY a\nSAY b',
  'TEACH calc(x,y)\nREPEAT 4 TIMES\nNOW x IS x * 2\nNOW y IS y * 2\nENOUGH\nGIVE ME BACK x - y\nENOUGH\nSAY calc(8,3)',
  ...['oscillator','pair'].map(k=>fs.readFileSync('benchmarks/'+k+'/main.tohi','utf8').replace('30000000','137')+'\nSAY v'+(k==='pair'?'\nSAY y\nSAY w':''))]){
  fs.writeFileSync(f,native(source).out,{mode:0o755})
  const actual=cp.execFileSync(f,{encoding:'utf8'}).trim().split('\n').map(Number),expected=[]
  await createTohiVM(compile(source),{print:x=>expected.push(x)}).run()
  assert.equal(actual.length,expected.length)
  actual.forEach((x,i)=>near(x,expected[i],.000001))
 }
})
