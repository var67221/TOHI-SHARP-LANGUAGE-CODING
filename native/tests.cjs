const compile=require('./cli.cjs'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-'))
function run(src){
 const {out}=compile(src),p=path.join(dir,'test')
 fs.writeFileSync(p,out,{mode:0o755})
 return execFileSync(p,[],{timeout:3000,encoding:'utf8',env:{}}).trim()
}
const check=(src,expected)=>assert.equal(run(src),expected,src)
const read=name=>fs.readFileSync(path.join(__dirname,name+'.tohi'),'utf8')
try{
 check(read('sum'),'المجموع = 50000005000000')
 check('خلي x = 4\nاطبع -x\nاطبع ABS(-x)\nاطبع SQRT(x)\nاطبع x % 3\nاطبع x / 3\nاطبع COS(PI)\nاطبع SIN(RAD(30))','-4\n4\n2\n1\n1.333333\n-1\n0.5')
 check('MARCH j FROM 4 TO 1\n  IF YOU DARE j IS 3 THEN KEEP MARCHING\n  SHUT UP AND PRINT j\nENOUGH','4\n2\n1')
 check('TEACH sum(n,a)\n IF YOU DARE n IS 0 THEN GIVE ME BACK a\n GIVE ME BACK sum(n-1,a+n)\nENOUGH\nاطبع sum(50000,0)','1250025000')
 check('TEACH f(n)\n IF YOU DARE n IS AT MOST 1 THEN GIVE ME BACK 1\n GIVE ME BACK n * f(n-1)\nENOUGH\nاطبع f(10)','3628800')
 check('TEACH total(n)\n REMEMBER x IS 0\n MARCH i FROM 1 TO n\n NOW x IS x+i\n ENOUGH\n GIVE ME BACK x\nENOUGH\nاطبع total(10)','55')
 check('خلي x = 0\nكرر 5 مرات\n NOW x IS x+1\nنهاية\nطالما x < 10\n NOW x IS x+1\nنهاية\nاطبع x','10')
 check('خلي x = 0\nFOR EACH CELL r, c IN 3 BY 4\n NOW x IS x+1\nENOUGH\nاطبع x','12')
 check('خلي x = 0.000001\nاطبع x\nاطبع x < 1\nاطبع x > 100\nاطبع 0 - x','0.000001\ntrue\nfalse\n-0.000001')
 check('كرر 40000 مرات\n اطبع "abc"\nنهاية',('abc\n').repeat(40000).trim())
 const art=run(read('sunset'))
 assert(art.startsWith('<svg')&&art.endsWith('</svg>'))
 assert.equal(art,run(read('sunset')))
 assert.equal(art.match(/<ellipse /g).length,185)
 assert.throws(()=>compile('EVERY FRAME\n WIPE CANVAS\nENOUGH'))
 check('خلي x = [1,2,3]\nNOW x[1] IS 8\nاطبع SUM(x)\nاطبع AVG(x)\nاطبع LENGTH(x)\nاطبع LAST(x)','12\n4\n3\n3')
 check('SQUAD v IS 4, 5, 6\nFOR EACH SOLDIER a IN v\n SAY a * 2\nENOUGH','8\n10\n12')
 check('SQUAD a IS 8, 13, 21\nTEACH pick(i) = a[i]\nSAY pick(2)','21')
 for(const index of [-1,3,1.2])assert.throws(()=>run('SQUAD v IS 4,5,6\nSAY v['+index+']'),e=>e.status===2)
 check('SAY DIST(0,0,3,4)\nSAY CLAMP(12,1,10)\nSAY LERP(10,20,0.25)\nSAY MAP(2,0,4,10,20)\nSAY WRAP(-5,3)','5\n10\n12.5\n15\n1')
 console.log('Native tests passed')
}finally{fs.rmSync(dir,{recursive:true})}

// v15 in a fresh directory. Compare actual x86-64 output with independently
// evaluated expected numbers to the runtime's six-decimal display precision.
{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-native15-'))
 try{
   const execute=(code,options)=>{
     const name=path.join(dir,'program')
     fs.writeFileSync(name,compile(code,options).out,{mode:0o755})
     return require('node:child_process').spawnSync(name,[],{timeout:3000,encoding:'utf8',env:{}})
   }
   const numbers=[-7.6,-3.5,-1.4999999,-0.5,-0.2,0,0.1,0.49999999999999994,0.5,1.5,7.8,2**52]
   const ops=[Math.floor,Math.ceil,Math.round,Math.sign]
   const out=execute('LET a BE ['+numbers.join(',')+']\nFOR EVERY x IN a\nSAY FLOOR(x)\nSAY CEIL(x)\nSAY ROUND(x)\nSAY SIGN(x)\nENOUGH')
   assert.equal(out.status,0)
   assert.deepEqual(out.stdout.trim().split('\n').map(Number),numbers.flatMap(n=>ops.map(f=>f(n)||0)))
   const math=execute('LET x BE 2\nSAY x ** -3\nSAY POW(x,5)\nSAY ATAN2(1,0)\nSAY SMOOTH(0,1,0.33)\nSAY EASE_OUT(0.25)\nSAY EASE_IO(0.75)')
   assert.equal(math.stdout,'0.125\n32\n1.570796\n0.254826\n0.578125\n0.9375\n')
   assert.equal(execute(read('../examples/library')).stdout,'49\n75\n6\n')
   assert.equal(execute('ASSERT 1\nتحقق 1\nتأكد ١').status,0)
   const fail=execute('SAY "start"\nتأكد 0، "فشل"')
   assert.equal(fail.status,3)
   assert.equal(fail.stderr,'2: فشل\n')
   assert.equal(fail.stdout,'start\n')
   const projectFile=path.resolve('examples/observatory/main.tohi')
   const {project}=require('../compiler/project.cjs')
   const art=execute(fs.readFileSync(projectFile,'utf8'),project(projectFile))
   assert.equal(art.status,0)
   assert.equal(art.stdout.match(/<circle /g).length,69)
   const arc=execute('لوحة 200، 200\nاحفظ الحالة\nقص مسار "M0 0H200V200Z"\nتقطيع 4، 2\nقوس 100، 100، 30، 0، TAU، "red"، 3\nاستعد الحالة')
   assert.match(arc.stdout,/stroke-dasharray="4 2"/)
   assert.match(arc.stdout,/<clipPath id="clip\d+">/)
   assert.match(arc.stdout,/M130 100 A30 30 0 0 1 70 100 A30 30 0 0 1 130 100/)
   assert.throws(()=>compile('TEACH make(x) = n => x * n'))
   console.log('Native modules, arithmetic, assertions and SVG passed')
 }finally{fs.rmSync(dir,{recursive:true})}
}

// Compare the VM and actual native code on local list storage, recursive
// calls and the new numeric functions. All expected values are finite here.
{
 const {compile:bytecode}=require('../compiler/service.cjs')
 const {createTohiVM}=require('../vm/index.cjs')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-equivalence-'))
 try{
   const invoke=src=>{
     const file=path.join(tmp,'program')
     fs.writeFileSync(file,compile(src).out,{mode:0o755})
     return require('node:child_process').spawnSync(file,[],{encoding:'utf8',timeout:3000,env:{}})
   }
   const compare=src=>{
     const values=[]
     createTohiVM(bytecode(src),{print:x=>values.push(x)}).runSync()
     const result=invoke(src)
     assert.equal(result.status,0,src)
     const actual=result.stdout.trim().split('\n').map(Number)
     assert.equal(actual.length,values.length)
     values.forEach((v,i)=>assert.ok(Math.abs(v-actual[i])<0.00000051,`${v} vs ${actual[i]} at ${i}`))
   }
   compare(`LET a BE [50, 10]
TEACH f(n)
  LET a BE [n, n * 2, n + 3]
  IF n > 1
    a[1] += f(n - 1)
  ENOUGH
  GIVE ME BACK FIRST(a) + a[1] + LAST(a) + SUM(a) + AVG(a)
ENOUGH
SAY f(3)
SAY SUM(a)
TEACH combine(x)
  LET local BE [x, 8, 3]
  LET i BE 0
  local[i += 1] *= 3
  LET sum BE 0
  FOR EVERY v IN local
    sum += v
  ENOUGH
  GIVE ME BACK i + LENGTH(local) + sum
ENOUGH
SAY combine(7)
SAY MAX(1, 4, -3, 2)
SAY MIN(-3, 8, -4)`)
   compare(`LET xs BE [-1, -0.999999, -0.63, -0.125, 0, 0.3, 0.25, 0.777777, 0.98, 1]
FOR EVERY x IN xs
  SAY TRUNC(5 * x)
  SAY TAN(x)
  SAY ASIN(x)
  SAY ACOS(x)
  SAY ATAN(x)
  SAY LOG(x + 1.05)
  SAY LOG2(x + 1.05)
  SAY LOG10(x + 1.05)
  SAY HYPOT(x, 3 - x)
  SAY HYPOT(0, x)
ENOUGH`)
   for(const case_ of ['SAY LOG(0)','SAY ASIN(2)','SAY ACOS(-2)','MARCH i FROM 1 TO 2 STEP 0\nSAY i\nENOUGH',
     'TEACH f(n)\n LET a BE [n, 0]\n GIVE ME BACK a[n]\nENOUGH\nSAY f(2)'])
     assert.equal(invoke(case_).status,2,case_)
   for(const name of ['tigris','bloom','dunes']){
     const source=fs.readFileSync('examples/'+name+'.tohi','utf8')
     const image=invoke(source)
     assert.equal(image.status,0)
     assert.equal(image.stdout,fs.readFileSync('site/'+name+'.svg','utf8'),name+' artwork is stale')
   }
   console.log('VM and native numeric parity, local lists and website graphics passed')
 }finally{fs.rmSync(tmp,{recursive:true})}
}
