// Optional build-time command. Loads the same emitter as the Studio.
const fs=require('node:fs'), path=require('node:path')
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
const source=html.slice(html.indexOf('const TOHI_ENGINE_SOURCE ='),html.indexOf('/* =====================================================================\n   STANDALONE RUNTIME'))
const emitter=html.slice(html.indexOf('const IO_SYMBOLS='),html.indexOf('\n}',html.indexOf('function nativeELF('))+2)
const compile=new Function(source+emitter+'\nreturn src=>nativeELF(TOHI.optimizeAST(TOHI.parseProgram(src)).ast)')()
if(require.main===module){
 const [input,output]=process.argv.slice(2)
 if(!input||!output)throw Error('node cli.cjs program.tohi output')
 const b=compile(fs.readFileSync(input,'utf8'))
 fs.writeFileSync(output,b.out,{mode:0o755,flag:'wx'})
}else module.exports=compile
