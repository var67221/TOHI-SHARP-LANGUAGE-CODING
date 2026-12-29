#!/usr/bin/env node
const fs = require('node:fs')
const path = require('node:path')
const {compile, format} = require('../compiler/service.cjs')
const {disassemble} = require('../compiler/index.cjs')
const {createTohiVM} = require('../vm/index.cjs')
const native = require('../native/cli.cjs')
const version = require('../package.json').version
const help = `TOHI# Programming Language ${version}
Usage: tohi <command> file.tohi
  run              Run trusted terminal code on the TOHI bytecode VM
  check            Parse, optimize and compile without execution
  fmt [--check]    Indent safely in place, or check formatting
  asm              Print disassembled bytecode
  web   [-o file]  Export a standalone web program (.html)
  build [-o file]  Export a Linux x86-64 ELF (.run)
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
  if(action==='lsp')return require('../language-server/server.cjs').serve()
  if(!['run','check','fmt','asm','build','web'].includes(action))throw Error(help)
  const check=action==='fmt' && rest.includes('--check')
  if(check)rest.splice(rest.indexOf('--check'),1)
  const [file,flag,output]=rest
  if(!file || (rest.length!==1 && !(rest.length===3 && flag==='-o' && ['web','build'].includes(action))))throw Error(help)
  const text=fs.readFileSync(file,'utf8')
  if(action==='fmt'){
    const fixed=format(text)
    if(fixed!==text){
      if(check)throw Error(file+' needs formatting')
      fs.writeFileSync(file,fixed)
    }
    return
  }
  if(action==='build'||action==='web'){
    const elf=action==='build'
    const dest=output||path.join(path.dirname(file),path.parse(file).name+(elf?'.run':'.html'))
    const data=elf?native(text).out:web(compile(text))
    fs.writeFileSync(dest,data,{flag:'wx',mode:elf?0o755:0o644})
    return console.log(dest)
  }
  const bundle=compile(text)
  if(action==='check')return console.log('OK '+file+' · '+bundle.stats.optOps+' instructions')
  if(action==='asm')return console.log(disassemble(bundle))
  await run(bundle)
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{
  console.error((process.argv[3]||'tohi')+':'+(e.line||1)+': '+e.message)
  process.exitCode=1
})
module.exports={main,web}
