const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {compile}=require('../compiler/service.cjs')
const native=require('../native/cli.cjs')
const {createTohiVM}=require('../vm/index.cjs')
test('guide examples in both languages use real compiler forms',async()=>{
 let count=0, nativeGroup=false
 for (const line of fs.readFileSync('native/guide15.txt','utf8').trim().split('\n')){
   if(line.startsWith('## ')){nativeGroup=line.includes('التصدير المستقل');continue}
   const [snippet,description]=line.split('|')
   assert.ok(description)
   if(snippet.startsWith('#'))continue
   for(const form of snippet.split(' / ')){
     const drawing=/^(DRAW|DASH|CLIP)/.test(form)
     const code=(drawing?'CANVAS 200, 200\n':'')+form
     const options={read:id=>id==='./math.tohi'?'TEACH twice(n) = n * 2':undefined}
     const bundle=compile(code,options)
     if(nativeGroup||/^(ASSERT|تحقق|تأكد)/.test(form))assert.equal(native(code,options).out[1],69,form)
     if(!drawing)await createTohiVM(bundle,{print:()=>{}}).run()
     count++
   }
 }
 assert.ok(count>=35)
})
