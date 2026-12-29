// Compatibility entry point for the v13 CLI.
const fs = require('node:fs')
const { parseProgram, optimizeAST } = require('../compiler/index.cjs')
const { nativeELF } = require('./emit.js')
const compile = src => nativeELF(optimizeAST(parseProgram(src)).ast)
if(require.main===module){
 const [input,output]=process.argv.slice(2)
 if(!input||!output)throw Error('node cli.cjs program.tohi output')
 const b=compile(fs.readFileSync(input,'utf8'))
 fs.writeFileSync(output,b.out,{mode:0o755,flag:'wx'})
}else module.exports=compile
