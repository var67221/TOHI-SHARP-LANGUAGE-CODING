const test=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {spawnSync}=require('node:child_process')
const {compile}=require('../compiler/service.cjs')
const {createTohiVM}=require('../vm/index.cjs')
test('independent library updates protect edited copies and preserve unrelated pins',t=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'tohi18-'))
 t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}))
 const cli=(...args)=>spawnSync(process.execPath,[path.resolve('cli/tohi.cjs'),...args],{cwd,encoding:'utf8'})
 const file=f=>path.join(cwd,f)
 for(const name of ['design','device','algorithms'])assert.equal(cli('lib','add',name).status,0)
 const lock=()=>JSON.parse(fs.readFileSync(file('tohi.lock.json')))
 const before=lock()
 fs.writeFileSync(file('algorithms.tohi'),'NOTE TOHI ALGORITHMS 1.1.0\nTEACH increment(x) = x + 1\n')
 assert.equal(cli('lib','update','./algorithms.tohi').status,0)
 assert.equal(lock().algorithms.version,'1.1.0')
 assert.deepEqual(lock().design,before.design)
 assert.equal(cli('lib','verify').status,0)
 fs.writeFileSync(file('main.tohi'),'USE "./lib/algorithms.tohi"\nSAY increment(2)')
 assert.equal(cli('run','.').stdout.trim(),'3')
 fs.appendFileSync(file('lib/design.tohi'),'\nNOTE my edit')
 assert.equal(cli('lib','verify').status,1)
 assert.equal(cli('lib','update','design').status,1)
})
test('Dijkstra matches reference distances on deterministic directed graphs',async()=>{
 let seed=19
 for(let n=1;n<=9;n++){
  const matrix=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?0:(seed=seed*16807%2147483647)%11-1))
  const d=matrix.map(row=>row.map(x=>x<0?Infinity:x))
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j])
  const out=[]
  await createTohiVM(compile('USE "algorithms"\nSAY shortestPaths('+JSON.stringify(matrix)+', 0)\nSAY binarySearch([1,2,2,5],2)\nSAY binarySearch([],9)'),{print:x=>out.push(x)}).run()
  assert.deepEqual(out,[d[0].map(x=>x===Infinity?-1:x),1,-1])
 }
})
test('TOHI ANIMATION is listed once and older projects resolve the same module',()=>{
 const libs=require('../compiler/libraries.cjs')
 assert.ok(libs.animation.startsWith('NOTE TOHI ANIMATION'))
 assert.equal(Object.hasOwn(libs,'animition'),false)
 const use=name=>'USE "'+name+'"\n'
 const count=src=>compile(src).functions.length
 assert.equal(count(use('animation')),count(use('animition')))
 assert.equal(count(use('animation')),count(use('animation')+use('animition')))
})
