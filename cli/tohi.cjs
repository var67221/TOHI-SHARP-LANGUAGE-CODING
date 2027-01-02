#!/usr/bin/env node
const fs = require('node:fs')
const path = require('node:path')
const {compile, format} = require('../compiler/service.cjs')
const {project}=require('../compiler/project.cjs')
const {disassemble,libraries,loadProgram,bundleSource} = require('../compiler/index.cjs')
const {createTohiVM} = require('../vm/index.cjs')
const native = require('../native/cli.cjs')
const version = require('../package.json').version
const help = `TOHI# Programming Language ${version}
Usage: tohi <command> file.tohi
  probe file.tohi predicate [count] [seed]  Test a unary property and shrink failures
  test --changed [dir]   Run affected trusted tests using project input hashes
  run --bounded    Single file, built-ins only, 1M VM ops, 64 KiB output, 2.5 s
  --locked         Verify imported lib/ sources on run, check, build, web, asm or bundle
  run              Run trusted terminal code on the TOHI bytecode VM
  matrix file.tohi [--json] [--locked]  Check ten targets without executing
  check            Parse, optimize and compile without execution
  check --native   Compile for Linux x86-64 in memory without writing or running a file
  fmt [--check]    Indent safely in place, or check formatting
  asm              Print disassembled bytecode
  web   [-o file]  Export a standalone web program (.html)
  build file.tohi [-t target] [-o file] [--id org.example.app] [--json]
    linux (default), exe (Windows console), vm, html, source, asm, s,
    arm64, riscv64 (assembly), wasm, kernel, kernel64, console (WASM display), site, pwa, android, apk, aab, ios, ipa (signed on Mac)
  build file.tohi -t apk|aab --release [--version-code 1] [--version-name 1.0]
  signing init | remember | forget   Android upload key and Windows password storage
  build main.tohi -t wasm-app --template dashboard.html.in  Embed WASM in trusted HTML
  build --fast --json file.tohi   Compile-only check for agents
  models          List built-in Cloudflare model IDs
  agent [options] "request"   Draft, check and repair a program in a loop
    --file in.tohi  -o new.tohi  --steps 1..8  --test  --chat  --model ID
  ask [--model ID] "question"    TOHI Intelligence via Cloudflare or a custom provider
  bundle [-o file] Inline libraries in a portable .tohi program
  lib list | add | update | verify  Manage individual project libraries
  serve folder [port]  Preview a trusted HTML, CSS, JS or PWA directory on localhost
  init name --systems  Create an interactive kernel and WebAssembly project
  init name --physics  Create a physics laboratory with two interactive scenes
  init name --design   Create a responsive TOHI DESIGN dashboard
  build file.tohi -t site   Export HTML, a CSS sheet and the VM host script
  libraries [name] List bundled modules or print their TOHI# source
  init [directory] [--game|--app|--kernel]  Create a project with sources
  test [directory] Run trusted *.test.tohi files on the VM
  skills           List or install project-local AI skills
  mcp              Start the read-only MCP compiler service on stdio
  lsp              Start the language server on stdio
  version | help   Show version or usage
Outputs never overwrite existing files. For graphics and UI use web.`

function web(bundle) {
  const read = file => fs.readFileSync(require.resolve(file),'utf8')
    .split('\nmodule.exports =')[0].split('\n').filter(s=>!s.includes(' = require(')).join('\n')
  return require('../vm/web.cjs').makeWebPage(bundle,{},2,
    read('../compiler/bytecode.cjs')+'\n'+read('../vm/physics.cjs')+'\n'+read('../vm/index.cjs'))
}

