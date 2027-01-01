// Mistakes that compile but almost never do what the author meant.
// Warnings only: existing programs keep building exactly as before.
const {loadProgram, compileBytecode} = require('./index.cjs')
const {OP} = require('./bytecode.cjs')
const {createTohiVM} = require('../vm/index.cjs')

// Names that exist only on the web host, read from the host itself so the list cannot drift.
const WEB_NAMES = [...require('node:fs').readFileSync(require.resolve('../vm/web.cjs'),'utf8')
  .matchAll(/^\s+([A-Z][A-Z0-9_]*)\s*:/gm)].map(match=>match[1])

function walk(node, visit){
  if(Array.isArray(node))return node.forEach(x=>walk(x,visit))
  if(!node || typeof node!=='object')return
  visit(node)
  for(const value of Object.values(node))walk(value,visit)
}

function lint(text, options){
  const {ast}=loadProgram(text,options)
  const found=[]
  const add=(line,message)=>found.push({line:line||1,message})
  const functions=new Map()
  for(const node of ast.body||ast)if(node.type==='FnDecl')functions.set(node.name,node)
  walk(ast,node=>{
    if(node.type==='Lit' && node.bare && /[\s+\-*/=<>()[\]]/.test(node.val))
      add(node.line,`"${node.val}" is printed as plain text. Quote it or fix the expression · ينطبع كنص، حطه بين علامتي اقتباس أو صلّح التعبير`)
    if(node.type==='Call' && node.callee?.type==='Id' && functions.has(node.callee.name)){
      const wanted=functions.get(node.callee.name).params.length
      if(node.args.length>wanted)
        add(node.line,`${node.callee.name} takes ${wanted} argument(s), got ${node.args.length} · معاملات زايدة تنهمل`)
    }
  })
  // compileBytecode optimizes the tree it is given, so load a fresh copy.
  const bundle=compileBytecode(loadProgram(text,options).ast)
  const known=new Set([...Object.keys(createTohiVM(bundle,{}).globals),...WEB_NAMES])
  for(const fn of bundle.functions)for(const [op,a] of fn.code)
    if(op===OP.STORE_G||op===OP.DEF_CONST||op===OP.INC_G)known.add(fn.consts[a])
  // Freestanding targets declare imported functions in a comment.
  const reported=new Set([...text.matchAll(/^# extern ([^\s/]+)\//gm)].map(match=>match[1]))
  for(const fn of bundle.functions)fn.code.forEach(([op,a],i)=>{
    if(op!==OP.LOAD_G)return
    const name=fn.consts[a]
    if(typeof name!=='string'||name.startsWith('__')||known.has(name)||reported.has(name))return
    reported.add(name)
    add(fn.lines[i],`${name} is never defined · الاسم ${name} غير معرّف`)
  })
  return found.sort((a,b)=>a.line-b.line)
}

module.exports={lint}
