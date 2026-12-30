const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process')
const {names,targets,install}=require('../ai/install.cjs')
const {compile}=require('../compiler/service.cjs')
const {runTool}=require('../ai/tools.cjs')
const {createTohiVM}=require('../vm/index.cjs')
const native=require('../native/cli.cjs')
function temp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-skills-'))
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
  return dir
}
test('project-local skills for all clients install without overwrites',t=>{
  const dir=temp(t)
  for(const target of Object.keys(targets)){
    const folder=path.join(dir,targets[target])
    assert.ok(install(target,null,true,dir).length)
    assert.equal(fs.existsSync(folder),false)
    assert.equal(install(target,null,false,dir).length,9)
    assert.deepEqual(install(target,null,false,dir),[])
    for(const name of names){
      const info=fs.readFileSync(path.join(folder,name,'SKILL.md'),'utf8')
      assert.ok(info.startsWith('---\nname: '+name+'\ndescription: '))
      for(const [,file] of info.matchAll(/\]\(((?:examples|references)\/[^)]*)\)/g))
        assert.ok(fs.existsSync(path.join(folder,name,file)))
    }
    const custom=path.join(folder,names[0],'SKILL.md')
    fs.writeFileSync(custom,'user edits')
    assert.throws(()=>install(target,null,false,dir),/kept intact/)
    assert.equal(fs.readFileSync(custom,'utf8'),'user edits')
  }
  const blocked=temp(t)
  fs.symlinkSync(dir,path.join(blocked,'.agents'))
  assert.throws(()=>install('codex',null,false,blocked),/Unsafe/)
  assert.throws(()=>install('../other',null,false,blocked))
})
test('skill examples compile against their declared targets',async()=>{
  for(const name of names){
    const dir=path.join('ai/skills',name,'examples')
    for(const file of fs.readdirSync(dir)){
      const src=fs.readFileSync(path.join(dir,file),'utf8')
      const b=compile(src)
      if(name==='tohi-programming')await createTohiVM(b).run()
      else assert.equal(native(src).svg,name==='tohi-creative')
    }
  }
})
test('MCP stdio tools and allowlisted reference resources',{timeout:10000},()=>{
  const messages=[
    ['initialize',{protocolVersion:'2025-06-18'}],['tools/list'],['resources/list'],['resources/read',{uri:'tohi://lib/geometry.tohi'}],
    ['resources/read',{uri:'file:///etc/passwd'}],
    ['tools/call',{name:'tohi_check',arguments:{source:'ASSERT false, "must not run"'}}],
    ['tools/call',{name:'tohi_format',arguments:{source:'كرر ٢ مرات\nگول ٢\nبس'}}],
    ['tools/call',{name:'tohi_native_check',arguments:{source:'EVERY FRAME\nENOUGH'}}],
    ['tools/call',{name:'tohi_bytecode',arguments:{source:'SAY 1'}}]
  ]
  const stdin=messages.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
  const {stdout,status,stderr}=spawnSync(process.execPath,['cli/tohi.cjs','mcp'],{input:stdin,encoding:'utf8',timeout:9000})
  assert.equal(status,0,stderr)
  const replies=stdout.trim().split('\n').map(JSON.parse).sort((a,b)=>a.id-b.id)
  assert.equal(replies[0].result.protocolVersion,'2025-06-18')
  assert.equal(replies[1].result.tools.length,5)
  assert.ok(replies[2].result.resources.length>=13)
  assert.match(replies[3].result.contents[0].text,/polarX/)
  assert.ok(replies[4].error)
  assert.equal(replies[5].result.structuredContent.ok,true)
  assert.match(replies[6].result.structuredContent.source,/  گول/)
  assert.equal(replies[7].result.structuredContent.ok,false)
  assert.match(replies[8].result.structuredContent.disassembly,/PRINT/)
})
test('MCP resolves only supplied sources and fixed libraries',()=>{
  assert.equal(runTool('tohi_check',{source:'USE "./examples/library.tohi"'}).ok,false)
  assert.equal(runTool('tohi_check',{source:'USE "./f.tohi"\nSAY f(2)',files:[{path:'./f.tohi',source:'TEACH f(x) = x + 1'}]}).ok,true)
  assert.equal(runTool('tohi_reference',{query:'مربع'}).matches[0].label,'مربع')
  assert.throws(()=>runTool('tohi_check',{source:'',files:[{path:'./../f.tohi',source:''}]}))
  assert.throws(()=>runTool('tohi_check',{source:' '.repeat(65537)}))
})
