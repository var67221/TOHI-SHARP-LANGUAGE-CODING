const fs=require('node:fs')
const path=require('node:path')
const esbuild=require('esbuild')
const root='../..'
fs.mkdirSync('../../dist',{recursive:true})
esbuild.buildSync({entryPoints:['extension.cjs'],bundle:true,platform:'node',external:['vscode'],
 target:'node18',outfile:'out/extension.cjs',legalComments:'eof'})
fs.rmSync('out/tools',{recursive:true,force:true})
for(const item of ['ai','compiler','vm','cli','language-server','examples/physics','examples/design','examples/cafe','examples/relay','examples/systems','native/targets','native/system.cjs','native/cli.cjs','native/runtime.json','native/emit.js','package.json'])
 fs.cpSync(path.join(root,item),path.join('out/tools',item),{recursive:true})
fs.copyFileSync('../../LICENSE','LICENSE')
