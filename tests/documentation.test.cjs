const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {compile}=require('../compiler/service.cjs')
const {createTohiVM}=require('../vm/index.cjs')
const native=require('../native/cli.cjs')
const read=file=>fs.readFileSync(file,'utf8')
test('README programs execute in three dialects and match their output',async()=>{
 const samples=[...read('README.md').matchAll(/<pre dir="ltr">([\s\S]*?)<\/pre>/g)]
 assert.equal(samples.length,3)
 for(const [,src] of samples){
   const out=[]
   await createTohiVM(compile(src),{print:x=>out.push(x)}).run()
   assert.deepEqual(out,[2,4,6])
   assert.equal(native(src).out[1],69)
 }
})
test('execute the Arabic introduction and all language guide listings',async()=>{
 for(const [file,expected] of [['docs/README.ar.md',[[2,4,6],[49,75],[1.2]]],['docs/language.md',[[4],[15],['empty'],[25],[4*Math.PI,6]]]]){
   const samples=[...read(file).matchAll(/^```(?:tohi|text)\n([\s\S]*?)\n```/gm)]
   assert.equal(samples.length,expected.length,file)
   for(const [i,[,src]] of samples.entries()){
     const out=[]
     await createTohiVM(compile(src),{print:x=>out.push(x)}).run()
     assert.deepEqual(out,expected[i],src)
   }
 }
})
test('repository guides link to real files and the current CLI version',()=>{
 for(const file of ['README.md','docs/README.ar.md','docs/language.md','ai/README.md','editors/README.md','CONTRIBUTING.md']){
   for(const [,url] of read(file).matchAll(/\]\(([^)]+)\)/g)){
     const name=url.split('#')[0]
     if(!name||name.includes('://'))continue
     assert.ok(fs.existsSync(path.resolve(path.dirname(file),name)),file+' → '+name)
   }
 }
 for(const file of ['README.md','docs/README.ar.md'])assert.ok(read(file).includes('tohi-lang-'+require('../package.json').version+'.tgz'))
})
