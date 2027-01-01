// Restricted, freestanding i32 backend. Reuse the real TOHI parser and linker.
const {parseProgram}=require('../compiler/index.cjs')
const sym=/^[A-Za-z_][A-Za-z_0-9]{0,62}$/
function system(src,options,target){
 const defs=parseProgram(src,options).body, names=new Map(), extern=new Map()
 const reject=msg=>{throw Error('TOHI i32: '+msg)}
 if(!defs.length||defs.length>256)reject('Expected 1–256 functions')
 for(const f of defs){
  if(f.type!=='FnDecl'||f.memo||!sym.test(f.name)||f.params.length>6||new Set(f.params).size!==f.params.length||
    f.body.length!==1||f.body[0].type!=='Return'||names.has(f.name))reject('Use unique ASCII function names, 0–6 arguments and one return expression')
  names.set(f.name,f.params.length)
 }
 for(const [,id,n] of src.matchAll(/^\s*#\s*extern\s+(\w+)\/(\d+)\s*$/gm)){
  if(!['s','arm64'].includes(target)||!sym.test(id)||names.has(id)||+n>6)reject('Invalid external symbol '+id)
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
 const funcs=defs.map(f=>{
  const out=[]
  function expr(x,d=0){
   if(!x||d>64)reject('Invalid expression or nesting too deep')
   if(x.type==='Lit'&&Number.isInteger(x.val)&&x.val>=0&&x.val<=2147483647)out.push(['const',x.val])
   else if(x.type==='Id'&&f.params.includes(x.name))out.push(['arg',f.params.indexOf(x.name)])
   else if(x.type==='Bin'&&Object.hasOwn(ops,x.op)){expr(x.left,d+1);expr(x.right,d+1);out.push(['op',x.op])}
   else if(x.type==='Call'&&x.callee.type==='Id'&&names.get(x.callee.name)===x.args.length){
    for(const arg of x.args)expr(arg,d+1)
    out.push(['call',x.callee.name])
   }else if(x.type==='Call'&&x.callee.type==='Id'&&!names.has(x.callee.name)&&Object.hasOwn(bits,x.callee.name)&&x.args.length===2){
    expr(x.args[0],d+1);expr(x.args[1],d+1);out.push(['op',x.callee.name])
   }else reject('Unsupported value at line '+(x.line||1)+'. Use integer literals, parameters, + - *, comparisons and declared calls')
  }
  expr(f.body[0].value)
  return {...f,out}
 })
 if(target==='arm64'){
  // AAPCS64 leaf and nested functions. Every temporary keeps SP aligned.
  const inst={'+':'add','-':'sub','*':'mul',BIT_AND:'and',BIT_OR:'orr',BIT_XOR:'eor',SHL:'lslv',SHR:'asrv',USHR:'lsrv'}
  const cond={'==':'eq','!=':'ne','<':'lt','>':'gt','<=':'le','>=':'ge'}
  const lines=['.text',...Array.from(extern.keys(),n=>'.extern '+n)]
  for(const f of funcs){
   lines.push('.p2align 2','.globl '+f.name,'.type '+f.name+',%function',f.name+':',
     'stp x29, x30, [sp, #-48]!','mov x29, sp')
   f.params.forEach((_,i)=>lines.push('str w'+i+', [x29, #'+(16+4*i)+']'))
   for(const [k,v] of f.out){
    if(k==='const')lines.push('movz w0, #'+(v&65535),'movk w0, #'+(v>>>16)+', lsl #16')
    if(k==='arg')lines.push('ldr w0, [x29, #'+(16+4*v)+']')
    if(k==='op'){
     lines.push('ldr w1, [sp], #16','ldr w0, [sp], #16')
     if(inst[v])lines.push(inst[v]+' w0, w0, w1')
     else lines.push('cmp w0, w1','cset w0, '+cond[v])
    }
    if(k==='call'){
     for(let i=names.get(v)-1;i>=0;i--)lines.push('ldr w'+i+', [sp], #16')
     lines.push('bl '+v)
    }
    lines.push('str w0, [sp, #-16]!')
   }
   lines.push('ldr w0, [sp], #16','ldp x29, x30, [sp], #48','ret','.size '+f.name+',.-'+f.name)
  }
  return Buffer.from(lines.join('\n')+'\n.section .note.GNU-stack,"",%progbits\n')
 }
 if(target==='s'){
  const r=['%edi','%esi','%edx','%ecx','%r8d','%r9d']
  let lines=['.text',...Array.from(extern.keys(),n=>'.extern '+n)]
  for(const f of funcs){
   lines.push('.globl '+f.name,'.type '+f.name+',@function',f.name+':','pushq %rbp','movq %rsp,%rbp','subq $32,%rsp')
   f.params.forEach((_,i)=>lines.push('movl '+r[i]+',-'+(i+1)*4+'(%rbp)'))
   let depth=0
   for(const [k,v] of f.out){
    if(k==='const')lines.push('movl $'+v+',%eax')
    if(k==='arg')lines.push('movl -'+(v+1)*4+'(%rbp),%eax')
    if(k==='op'){lines.push('popq %rcx','popq %rax',ops[v][0]+(v.length===1&&'+-*'.includes(v)?' %ecx,%eax':''));depth-=2}
    if(k==='call'){
     for(let i=names.get(v)-1;i>=0;i--){lines.push('popq %rax','movl %eax,'+r[i]);depth--}
     if(depth%2)lines.push('subq $8,%rsp')
     lines.push('call '+v)
     if(depth%2)lines.push('addq $8,%rsp')
    }
    lines.push('pushq %rax');depth++
   }
   lines.push('popq %rax','leave','ret','.size '+f.name+',.-'+f.name)
  }
  return Buffer.from(lines.join('\n')+'\n.section .note.GNU-stack,"",@progbits\n')
 }
 if(target==='wasm'){
  function leb(n,signed=false){
   let out=[]
   for(;;){const b=n&127;n>>=7
    if(n===0&&(!signed||!(b&64))||signed&&n===-1&&(b&64))return [...out,b]
    out.push(b|128)}
  }
  const vec=a=>[...leb(a.length),...a],sec=(n,a)=>[n,...vec([...leb(funcs.length),...funcs.flatMap(a)])]
  const ids=[...names.keys()]
  return Buffer.from([0,97,115,109,1,0,0,0,
   ...sec(1,f=>[96,...vec(f.params.map(()=>127)),1,127]),...sec(3,(_,i)=>leb(i)),
   ...sec(7,(f,i)=>[...vec(Buffer.from(f.name)),0,...leb(i)]),
   ...sec(10,f=>vec([0,...f.out.flatMap(([k,v])=>k==='arg'?[32,v]:k==='const'?[65,...leb(v,true)]:k==='op'?[ops[v][1]]:[16,...leb(ids.indexOf(v))]),11]))])
 }
 const grid=!names.has('kernel')&&names.get('cell')===2
 if(target!=='kernel'||(!grid&&names.get('kernel')!==0))reject('Define TEACH kernel() or TEACH cell(x, y)')
 // Multiboot v1 enters protected mode. Use an isolated 64 KiB stack in the load segment.
 const offsets=new Map(),patches=[],base=0x100000,entry=256,stack=0x200000
 const b=[],word=v=>[v&255,v>>>8&255,v>>>16&255,v>>>24&255]
 const call=v=>{b.push(0xe8);patches.push([b.length,v]);b.push(0,0,0,0)}
 b.push(0xfa,0xfc,0xbc,...word(stack))
 if(grid){
  // EBX and ESI are column and row. EDI advances over 2,000 VGA text cells.
  // Our restricted functions use EAX, ECX and the stack, preserving all three.
  b.push(0xbf,...word(0xb8000),0x31,0xf6)
  const row=b.length
  b.push(0x31,0xdb)
  const col=b.length
  b.push(0x53,0x56);call('cell')
  b.push(0x83,0xc4,8,0x66,0xab,0xe6,0xe9,0x43,0x83,0xfb,80)
  b.push(0x7c,(col-b.length-2)&255)
  b.push(0xb0,10,0xe6,0xe9,0x46,0x83,0xfe,25)
  b.push(0x7c,(row-b.length-2)&255)
 }else{
  call('kernel')
  b.push(0xe6,0xe9,0xb4,0x0f,0x66,0xa3,...word(0xb8000))
 }
 b.push(0xf4,0xeb,0xfd)
 let steps=0
 const visit=(id,seen,baseDepth=0)=>{
  if(seen.has(id)||seen.size>48||++steps>4096)reject('Kernel requires bounded, nonrecursive calls')
  const f=funcs.find(x=>x.name===id)
  let depth=baseDepth+2
  for(const [k,v] of f.out){
   if(k==='call'){visit(v,new Set([...seen,id]),depth);depth-=names.get(v)}
   depth+=k==='op'?-1:1
   if(depth>=16000)reject('Kernel stack limit')
  }
 }
 visit(grid?'cell':'kernel',new Set(),grid?2:0)
 for(const f of funcs){
  offsets.set(f.name,b.length);b.push(0x55,0x89,0xe5)
  for(const [k,v] of f.out){
   if(k==='const')b.push(0x68,...word(v))
   if(k==='arg')b.push(0xff,0x75,8+4*(f.params.length-v-1))
   if(k==='op')b.push(0x59,0x58,...ops[v][2],0x50)
   if(k==='call'){call(v);b.push(0x83,0xc4,names.get(v)*4,0x50)}
  }
  b.push(0x58,0xc9,0xc3)
 }
 if(b.length>0x80000)reject('Kernel too large')
 const buf=Buffer.alloc(entry+b.length);Buffer.from(b).copy(buf,entry)
 for(const [offset,id] of patches)buf.writeInt32LE(offsets.get(id)-offset-4,entry+offset)
 buf.set([127,69,76,70,1,1,1]);buf.set([2,0,3,0],16)
 const u=(i,v)=>buf.writeUInt32LE(v>>>0,i)
 u(20,1);u(24,base+entry);u(28,52);buf.set([52,0,32,0,2,0],40)
 ;[1,0,base,base,buf.length,buf.length,5,4096,1,0,stack-65536,stack-65536,0,65536,6,4096].forEach((v,i)=>u(52+4*i,v))
 u(128,0x1badb002);u(132,0);u(136,-0x1badb002)
 return buf
}
module.exports={system}
