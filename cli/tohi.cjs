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
  run              Run trusted terminal code on the TOHI bytecode VM
  check            Parse, optimize and compile without execution
  check --native   Compile for Linux x86-64 in memory without writing or running a file
  fmt [--check]    Indent safely in place, or check formatting
  asm              Print disassembled bytecode
  web   [-o file]  Export a standalone web program (.html)
  build [-o file]  Export a Linux x86-64 ELF (.run)
  bundle [-o file] Inline libraries in a portable .tohi program
  libraries [name] List bundled modules or print their TOHI# source
  init [directory] Create a sample project and tests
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
    read('../compiler/bytecode.cjs')+'\n'+read('../vm/index.cjs'))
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
  const webCalls=new Set()
  for(const f of bundle.functions) for(const [op,a] of f.code){
    const name=f.consts[a]
    if(op===require('../compiler/bytecode.cjs').OP.LOAD_G && typeof name==='string' &&
      /^__[A-Z]/.test(name) && !(name in vm.globals))webCalls.add(name)
  }
  if(webCalls.size)throw Error('This program uses web features ('+[...webCalls].join(', ')+'). Use tohi web.')
  try{await vm.run()}finally{await input?.return?.()}
}

async function main(args) {
  const [action,...rest]=args
  if(!action||['help','--help','-h'].includes(action))return console.log(help)
  if(['version','--version','-v'].includes(action))return console.log('TOHI# '+version)
  if(action==='skills')return require('../ai/install.cjs').skills(rest)
  if(action==='mcp')return require('../ai/server.cjs').serve()
  if(action==='libraries'){
    if(!rest.length)return console.log(Object.keys(libraries).join('\n'))
    if(rest.length!==1||!Object.hasOwn(libraries,rest[0]))throw Error('Unknown library')
    return process.stdout.write(libraries[rest[0]])
  }
  if(action==='init'||action==='test'){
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
  const nativeCheck=action==='check' && rest.includes('--native')
  if(nativeCheck)rest.splice(rest.indexOf('--native'),1)
  const check=action==='fmt' && rest.includes('--check')
  if(check)rest.splice(rest.indexOf('--check'),1)
  const [file,flag,output]=rest
  if(!file || (rest.length!==1 && !(rest.length===3 && flag==='-o' && ['web','build','bundle'].includes(action))))throw Error(help)
  const text=fs.readFileSync(file,'utf8')
  const options=project(file)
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
  if(action==='build'||action==='web'||action==='bundle'){
    const elf=action==='build'
    const dest=output||path.join(path.dirname(file),path.parse(file).name+(elf?'.run':action==='bundle'?'.bundle.tohi':'.html'))
    const data=elf?native(text,options).out:action==='bundle'?bundleSource(loadProgram(text,options).units):web(compile(text,options))
    fs.writeFileSync(dest,data,{flag:'wx',mode:elf?0o755:0o644})
    return console.log(dest)
  }
  const bundle=compile(text,options)
  if(action==='check')return console.log('OK '+file+' · '+bundle.stats.optOps+' instructions')
  if(action==='asm')return console.log(disassemble(bundle))
  await run(bundle)
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{
  console.error((e.file||process.argv.slice(3).find(arg=>!arg.startsWith('--'))||'tohi')+':'+(e.line||1)+': '+e.message)
  process.exitCode=1
})
module.exports={main,web}
