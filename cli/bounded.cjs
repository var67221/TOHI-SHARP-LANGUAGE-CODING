// Run a single terminal program with no project resolver. A resource guard for
// mistakes in reviewed code, not a sandbox for hostile programs.
const fs=require('node:fs'),path=require('node:path')
const {spawnSync}=require('node:child_process')
const maxSource=131072,maxOutput=65536
function launch(file){
 const src=fs.lstatSync(file)
 if(!src.isFile()||src.size>maxSource)throw Error('Expected a regular file up to 128 KiB')
 const input=fs.readFileSync(file)
 if(input.length>maxSource)throw Error('Source limit exceeded')
 const sea=require('node:sea').isSea()
 const args=sea?[]:['--max-old-space-size=96',path.join(__dirname,'tohi.cjs')]
 const env={}
 for(const key of ['SystemRoot','WINDIR','TEMP','TMP'])if(process.env[key])env[key]=process.env[key]
 const r=spawnSync(process.execPath,[...args,'--bounded-child'],{
  input,timeout:2500,killSignal:'SIGKILL',maxBuffer:maxOutput,windowsHide:true,env
 })
 if(r.error?.code==='ETIMEDOUT')throw Error('Execution deadline exceeded (2500 ms)')
 if(r.error||r.signal)throw Error('Bounded process stopped: '+(r.error?.code||r.signal))
 if(r.status)throw Error(r.stderr.toString().trim().slice(0,2048)||'Bounded execution failed')
 process.stdout.write(r.stdout)
}
async function child(checkTerminal){
 const bundle=require('../compiler/service.cjs').compile(fs.readFileSync(0,'utf8'))
 const {OP}=require('../compiler/bytecode.cjs')
 for(const f of bundle.functions)for(const [op] of f.code)
  if(op===OP.ASK||op===OP.SLEEP)throw Error('Interactive input and waits are disabled in bounded mode')
 let bytes=0,output=""
 const vm=require('../vm/index.cjs').createTohiVM(bundle,{
  maxTotalOps:1000000,
  print(value){
   const s=(value!==null&&typeof value==='object'?JSON.stringify(value):String(value))+'\n'
   bytes+=Buffer.byteLength(s)
   if(bytes>maxOutput)throw Error('Output limit exceeded (64 KiB)')
   output+=s
  }
 })
 checkTerminal(bundle,vm)
 await vm.run()
 process.stdout.write(output)
}
module.exports={launch,child}
