const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process')
const cli=path.resolve('cli/tohi.cjs')
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-verify-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const write=(f,x)=>fs.writeFileSync(path.join(dir,f),x)
 const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',cwd:dir})
 return {dir,write,run}
}
test('Changed tests follow nested imports, assets and previous failures',t=>{
 const {dir,write,run}=fixture(t)
 fs.mkdirSync(path.join(dir,'assets'))
 write('assets/data.txt','a')
 write('leaf.tohi','TEACH price() = 1')
 write('mid.tohi','USE "./leaf.tohi"')
 write('a.test.tohi','USE "./mid.tohi"\nASSERT price() == 1')
 write('b.test.tohi','ASSET "./assets/data.txt" AS msg\nASSERT msg == "a"')
 const next=()=>JSON.parse(run('test','--changed').stdout.trim())
 assert.equal(next().passed.length,2)
 assert.equal(next().skipped.length,2)
 write('leaf.tohi','TEACH price() = 2')
 assert.deepEqual(next().failed,['a.test.tohi'])
 assert.deepEqual(next().skipped,['b.test.tohi'])
 write('assets/data.txt','b')
 assert.equal(next().failed.length,2)
})
test('Probe reproduces and reduces an integer failure',t=>{
 const {write,run}=fixture(t)
 write('p.tohi','TEACH ok(x) = x < 37')
 const r=run('probe','p.tohi','ok','30','4')
 assert.equal(r.status,1);assert.match(r.stderr,/"counterexample":37/)
 write('p.tohi','TEACH ok(x) = x == x')
 assert.equal(run('probe','p.tohi','ok','30','4').status,0)
})
test('Range checks in three spellings on VM and native ELF',t=>{
 const {write,run,dir}=fixture(t)
 for(const guard of ['GUARD m IN 1..12','احصر m بين 1..12','خلي بحدود m بين 1..12']){
  for(const n of [1,12,13]){
   write('m.tohi','LET m BE '+n+'\n'+guard+'\nSAY m')
   assert.equal(run('run','m.tohi').status===0,n<=12)
   if(process.platform==='linux'&&process.arch==='x64'){
    const r=run('build','m.tohi','-o','app')
    assert.equal(r.status,0,r.stderr)
    assert.equal(spawnSync(path.join(dir,'app')).status===0,n<=12)
    fs.unlinkSync(path.join(dir,'app'))
   }
  }
 }
 write('m.tohi','LET m BE 3\nGUARD m IN 12..1')
 assert.notEqual(run('check','m.tohi').status,0)
})
