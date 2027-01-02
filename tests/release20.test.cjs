const test=require('node:test'),assert=require('node:assert/strict')
const {createTohiVM}=require('../vm/index.cjs')
const {compile}=require('../compiler/service.cjs')
const native=require('../native/cli.cjs')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process')
const cli=path.resolve('cli/tohi.cjs')
function project(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi20-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const file=f=>path.join(dir,f)
 const cmd=(...args)=>cp.spawnSync(process.execPath,[cli,...args],{cwd:dir,encoding:'utf8',timeout:9000})
 return {dir,file,cmd}
}
test('one shared VM budget persists across waits and nested calls',async()=>{
 const vm=createTohiVM(compile('TEACH pause()\nSLEEP 0\nENOUGH\nREPEAT 100 TIMES\npause()\nENOUGH'),{maxTotalOps:45})
 await assert.rejects(vm.run(),/Total instruction limit/)
 assert.equal(vm.getOps(),45)
})
test('bounded mode limits work, output, interaction and file resolution',t=>{
 const {file,cmd}=project(t)
 const run=src=>{
  fs.writeFileSync(file('main.tohi'),src)
  return cmd('run','--bounded','main.tohi')
 }
 assert.equal(run('SAY 6 * 7').stdout.trim(),'42')
 assert.match(run('SLEEP 1').stderr,/waits/)
 assert.match(run('ASK q "name"').stderr,/input/)
 assert.match(run('REPEAT 1000000 TIMES\nSAY "abcdef"\nENOUGH').stderr,/Output limit/)
 assert.match(run('LET a BE 1\nREPEAT 2000000 TIMES\nNOW a IS a * 2\nENOUGH').stderr,/instruction limit/)
 fs.writeFileSync(file('side.tohi'),'SAY 42')
 assert.match(run('USE "./side.tohi"').stderr,/Cannot load/)
 assert.match(run(' '.repeat(131073)).stderr,/128 KiB/)
})
test('locked imports verify transitive modules with the entry project, before output',t=>{
 const {dir,file,cmd}=project(t)
 assert.equal(cmd('lib','add','algorithms').status,0)
 fs.writeFileSync(file('main.tohi'),'USE "./other.tohi"\nSAY 42')
 fs.writeFileSync(file('other.tohi'),'USE "./lib/algorithms.tohi"')
 const args=['build',dir,'--locked','-t','vm','-o','test.vm','--json']
 assert.equal(cmd('run','--locked',dir).stdout.trim(),'42')
 fs.appendFileSync(file('lib/algorithms.tohi'),'\nNOTE changed')
 assert.match(JSON.parse(cmd(...args).stdout).diagnostics[0].message,/modified/)
 assert.equal(fs.existsSync(file('test.vm')),false)
 assert.equal(cmd('check',dir).status,0)
 fs.writeFileSync(file('tohi.lock.json'),'{}')
 assert.match(cmd('check',dir,'--locked').stderr,/Unpinned/)
})
test('design includes optics and retains the old module alias',()=>{
 for(const use of ['USE "design"','USE "liquidglass"','USE "design"\nUSE "liquidglass"'])
  assert.doesNotThrow(()=>compile(use+'\nglassBar()\nendGlass()'))
 assert.ok(!Object.hasOwn(require('../compiler/libraries.cjs'),'liquidglass'))
})
test('native nested arithmetic, alias reads and paired lanes agree with VM',async t=>{
 if(process.platform!=='linux'||process.arch!=='x64')return t.skip()
 const {file}=project(t),exe=file('math')
 const programs=['damped','population','smoother','stereo'].map(k=>fs.readFileSync('benchmarks/'+k+'/main.tohi','utf8').replace('30000000','137'))
 let seed=56
 const pick=xs=>xs[(seed=(seed*16807)%2147483647)%xs.length]
 function expr(n){
  if(!n)return pick(['x','x','v','0.25','1.0'])
  return '('+expr(n-1)+pick([' * ',' + ',' - '])+expr(n-1)+')'
 }
 for(const e of ['x * 0.25 + x','x - 0.25 * (v + (v / (x + 1)))','v / (1 + (x * (v + x)))','x / (1 + (1 + (1 + (1 + (1 + (1 + (1 + (x + v))))))))',...Array.from({length:32},()=>expr(3))]){
  const partner=e.replaceAll('x','y').replaceAll('v','w')
  programs.push('LET x BE 0.5\nLET y BE 0.25\nLET v BE 0.1\nLET w BE 0.2\nREPEAT 2 TIMES\nNOW x IS '+e+'\nNOW y IS '+partner+'\nENOUGH\nSAY x\nSAY y')
 }
 for(const source of programs){
  fs.writeFileSync(exe,native(source).out,{mode:0o755})
  const actual=cp.execFileSync(exe,{encoding:'utf8',timeout:2500}).trim().split('\n').map(Number),expected=[]
  await createTohiVM(compile(source),{print:x=>expected.push(x)}).run()
  assert.equal(actual.length,expected.length)
  actual.forEach((x,i)=>assert.ok(Math.abs(x-expected[i])<=.00000051,source+' '+x+' != '+expected[i]))
 }
})
test('dynamic bounds and decimal endpoints, English, Arabic and Iraqi Arabic',async t=>{
 const {file}=project(t)
 for(const guard of ['GUARD n IN -0.5..ceiling','احصر n بين -0.5..ceiling','خلي بحدود n بين -0.5..ceiling']){
  for(const n of [-0.6,-0.5,0.75,0.8]){
   const src='LET n BE '+n+'\nLET ceiling BE 0.75\n'+guard+'\nSAY n'
   const valid=n>=-0.5&&n<=0.75
   const result=createTohiVM(compile(src),{}).run()
   if(valid)await result
   else await assert.rejects(result,/outside/)
   if(process.platform==='linux'&&process.arch==='x64'){
    fs.writeFileSync(file('range'),native(src).out,{mode:0o755})
    assert.equal(cp.spawnSync(file('range')).status,valid?0:3)
   }
  }
 }
 assert.throws(()=>compile('LET m BE 1\nGUARD m IN 1.5..0.6'),/Invalid range/)
})
test('local preview serves the selected origin only',async t=>{
 const {dir,file}=project(t)
 fs.writeFileSync(file('index.html'),'ready')
 const child=cp.spawn(process.execPath,[cli,'serve',dir,'0'])
 t.after(()=>child.kill())
 const [line]=await require('node:events').once(child.stdout,'data')
 const url=new URL(String(line).trim())
 function read(headers){
  return new Promise((resolve,reject)=>require('node:http').get(url,{headers},res=>{
   res.resume()
   resolve(res.statusCode)
  }).on('error',reject))
 }
 assert.equal(await read({Origin:url.origin}),200)
 assert.equal(await read({Host:'other.invalid'}),404)
 assert.equal(await read({Origin:'https://other.invalid'}),404)
})
