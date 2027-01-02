// Structured, typed stack IR. Every expression leaves one i32 and every
// statement restores the previous depth. Names never reach assembler labels
// except for public function symbols checked by the frontend.
function lower(f,names,ops,bits,bare){
 const out=[],bindings=new Map()
 let slots=0,serial=0
 function fail(node,msg){
  throw Object.assign(Error('TOHI i32: '+f.name+' line '+node.line+': '+msg),{line:node.line})
 }
 const emit=(...op)=>out.push(op)
 function slot(){
  if(slots>=96)fail(f,'At most 96 parameters, locals and counters per function')
  return slots++
 }
 f.params.forEach(name=>bindings.set(name,{slot:slot(),fixed:false}))
 function expr(n,d=0){
  if(d>64)fail(n,'Expression is too deep')
  if(n.type==='Lit'&&Number.isInteger(n.val)&&n.val>=-2147483648&&n.val<=2147483647)emit('const',n.val)
  else if(n.type==='Lit'&&typeof n.val==='boolean')emit('const',Number(n.val))
  else if(n.type==='Id'&&bindings.has(n.name))emit('get',bindings.get(n.name).slot)
  else if(n.type==='Bin'&&Object.hasOwn(ops,n.op)){
   expr(n.left,d+1);expr(n.right,d+1);emit('op',n.op)
  }else if(n.type==='Unary'&&n.op==='-'){
   if(n.arg.type==='Lit'&&n.arg.val===2147483648)emit('const',-2147483648)
   else {emit('const',0);expr(n.arg,d+1);emit('op','-')}
  }else if(n.type==='Unary'&&n.op==='!'){
   expr(n.arg,d+1);emit('const',0);emit('op','==')
  }else if(n.type==='Cond'){
   const id=serial++
   expr(n.test,d+1);emit('if',id,true);expr(n.conseq,d+1)
   emit('else',id,true);expr(n.alt,d+1);emit('fi',id)
  }else if(n.type==='Call'&&n.callee.type==='Id'){
   const name=n.callee.name
   if(!names.has(name)&&name==='ASCII_AT'){
    const [text,index]=n.args
    if(n.args.length!==2||text.type!=='Lit'||typeof text.val!=='string'||!/^[\x20-\x7e]{1,255}$/.test(text.val))
     fail(n,'ASCII_AT requires a printable ASCII literal (1..255 bytes) and an index')
    expr(index,d+1);emit('ascii',text.val)
    return
   }
   if(!names.has(name)&&(name==='RAM_READ'||name==='RAM_WRITE')){
    if(n.args.length!==(name==='RAM_READ'?1:2))fail(n,'Wrong argument count: '+name)
    for(const arg of n.args)expr(arg,d+1)
    emit(name==='RAM_READ'?'read':'write')
    return
   }
   const intrinsic=!names.has(name)&&Object.hasOwn(bits,name)
   if((intrinsic?2:names.get(name))!==n.args.length)fail(n,'Unknown function or wrong argument count: '+name)
   for(const arg of n.args)expr(arg,d+1)
   emit(intrinsic?'op':'call',name)
  }else fail(n,'Expected an i32 value, local, integer operation or declared call')
 }
 function block(stmts,depth){
  if(depth>32)fail(f,'Blocks nested too deeply')
  const locals=[]
  let returned=false
  for(const n of stmts){
   if(returned)fail(n,'Unreachable statement')
   if(n.type==='Return'){
    expr(n.value);emit('ret');returned=true
   }else if(n.type==='Var'){
    if(bindings.has(n.name))fail(n,'Duplicate local '+n.name)
    expr(n.init)
    const index=slot()
    bindings.set(n.name,{slot:index,fixed:n.isConst});locals.push(n.name)
    emit('set',index)
   }else if(n.type==='AssignStmt'&&n.target.type==='Id'&&n.op==='='){
    const b=bindings.get(n.target.name)
    if(!b||b.fixed)fail(n,'Expected a mutable local '+n.target.name)
    expr(n.value);emit('set',b.slot)
   }else if(n.type==='If'){
    const id=serial++
    expr(n.test);emit('if',id,false)
    const left=block(n.conseq,depth+1)
    emit('else',id,false)
    const right=block(n.alt||[],depth+1)
    emit('fi',id)
    returned=left&&right
   }else if(n.type==='Repeat'){
    if(bare&&(n.count.type!=='Lit'||!Number.isInteger(n.count.val)||n.count.val<0||n.count.val>65535))
     fail(n,'Kernel REPEAT requires a literal from 0 to 65535')
    const id=serial++,counter=slot()
    expr(n.count);emit('set',counter);emit('loop',id,counter,n.count.val)
    block(n.body,depth+1)
    emit('again',id,counter)
   }else fail(n,'Unsupported systems statement '+n.type)
  }
  for(const name of locals)bindings.delete(name)
  return returned
 }
 if(!block(f.body,0))fail(f,'All paths must return an i32')
 return {...f,out,slots}
}

// Bound stack and instruction work conservatively, counting both branches.
// Check cycles even in uncalled helpers. Memoize shared call subgraphs.
function budget(funcs,names,wordBytes){
 const costs=new Map(),visiting=new Set(),byName=new Map(funcs.map(f=>[f.name,f]))
 function visit(name){
  if(costs.has(name))return costs.get(name)
  if(visiting.has(name))throw Error('Kernel requires nonrecursive calls')
  visiting.add(name)
  const f=byName.get(name)
  const frame=2+f.slots
  let depth=0,peak=frame,work=0,factor=1
  const stack=[]
  for(const [k,v,a,n] of f.out){
   work+=factor
   if(k==='call'){
    const child=visit(v)
    peak=Math.max(peak,frame+depth+child.peak)
    work+=factor*child.work
    depth+=1-names.get(v)
   }else if(k==='loop'){
    stack.push(factor)
    factor*=Math.max(1,n)
   }else if(k==='again')factor=stack.pop()
   else if(k==='const'||k==='get')depth++
   else if(['op','if','set','ret','write'].includes(k)||(k==='else'&&a))depth--
   peak=Math.max(peak,frame+depth)
   if(peak*wordBytes>64000)throw Error('Kernel stack limit')
   if(!Number.isSafeInteger(work)||work>2000000)throw Error('Kernel work limit exceeded in '+name)
  }
  visiting.delete(name)
  costs.set(name,{peak,work})
  return costs.get(name)
 }
 for(const f of funcs)visit(f.name)
 return costs
}
module.exports={lower,budget}
