const fs=require('node:fs'),path=require('node:path')
const dest=path.resolve('../dist/xs-app')
fs.rmSync(dest,{recursive:true,force:true})
fs.mkdirSync(dest,{recursive:true})
for(const file of ['ai','cli','compiler','language-server','vm','native/emit.js','native/runtime.json','native/system.cjs','native/cli.cjs','examples','design/fonts','design/LICENSES.txt','design/material.js','design/material.css','design/symbols.svg','site/tohi.webp','LICENSE','desktop/main.cjs','desktop/preload.cjs','desktop/worker.cjs','desktop/index.html','desktop/style.css']){
 fs.cpSync('../'+file,path.join(dest,file),{recursive:true})
}
fs.writeFileSync(path.join(dest,'package.json'),JSON.stringify({...require('../package.json'),name:'tohi-xs-code',version:require('./package.json').version,productName:'TOHI XS CODE',main:'desktop/main.cjs'}))
const write=(file,fn)=>fs.writeFileSync(path.join(dest,file),fn(fs.readFileSync(path.join(dest,file),'utf8')))
write('design/material.css',s=>s.replaceAll('url(/fonts/','url(./fonts/'))
write('design/material.js',s=>s.replace('seed:"#006c57"','seed:"#784bb6"'))
write('desktop/index.html',s=>s.replace('<!--icons-->',fs.readFileSync('../design/symbols.svg','utf8')))
require('esbuild').buildSync({entryPoints:['ui.js'],target:'chrome130',bundle:true,legalComments:'eof',outfile:path.join(dest,'desktop/ui.js')})
// Retain notices for all direct and transitive UI dependencies.
const packages=require('./package-lock.json').packages
const notices=[]
for(const folder of Object.keys(packages)){
 if(!folder||!fs.existsSync(folder))continue
 const name=fs.readdirSync(folder).find(n=>/^licen[cs]e(\.md|\.txt)?$/i.test(n))
 if(name)notices.push(folder+'\n'+fs.readFileSync(path.join(folder,name),'utf8'))
}
fs.writeFileSync(path.join(dest,'THIRD-PARTY.txt'),notices.join('\n\n'))