function checkTerminal(bundle,vm=createTohiVM(bundle,{})){
  const webCalls=new Set()
  for(const f of bundle.functions) for(const [op,a] of f.code){
    const name=f.consts[a]
    if(op===require('../compiler/bytecode.cjs').OP.LOAD_G && typeof name==='string' &&
      /^__[A-Z]/.test(name) && !(name in vm.globals))webCalls.add(name)
  }
  if(webCalls.size)throw Error('This program uses web features ('+[...webCalls].join(', ')+'). Use tohi web.')
}
async function run(bundle) {
  const started=performance.now()
  let input
  const vm=createTohiVM(bundle,{
    props:{TIME:()=> (performance.now()-started)/1000},
    print:v=>console.log(v!==null && typeof v==='object'?JSON.stringify(v):String(v)),
    clear:()=>console.clear(),
    ask:async prompt=>{
      if(!input) input=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity})[Symbol.asyncIterator]()
      process.stdout.write(prompt+' ')
      return (await input.next()).value??''
    }
  })
  checkTerminal(bundle,vm)
  try{await vm.run()}finally{await input?.return?.()}
}

async function main(args) {
  const [action,...rest]=args
  if(action==='--bounded-child')return require('./bounded.cjs').child(checkTerminal)
  if(action==='run'&&rest.includes('--bounded')){
    rest.splice(rest.indexOf('--bounded'),1)
    if(rest.length!==1||rest[0].startsWith('-'))throw Error('tohi run --bounded file.tohi')
    return require('./bounded.cjs').launch(rest[0])
  }
  if(action==='--install-path'||action==='--remove-path')return require('./path.cjs')(action==='--install-path'?'add':'remove')
  if(action==='lib')return require('./lib.cjs')(rest)
  if(action==='matrix')return require('./matrix.cjs').command(rest)
  if(action==='serve')return require('./serve.cjs')(rest)
  if(action==='folder'||action==='inspect')return require('./explorer.cjs')(action,rest,main)
  if(action==='probe')return require('./verify.cjs').probe(rest,run)
  if(action==='test'&&rest.includes('--changed')){const a=rest.filter(x=>x!=='--changed');if(a.length>1)throw Error(help);return require('./verify.cjs').changed(path.resolve(a[0]||'.'),run)}
  if(!action||['help','--help','-h'].includes(action))return console.log(help)
  if(['version','--version','-v'].includes(action))return console.log('TOHI# '+version)
  if(['build','biuld'].includes(action.toLowerCase()))return require('./build.cjs').build(rest)
  if(action==='signing')return require('./signing.cjs').command(rest)
  if(action==='models')return console.log(Object.entries(require('./models.json')).map(([id,name])=>id.padEnd(10)+name).join('\n'))
  if(action==='ask'||action==='agent')return require('./intelligence.cjs').ask(rest,action==='agent')
  if(action==='skills')return require('../ai/install.cjs').skills(rest)
  if(action==='mcp')return require('../ai/server.cjs').serve()
  if(action==='libraries'){
    if(rest[0]==='animition')rest[0]='animation'
    if(rest[0]==='liquidglass')rest[0]='design'
    if(!rest.length)return console.log(Object.keys(libraries).join('\n'))
    if(rest.length!==1||!Object.hasOwn(libraries,rest[0]))throw Error('Unknown library')
    return process.stdout.write(libraries[rest[0]])
  }
  if(action==='init'||action==='test'){
    if(action==='init'&&rest.length===2){
      const templates={'--physics':['physics','main.tohi','resonance.tohi','resonance-ar.tohi','flux.tohi','flux-ar.tohi'],'--design':['design','main.tohi','arabic.tohi','motion.tohi','orbit-ar.tohi','prism.tohi','prism-ar.tohi'],'--app':['cafe','main.tohi','logic/prices.tohi','assets/menu.json','prices.test.tohi'],
       '--game':['relay','main.tohi','logic/flight.tohi','assets/level.json','assets/ship.png','assets/ping.wav','flight.test.tohi'],
       '--systems':['systems','monitor.tohi','dispatch.tohi','pixels.tohi','dashboard.html.in'],
       '--kernel':['systems','screen.tohi']}
      if(!Object.hasOwn(templates,rest[1]))throw Error(help)
      const [name,...files]=templates[rest[1]],dir=path.resolve(rest[0])
      const data=Object.fromEntries(files.map(f=>[name==='systems'&&f===files[0]?'main.tohi':f,fs.readFileSync(path.join(__dirname,'../examples',name,f))]))
      require('./build.cjs').save(dir,data)
      return console.log('TOHI# · '+dir+' · '+(name==='physics'?'tohi build resonance.tohi -t html':'tohi build . -t '+(rest[1]==='--systems'?'kernel64':name==='systems'?'kernel':'html')))
    }
    if(rest.length>1)throw Error(help)
    const dir=path.resolve(rest[0]||'.')
    if(action==='init'){
      const files={
        'main.tohi':'USE "./math.tohi"\nSAY total(6, 7)\n',
        'math.tohi':'TEACH total(x, y) = x * y\n',
        'math.test.tohi':'USE "./math.tohi"\nASSERT total(6, 7) == 42, "Expected 42"\nتحقق total(3, 0) == 0\n'
      }
      fs.mkdirSync(dir,{recursive:true})
      const targets=Object.keys(files)
      if(targets.some(f=>fs.existsSync(path.join(dir,f))))throw Error('Project files already exist')
      for(const name of targets)fs.writeFileSync(path.join(dir,name),files[name],{flag:'wx'})
      return console.log('TOHI# · '+dir+' · tohi run main.tohi · tohi test')
    }
    const files=fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isFile()&&x.name.endsWith('.test.tohi')).map(x=>x.name).sort()
    if(!files.length)throw Error('No *.test.tohi files in '+dir)
    let failed=0
    for(const name of files){
      const f=path.join(dir,name)
      try{await run(compile(fs.readFileSync(f,'utf8'),project(f)));console.log('PASS '+name)}
      catch(e){failed++;console.error('FAIL '+name+' '+(e.file||name)+':'+(e.line||1)+' '+e.message)}
    }
    console.log((files.length-failed)+' passed · '+failed+' failed')
    if(failed)process.exitCode=1
    return
  }
  if(action==='lsp')return require('../language-server/server.cjs').serve()
  if(!['run','check','fmt','asm','build','web','bundle'].includes(action))throw Error(help)
  const locked=action!=='fmt'&&rest.includes('--locked')
  if(locked)rest.splice(rest.indexOf('--locked'),1)
  const nativeCheck=action==='check' && rest.includes('--native')
  if(nativeCheck)rest.splice(rest.indexOf('--native'),1)
  const check=action==='fmt' && rest.includes('--check')
  if(check)rest.splice(rest.indexOf('--check'),1)
  let [file,flag,output]=rest
  if(!file || (rest.length!==1 && !(rest.length===3 && flag==='-o' && ['web','build','bundle'].includes(action))))throw Error(help)
  file=require('../compiler/project.cjs').entryFile(file)
  const text=fs.readFileSync(file,'utf8')
  const options=project(file,undefined,{locked})
  if(nativeCheck){
    const {out,svg}=native(text,options)
    return console.log('OK '+file+' · Linux x86-64 ELF · '+(svg?'SVG':'text')+' · '+out.byteLength+' bytes')
  }
  if(action==='fmt'){
    const fixed=format(text,options)
    if(fixed!==text){
      if(check)throw Error(file+' needs formatting')
      fs.writeFileSync(file,fixed)
    }
    return
  }
  if(action==='web'||action==='bundle'){
    const dest=output||path.join(path.dirname(file),path.parse(file).name+(action==='bundle'?'.bundle.tohi':'.html'))
    const data=action==='bundle'?bundleSource(loadProgram(text,options).units):web(compile(text,options))
    fs.writeFileSync(dest,data,{flag:'wx',mode:0o644})
    return console.log(dest)
  }
  const bundle=compile(text,options)
  if(action==='check'){
    for(const w of require('../compiler/lint.cjs').lint(text,options))console.error('WARN '+file+':'+w.line+' '+w.message)
    return console.log('OK '+file+' · '+bundle.stats.optOps+' instructions')
  }
  if(action==='asm')return console.log(disassemble(bundle))
  await run(bundle)
}
module.exports={main,web,run,checkTerminal}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{
  console.error((e.file||(['ask','agent'].includes(process.argv[2])?'TOHI Intelligence':process.argv.slice(3).find(arg=>!arg.startsWith('--')))||'tohi')+':'+(e.line||1)+': '+e.message)
  process.exitCode=1
})
