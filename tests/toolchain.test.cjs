const test = require('node:test')
const assert = require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process')
const {compile,diagnostics,format,layout}=require('../compiler/service.cjs')
const {arabic,parseProgram}=require('../compiler/index.cjs')
const {createTohiVM}=require('../vm/index.cjs')
async function run(text){
  const values=[]
  await createTohiVM(compile(text),{print:v=>values.push(v)}).run()
  return values
}
test('language variants use the same VM',async()=>{
  for(const word of ['SAY','SHUT UP AND PRINT','گول','كول','احچي','اطبع'])assert.deepEqual(await run(word+' ٦ × ٧'),[42])
  for(const close of ['ENOUGH','بس','نهاية','خلص'])assert.deepEqual(await run('كرر ٢ مرات\nگول 1\n'+close),[1,1])
  for(const file of ['hello','iraqi','scores'])assert.ok((await run(fs.readFileSync('examples/'+file+'.tohi','utf8'))).length)
  assert.deepEqual(await run('خلي x = ۰\nطالما x < 3\nNOW x IS x + 1\nبس\nاذا x IS 3 يلا گول "صحيح"\nلو اذا x IS 4 يلا گول 4\nلو لا گول 0'),['صحيح'])
  assert.deepEqual(await run('خلي س = ١٫٥\nگول س ÷ ٣\nگول "١،٢"'),[0.5,'١،٢'])
  assert.deepEqual(await run(fs.readFileSync('examples/iraqi.tohi','utf8')),[2,4,6])
})
test('every Arabic command alias produces the same AST',()=>{
  const samples=['CANVAS 100,100','BACKGROUND "red"','INK "red"','DRAW CIRCLE 1,2,3','DRAW BOX 1,2,3,4','DRAW LINE 1,2,3,4','DRAW ELLIPSE 1,2,3,4','DRAW POLYGON 1,2,3,4','DRAW STAR 1,2,3,4,5','DRAW ARC 1,2,3,4,5','DRAW CURVE 1,2,3,4,5,6,7,8','DRAW PATH "M0 0"','CLIP PATH "M0 0"','PUSH STYLE','POP STYLE','TRANSLATE 1,2','ROTATE 2','SCALE 2','OPACITY 0.4','BLEND "screen"','DASH 2,4','FONT "sans-serif"','SEED 7','DRAW ROUND BOX 1,2,3,4,5','DRAW RING 1,2,3','GLOW "red"','WRITE "عند" AT 2,3','WIPE CANVAS','EVERY FRAME\nENOUGH','SHUT UP AND PRINT 1','ENOUGH']
  for(const [ar,en] of Object.entries(arabic)){
    const sample=samples.find(t=>t===en||t.startsWith(en+' ')||t.startsWith(en+'\n'))
    assert.ok(sample,en)
    const prefix=en==='ENOUGH'?'REPEAT 1 TIMES\n':''
    const local=sample.replace(en,ar).replace(' AT ',' عند ')
    assert.deepEqual(parseProgram(prefix+local),parseProgram(prefix+sample),ar)
  }
})
test('blocks, diagnostics, quotations and formatting',()=>{
  const s='كرر 2 مرات\nIF x THEN SAY "ENOUGH"\nگول "بس"\nنهاية\n'
  assert.deepEqual(layout(s).ranges.map(r=>r.endLine),[2])
  assert.equal(format(format(s)),format(s))
  assert.equal(diagnostics('SAY "ok"\nدائرة ١')[0].range.start.line,1)
  assert.throws(()=>format('IF x\nSAY x'))
  assert.ok(compile('SAY 2 + 3').stats.folded)
})
test('command line outputs and no clobber',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-cli-'))
 const call=(...args)=>spawnSync(process.execPath,['cli/tohi.cjs',...args],{encoding:'utf8',timeout:5000})
 try{
  const src=path.join(dir,'hello.tohi')
  fs.writeFileSync(src,'REPEAT 2 TIMES\nSAY 42\nENOUGH')
  assert.equal(call('fmt','--check',src).status,1)
  for(const action of ['fmt','check','asm','run','build','web'])assert.equal(call(action,src).status,0,action)
  assert.match(call('asm',src).stdout,/PRINT/)
  assert.equal(call('run',src).stdout,'42\n42\n')
  assert.equal(call('build',src).status,1)
  assert.match(fs.readFileSync(path.join(dir,'hello.html'),'utf8'),/createTohiVM/)
  assert.equal(call('run','examples/stars.tohi').status,1)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
