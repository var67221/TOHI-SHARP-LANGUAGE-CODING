const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawnSync}=require('node:child_process')
const {compile,diagnostics,format}=require('../compiler/service.cjs')
const {loadProgram,libraries,bundleSource,OP}=require('../compiler/index.cjs')
const {project}=require('../compiler/project.cjs')
const {createTohiVM}=require('../vm/index.cjs')
async function both(src,expected,options){
  const b=JSON.parse(JSON.stringify(compile(src,options)))
  for(const mode of ['runSync','run']){
    const out=[]
    const vm=createTohiVM(b,{print:x=>out.push(x)})
    await vm[mode]()
    assert.deepEqual(out,expected,mode+' '+src)
  }
}
test('same language modules and bundled program work on both VM paths',async()=>{
  const sample=fs.readFileSync('examples/library.tohi','utf8')
  for(const word of ['USE','استعمل','جيب','استخدم'])await both(sample.replace('جيب',word),[49,75,6])
  const p='examples/observatory/main.tohi',src=fs.readFileSync(p,'utf8')
  const {units}=loadProgram(src,project(p))
  assert.deepEqual(units.map(u=>u.id),['geometry','motion','./orbits.tohi','./main.tohi'])
  const flat=bundleSource(units)
  assert.doesNotMatch(flat,/^USE /m)
  assert.deepEqual(compile(flat).functions.map(f=>f.code),compile(src,project(p)).functions.map(f=>f.code))
  for(const lib of Object.keys(libraries))assert.ok(compile('USE "'+lib+'"').functions.length>1)
  await both('USE "numbers"\nUSE "arabic"\nUSE "numbers"\nSAY lcm(4, 6)',[12])
})
test('linker limits cycles, duplicate names, side effects and traversal',()=>{
  const files={'./a.tohi':'USE "./sub/b.tohi"','./sub/b.tohi':'USE "../a.tohi"'}
  const options={read:key=>files[key]}
  const imports='SAY 1\nUSE "./a.tohi"'
  assert.throws(()=>compile(imports,options),/before statements/)
  assert.throws(()=>compile('USE "./a.tohi"',options),/cycle/)
  files['./sub/b.tohi']='SAY 2'
  const [e]=diagnostics('NOTE test\nUSE "./a.tohi"',options)
  assert.equal(e.range.start.line,1)
  assert.match(e.message,/sub\/b\.tohi/)
  files['./sub/b.tohi']='TEACH twice(n) = n * 2'
  assert.throws(()=>compile('USE "./a.tohi"\nLET twice BE 2',options),/Duplicate/)
  assert.throws(()=>compile('USE "numbers"\nTEACH gcd() = 0'),/Duplicate/)
  for(const id of ['../secret.tohi','/tmp/lib.tohi','./lib.js','https://example.com/lib.tohi','./../x.tohi'])
    assert.throws(()=>compile('USE "'+id+'"',{read(){throw Error('should not read')}}),/invalid relative/)
})
test('native script-friendly project tools use the entry file directory',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-project-'))
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
  const root=path.join(dir,'مساحة مشروع')
  const cli=(...args)=>spawnSync(process.execPath,['cli/tohi.cjs',...args],{encoding:'utf8',timeout:10000})
  assert.equal(cli('init',root).status,0)
  assert.equal(cli('init',root).status,1)
  assert.equal(cli('run',path.join(root,'main.tohi')).stdout,'42\n')
  assert.equal(cli('test',root).status,0)
  fs.writeFileSync(path.join(root,'bad.test.tohi'),'تحقق 1 == 2، "خطأ"')
  assert.equal(cli('test',root).status,1)
  const outside=path.join(dir,'outside.tohi')
  fs.writeFileSync(outside,'TEACH wrong() = 123')
  fs.symlinkSync(outside,path.join(root,'linked.tohi'))
  assert.throws(()=>compile('USE "./linked.tohi"',project(path.join(root,'main.tohi'))),/Cannot load/)
})
test('multiline expressions, Arabic punctuation, aliases and short circuit',async()=>{
  const src='ثابت حد = ٣\nدالة ضعف(ن)\nأرجع ن × ٢\nنهاية\nدع قيم = [\n١، ٢،\nNOTE text\n٣،\n]\nإذا LENGTH(قيم) == حد\nاطبع ضعف(\nقيم[١]،\n)\nوإلا\nاطبع ٠\nنهاية'
  assert.equal(format(format(src)),format(src))
  await both(src,[4])
  await both('LET n BE 0\nSAY n ?? missing()\nSAY false ?? 1\nSAY "" ?? 2\nSAY null ?? 3\nSAY n ?? (n = 42)\nSAY n',[0,false,'',3,0,0])
  assert.ok(compile('SAY x ?? 1').functions[0].code.some(x=>x[0]===OP.JMP_PRESENT))
  for(const cmd of ['ASSERT','تأكد','تاكد','تحقق']){
    await both(cmd+' 1, missing()\nSAY "yes"',['yes'])
    await assert.rejects(createTohiVM(compile(cmd+' 0، "expected"')).run(),/expected/)
  }
  assert.throws(()=>compile('LET x BE [\n 2'),/Unbalanced/)
})
test('escaping closures share local bindings, even across a tail call',async()=>{
  await both('TEACH builder(x)\n TEACH step(n)\n  x += n\n  GIVE ME BACK x\n ENOUGH\n GIVE ME BACK step\nENOUGH\nLET a BE builder(3)\nLET b BE builder(10)\nSAY a(2)\nSAY b(7)\nSAY a(3)',[5,17,8])
  await both('TEACH make(x) = y => z => x + y * z\nLET f BE make(2)(4)\nSAY f(5)',[22])
  await both('TEACH forward(g) = g(9)\nTEACH outer(x) = forward(y => x + y)\nSAY outer(3)',[12])
  await both('MEMO TEACH f(a,b) = a\nSAY f("1","b")\nSAY f(1,"b")\nSAY f("a|b","c")\nSAY f("a","b|c")',['1',1,'a|b','a'])
  assert.throws(()=>compile('REPEAT 2 TIMES\nTEACH bad()\nRETREAT\nENOUGH\nENOUGH'))
})
test('graphemes, normalized digits and higher-order collection functions',async()=>{
  await both(fs.readFileSync('examples/functions.tohi','utf8'),[14,'empty',4,'👩🏽‍💻'])
  await both('SAY DIGITS("٢٫۵")\nSAY NORMALIZE("أ")\nSAY GRAPHEMES("بِت")\nSAY SOME([2,3], n => n > 2)\nSAY ALL([1,2], n => n > 0)\nSAY ZIP([1,2],[4])\nSAY CHUNK([1,2,3],2)',['2.5','أ',['بِ','ت'],true,true,[[1,4]],[[1,2],[3]]])
})
test('branch conditions never pop caller operands and indexed updates evaluate once',async()=>{
  await both('TEACH f(n)\n LET a BE [n,10]\n IF n > 0\n  a[1] += f(n-1)\n ENOUGH\n GIVE ME BACK a[1]\nENOUGH\nSAY 7 + f(4)',[57])
  await both('LET i BE 0\nLET a BE [1, 2, 3]\na[i += 1] *= 3\nSAY a\nSAY i',[[1,6,3],1])
  await both('TEACH pick(v)\n IF v THEN SAY v\n GIVE ME BACK v ? 9 : 8\nENOUGH\nSAY 20 + pick(0) + pick(1)',[1,37])
  for(const mode of ['run','runSync'])
    await assert.rejects(async()=>createTohiVM(compile('MARCH i FROM 1 TO 3 STEP 0\nSAY i\nENOUGH'))[mode](),/nonzero/)
})
test('manual end-block fixes are validated with the full compiler',()=>{
 const {closeBlocks}=require('../compiler/service.cjs')
 for(const [text,suffix] of [
  ['دالة ضعف(س)\n  أرجع س × ٢','\nنهاية'],
  ['REPEAT 3 TIMES\r\n  اذا ١\r\n    گول ٢\r\n','  بس\r\nENOUGH\r\n'],
  ['IF 42','\nENOUGH']
 ]){
   const fix=closeBlocks(text)
   assert.equal(fix.newText,suffix)
   assert.equal(closeBlocks(text+suffix),undefined)
 }
 for(const text of ['SAY 42','ENOUGH','NOT_A_COMMAND','USE "./missing.tohi"\nIF 1'])assert.equal(closeBlocks(text),undefined)
})
test('checking Linux compatibility compiles in memory and never runs user code',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-eligibility-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const cli=(...args)=>spawnSync(process.execPath,['cli/tohi.cjs','check',...args],{encoding:'utf8',timeout:5000})
  const f=path.join(root,'اختبار.tohi')
  fs.writeFileSync(f,'ASSERT 0, "This should not run"\nSAY 12')
  assert.match(cli('--native',f).stdout,/Linux x86-64 ELF · text/)
  fs.writeFileSync(f,'لوحة ٣٠٠،٢٠٠\nدائرة ٥٠،٥٠،١٥')
  assert.match(cli(f,'--native').stdout,/ELF · SVG/)
  fs.writeFileSync(f,'EVERY FRAME\n WIPE CANVAS\nENOUGH')
  const bad=cli('--native',f)
  assert.equal(bad.status,1)
  assert.ok(bad.stderr.startsWith(f+':1:'))
  assert.deepEqual(fs.readdirSync(root),['اختبار.tohi'])
})
