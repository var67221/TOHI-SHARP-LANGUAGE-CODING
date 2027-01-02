// Restricted, freestanding i32 backend. Reuse the real TOHI parser and linker.
const {parseProgram}=require('../compiler/index.cjs')
const sym=/^[A-Za-z_][A-Za-z_0-9]{0,62}$/
function system(src,options,target){
 const bare=['kernel','kernel64','console'].includes(target)
 const defs=parseProgram(src,options).body, names=new Map(), extern=new Map()
 const reject=msg=>{throw Error('TOHI i32: '+msg)}
 if(!defs.length||defs.length>256)reject('Expected 1–256 functions')
 for(const f of defs){
  if(f.type!=='FnDecl'||f.memo||!sym.test(f.name)||f.params.length>6||new Set(f.params).size!==f.params.length||
    names.has(f.name))reject('Use unique ASCII function names, 0–6 arguments and i32 returns')
  names.set(f.name,f.params.length)
 }
 for(const [,id,n] of src.matchAll(/^\s*#\s*extern\s+(\w+)\/(\d+)\s*$/gm)){
  if(!['s','arm64','riscv64'].includes(target)||!sym.test(id)||names.has(id)||+n>6)reject('Invalid external symbol '+id)
  names.set(id,+n);extern.set(id,+n)
 }
 const ops={'+':['addl',0x6a,[0x01,0xc8]],'-':['subl',0x6b,[0x29,0xc8]],'*':['imull',0x6c,[0x0f,0xaf,0xc1]]}
 const bits={
  BIT_AND:['andl %ecx,%eax',0x71,[0x21,0xc8]],BIT_OR:['orl %ecx,%eax',0x72,[0x09,0xc8]],BIT_XOR:['xorl %ecx,%eax',0x73,[0x31,0xc8]],
  SHL:['shll %cl,%eax',0x74,[0xd3,0xe0]],SHR:['sarl %cl,%eax',0x75,[0xd3,0xf8]],USHR:['shrl %cl,%eax',0x76,[0xd3,0xe8]]
 }
 Object.assign(ops,bits)
 // Signed i32 comparisons produce a canonical 0 or 1 on every systems target.
 for(const [op,cc,wasm,code] of [['==','e',70,148],['!=','ne',71,149],['<','l',72,156],['>','g',74,159],['<=','le',76,158],['>=','ge',78,157]]){
  ops[op]=['cmpl %ecx,%eax\nset'+cc+' %al\nmovzbl %al,%eax',wasm,[0x39,0xc8,0x0f,code,0xc0,0x0f,0xb6,0xc0]]
 }

 const {lower,budget}=require('./targets/lower.cjs')
 const funcs=defs.map(f=>lower(f,names,ops,bits,bare))
 if(target==='wasm')return require('./targets/wasm.cjs')(funcs,names,ops)
 if(['s','arm64','riscv64'].includes(target))return require('./targets/assembly.cjs')(target,funcs,names,ops,extern)
 if(!bare)reject('Unknown target '+target)
 const costs=budget(funcs,names,target==='kernel'?4:8)
 if(names.get('cell')&&costs.get('cell').work>20000)reject('Cell work exceeds the per-cell limit')
 if(target==='console'){
  if(names.get('init')!==0||names.get('step')!==2||names.get('cell')!==3||names.has('kernel'))
   reject('Console needs init(), step(state,key), cell(x,y,state), and no kernel()')
  return require('./targets/console.cjs')(require('./targets/wasm.cjs')(funcs,names,ops))
 }
 return require('./targets/kernel.cjs')(funcs,names,ops,target==='kernel64')
}
module.exports={system}
