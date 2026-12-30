const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const {compile}=require('../compiler/service.cjs')
const {project}=require('../compiler/project.cjs')
const {system}=require('../native/system.cjs')
const cli=(...args)=>execFileSync(process.execPath,['cli/tohi.cjs',...args],{encoding:'utf8',stdio:'pipe'})
test('Scaffold standalone game, app and kernel projects without overwriting',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'tohi16-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 for(const kind of ['game','app','kernel']){
  const dir=path.join(root,kind)
  cli('init',dir,'--'+kind)
  assert.throws(()=>cli('init',dir,'--'+kind))
  cli('check',dir)
  if(kind==='kernel'){
   const elf=fs.readFileSync(cli('build',dir,'-t','kernel').trim())
   assert.equal(elf.readUInt32LE(128),0x1badb002)
  }else{
   assert.match(cli('test',dir),/1 passed/)
   const html=fs.readFileSync(cli('build',dir,'-t','html').trim(),'utf8')
   if(kind==='game'){
    assert.ok(html.includes('data:image/png;base64,iVBOR'))
    assert.ok(html.includes('data:audio/wav;base64,UklG'))
   }else assert.ok(html.includes('مقهى النهر'))
  }
 }
})
test('Asset declarations reject traversal, symlinks, unsupported data and invalid JSON',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'assets-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 const assets=path.join(root,'assets')
 fs.mkdirSync(assets)
 fs.writeFileSync(path.join(root,'secret.txt'),'private')
 fs.writeFileSync(path.join(assets,'bad.json'),'{')
 fs.writeFileSync(path.join(assets,'hello.txt'),'مرحبا')
 fs.writeFileSync(path.join(assets,'bad.js'),'unsafe')
 const read=spec=>compile('ضم "'+spec+'" باسم كلمة\nگول كلمة',project(path.join(root,'main.tohi')))
 assert.ok(read('./assets/hello.txt'))
 for(const bad of ['../secret.txt','./assets/../secret.txt','./assets/bad.js','./assets/bad.json','./assets/none.wav','./assets/..\\secret.txt'])assert.throws(()=>read(bad),/asset/)
 if(process.platform!=='win32'){
  fs.symlinkSync('../secret.txt',path.join(assets,'linked.txt'))
  assert.throws(()=>read('./assets/linked.txt'),/asset/)
 }
})
test('Signed i32 comparisons have the same result on WebAssembly and x86-64',t=>{
 const ops=['==','!=','<','<=','>','>=']
 const src=ops.map((op,i)=>'TEACH cmp'+i+'(x,y) = x '+op+' y').join('\n')
 const {exports}=new WebAssembly.Instance(new WebAssembly.Module(system(src,{},'wasm')))
 const expected=[0,1,1,1,0,0]
 for(let i=0;i<ops.length;i++)assert.equal(exports['cmp'+i](-1,1),expected[i])
 if(process.platform!=='linux'||process.arch!=='x64')return
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'i32-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 fs.writeFileSync(path.join(root,'ops.s'),system(src,{},'s'))
 fs.writeFileSync(path.join(root,'test.c'),ops.map((_,i)=>'extern int cmp'+i+'(int,int);').join('\n')+'\nint main(){return '+expected.map((v,i)=>'cmp'+i+'(-1,1)!='+v).join(' || ')+';}')
 execFileSync('gcc',['ops.s','test.c','-o','test'],{cwd:root})
 execFileSync(path.join(root,'test'))
})
