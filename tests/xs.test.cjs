const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process')
const {make}=require('../cli/build.cjs')
const {system}=require('../native/system.cjs')
const {runTool}=require('../ai/tools.cjs')
const {assist}=require('../cli/intelligence.cjs')
const src=fs.readFileSync('examples/systems/core.tohi','utf8')
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'xs-check-'))
test('Fast agent mode is read-only, detects target mismatches and accepts stdin',()=>{
 const cwd=tmp()
 try{
  const run=(input,...args)=>spawnSync(process.execPath,[path.resolve('cli/tohi.cjs'),'biuld','-','--fast','--json',...args],{input,cwd,encoding:'utf8'})
  const r=run('ASSERT false')
  assert.equal(r.status,0);assert.equal(JSON.parse(r.stdout).ok,true)
  const bad=run('CANVAS 200,200','--target','exe')
  assert.equal(bad.status,1);assert.equal(JSON.parse(bad.stdout).ok,false)
  assert.deepEqual(fs.readdirSync(cwd),[])
  assert.equal(runTool('tohi_build_check',{target:'wasm',source:src}).ok,true)
  assert.equal(runTool('tohi_build_check',{target:'kernel',source:'SAY 1'}).ok,false)
 }finally{fs.rmSync(cwd,{recursive:true,force:true})}
})
test('WebAssembly computes i32 results and rejects unsupported constructs',()=>{
 const module=new WebAssembly.Module(system(src+'\nTEACH minus(n) = n - 3\nTEACH max() = 2147483647\n',{},'wasm'))
 const f=new WebAssembly.Instance(module).exports
 assert.equal(f.kernel(),84);assert.equal(f.twice(21),42);assert.equal(f.minus(1),-2)
 assert.equal(f.twice(f.max()),-2)
 assert.throws(()=>system('TEACH main(n) = n / 2',{},'wasm'))
 assert.throws(()=>system('TEACH kernel() = kernel()',{},'kernel'))
 assert.throws(()=>system('TEACH kernel() = f(1)',{},'kernel'))
 assert.throws(()=>system('TEACH foo(x) = x\nSAY 2',{},'s'))
})
test('Multiboot header checksum and System V external calls',()=>{
 const elf=system(src,{},'kernel')
 assert.equal(elf.readUInt32LE(128),0x1badb002)
 assert.equal((elf.readUInt32LE(128)+elf.readUInt32LE(132)+elf.readUInt32LE(136))>>>0,0)
 if(process.platform!=='linux'||process.arch!=='x64')return
 const dir=tmp()
 try{
  const text=fs.readFileSync('examples/systems/bridge.tohi','utf8')
  fs.writeFileSync(path.join(dir,'test.s'),system(text,{},'s'))
  fs.writeFileSync(path.join(dir,'main.c'),'extern int compute(int);int main(){return compute(7)!=22;}')
  const cc=spawnSync('gcc',['main.c','test.s',path.resolve('examples/systems/increment.S'),'-o','demo'],{cwd:dir})
  assert.equal(cc.status,0,String(cc.stderr))
  assert.equal(spawnSync(path.join(dir,'demo')).status,0)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('Export HTML, mobile sources and PWA with no clobber',()=>{
 const dir=tmp()
 try{
  for(const [target,item] of [['html',''],['ios','App/index.html'],['android','src/main/assets/index.html'],['pwa','index.html']]){
   const dest=path.join(dir,target)
   const a={src:'گول ٤٢',file:'demo.tohi',dest,target}
   make(a)
   const html=fs.readFileSync(path.join(dest,item),'utf8')
   assert.ok(html.includes('__BYTECODE'))
   if(['ios','android'].includes(target))assert.ok(html.includes('Content-Security-Policy'))
   assert.throws(()=>make(a),/exists/)
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('Only a selected custom provider sees its key. No redirects.',async t=>{
 const requests=[]
 const server=require('node:http').createServer((req,res)=>{
  let body='';req.on('data',c=>body+=c)
  req.on('end',()=>{
   requests.push({key:req.headers.authorization,body})
   if(req.url==='/redirect')res.writeHead(302,{location:'/no'})
   res.end(JSON.stringify({choices:[{message:{content:'SAY 42'}}]}))
  })
 })
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 t.after(()=>server.close())
 const endpoint='http://127.0.0.1:'+server.address().port
 const args={endpoint,prompt:'Show one example',model:'test',key:'test-only'}
 assert.equal(await assist(args),'SAY 42')
 assert.equal(requests[0].key,'Bearer test-only')
 assert.ok(!requests[0].body.includes('test-only'))
 await assert.rejects(assist({...args,endpoint:endpoint+'/redirect'}))
 await assert.rejects(assist({...args,endpoint:'http://example.org/chat'}))
 assert.equal(requests.length,2)
})
test('Cloudflare models match the CLI and return only the final assistant text',async()=>{
 const models=require('../cli/models.json')
 const src=fs.readFileSync('intelligence/worker.mjs','utf8')
 const mod=await import('data:text/javascript;base64,'+Buffer.from(src.replace("import {DurableObject} from 'cloudflare:workers'","class DurableObject {}")).toString('base64'))
 const url='https://example.org/'
 const catalog=await (await mod.default.fetch(new Request(url+'models'),{})).json()
 assert.deepEqual(Object.keys(catalog.models).sort(),Object.keys(models).sort())
 const listing=spawnSync(process.execPath,['cli/tohi.cjs','models'],{encoding:'utf8'})
 assert.equal(listing.status,0)
 for(const [model,label] of Object.entries(models)){
  assert.ok(listing.stdout.includes(label))
  const body=JSON.stringify({model,prompt:'Print 42'})
  const req=new Request(url+'v1/assist',{method:'POST',headers:{'content-type':'application/json','content-length':String(body.length)},body})
  const env={LIMIT:{limit:async()=>({success:true})},BUDGET:{getByName:()=>({reserve:async()=>true})},AI:{run:async(id,input)=>{
   assert.equal(id,catalog.models[model])
   if(model.startsWith('oss')){
    assert.equal(input.input,'Print 42')
    return {output:[{type:'reasoning',content:[{text:'internal'}]},{type:'message',role:'assistant',content:[{type:'output_text',text:'SAY 42'}]}]}
   }
   assert.equal(input.messages[1].content,'Print 42')
   return {choices:[{message:{content:'SAY 42'}}]}
  }}}
  assert.deepEqual(await (await mod.default.fetch(req,env)).json(),{text:'SAY 42',model})
 }
 await assert.rejects(assist({model:'unknown',prompt:'Hi'}),/Unknown Cloudflare/)
})
test('Grouped, Arabic, hexadecimal and binary literals preserve values and strings',()=>{
 const {compile}=require('../compiler/service.cjs')
 const {lexExpr}=require('../compiler/index.cjs')
 assert.deepEqual(lexExpr('1_000 0xFF 0b10_01 1.25e+2 "1_0"').map(t=>t.v).slice(0,5),[1000,255,9,125,'1_0'])
 for(const bad of ['0x','0b102','0x_1','1__2','12_','1_000_','1٬23','1.2.3','1e_2'])assert.throws(()=>compile('ASSERT '+bad+' == 0'),bad)
 const output=spawnSync(process.execPath,['cli/tohi.cjs','run','examples/checkout.tohi'],{encoding:'utf8'})
 assert.equal(output.stdout.trim(),'45000')
 const wasm=system('TEACH mask() = 0xF0 + 0b11',{},'wasm')
 assert.equal(new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports.mask(),243)
})
test('Android release mode cannot silently fall back to debug',()=>{
 const folder=tmp()
 try{
  function run(...args){
   return spawnSync(process.execPath,['cli/tohi.cjs','build','examples/tigris.tohi','--json',...args],{encoding:'utf8',env:{...process.env,TOHI_KEYSTORE:path.join(folder,'absent.p12')}})
  }
  for(const args of [['-t','aab'],['-t','linux','--release'],['-t','apk','--release','--version-code','0'],['-t','aab','--release','--version-name','invalid"']]){
   assert.equal(run(...args).status,1)
  }
  for(const t of ['apk','aab']){
   const dest=path.join(folder,'out.'+t)
   const r=run('-t',t,'--release','-o',dest)
   assert.equal(r.status,1)
   assert.match(r.stdout,/Missing release keystore/)
   assert.equal(fs.existsSync(dest),false)
   assert.equal(JSON.parse(run('-t',t,'--release','--fast').stdout).stage,'compile')
  }
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
})
