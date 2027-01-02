const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const output=path.resolve(process.argv[2]||'dist/tohi.exe')
const executable=path.resolve(process.argv[3]||process.execPath)
const assets={}
function include(f){
 if(fs.statSync(f).isDirectory())for(const name of fs.readdirSync(f))include(f+'/'+name)
 else assets[f]=path.resolve(f)
}
for(const f of ['cli','compiler','vm','language-server','ai','examples/physics','examples/design','examples/cafe','examples/relay','examples/systems','native/targets','native/system.cjs','native/emit.js','native/cli.cjs','native/runtime.json','package.json','LICENSE'])include(f)
fs.mkdirSync(path.dirname(output),{recursive:true})
const worker=output+'.worker.cjs'
const esbuild=require('../design/node_modules/esbuild')
const stub=output+'.libraries.cjs'
fs.writeFileSync(stub,'module.exports='+JSON.stringify(require('../compiler/libraries.cjs')))
// Bundle a staging copy so relative imports resolve exactly as in the source tree.
const stage=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tohi-worker-'))
for(const name of Object.keys(assets)){
 const to=path.join(stage,name)
 fs.mkdirSync(path.dirname(to),{recursive:true})
 fs.copyFileSync(assets[name],to)
}
fs.copyFileSync(stub,path.join(stage,'compiler/libraries.cjs'))
esbuild.buildSync({entryPoints:[path.join(stage,'ai/worker.cjs')],bundle:true,platform:'node',outfile:worker})
fs.rmSync(stage,{recursive:true,force:true});fs.rmSync(stub)
assets['ai/embedded-worker.cjs']=worker
const config=output+'.json'
fs.writeFileSync(config,JSON.stringify({main:path.resolve('cli/sea.cjs'),executable,output,assets,useVfs:true,disableExperimentalSEAWarning:true,useSnapshot:false,useCodeCache:false,execArgv:['--use-system-ca','--use-env-proxy'],execArgvExtension:'none'}))
try{cp.execFileSync(process.execPath,['--build-sea',config],{stdio:'inherit'})}finally{fs.rmSync(config);fs.rmSync(worker)}
