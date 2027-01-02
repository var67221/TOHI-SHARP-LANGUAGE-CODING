// All three ABIs use a frame pointer for bindings and a separate value stack.
// AArch64 and RV64 keep SP aligned at every instruction, x86-64 at each call.
module.exports=function assembly(target,funcs,names,ops,extern){
 const arm=target==='arm64',rv=target==='riscv64',x86=target==='s'
 const r=['%edi','%esi','%edx','%ecx','%r8d','%r9d']
 const reg=i=>arm?'w'+i:rv?'a'+i:r[i]
 const type=arm?'%':'@'
 const lines=['.text',...Array.from(extern.keys(),n=>'.extern '+n)]
 if(funcs.some(f=>f.out.some(([k])=>k==='read'||k==='write')))
  lines.push('.bss','.balign 16','.Ltohi_ram:','.zero 4096','.text')
 const emit=(...items)=>lines.push(...items)
 const cond={'==':'eq','!=':'ne','<':'lt','>':'gt','<=':'le','>=':'ge'}
 const aop={'+':'add','-':'sub','*':'mul',BIT_AND:'and',BIT_OR:'orr',BIT_XOR:'eor',SHL:'lslv',SHR:'asrv',USHR:'lsrv'}
 const rop={'+':'addw','-':'subw','*':'mulw',BIT_AND:'and',BIT_OR:'or',BIT_XOR:'xor',SHL:'sllw',SHR:'sraw',USHR:'srlw'}
 const rel={'==':['xor a0,a0,a1','seqz a0,a0'],'!=':['xor a0,a0,a1','snez a0,a0'],
  '<':['slt a0,a0,a1'],'>':['slt a0,a1,a0'],'<=':['slt a0,a1,a0','xori a0,a0,1'],'>=':['slt a0,a0,a1','xori a0,a0,1']}
 for(const [ix,f] of funcs.entries()){
  const size=Math.ceil((16+4*f.slots)/16)*16
  let depth=0
  const label=(id,s='')=>'.Ltohi_'+ix+'_'+id+s
  function pop(i){
   if(arm)emit('ldr w'+i+', [sp], #16')
   if(rv)emit('lw a'+i+', 0(sp)','addi sp,sp,16')
   if(x86)emit('popq '+(i===0?'%rax':'%rcx'))
   depth--
  }
  function push(){
   if(arm)emit('str w0, [sp, #-16]!')
   if(rv)emit('addi sp,sp,-16','sw a0,0(sp)')
   if(x86)emit('pushq %rax')
   depth++
  }
  function load(n){
   if(arm)emit('ldr w0, [x29, #'+(16+4*n)+']')
   if(rv)emit('lw a0,'+(16+4*n)+'(s0)')
   if(x86)emit('movl -'+(4*n+4)+'(%rbp),%eax')
  }
  function store(n,src=arm?'w0':rv?'a0':'%eax'){
   if(arm)emit('str '+src+', [x29, #'+(16+4*n)+']')
   if(rv)emit('sw '+src+','+(16+4*n)+'(s0)')
   if(x86)emit('movl '+src+',-'+(4*n+4)+'(%rbp)')
  }
  const jump=dest=>emit((arm?'b ':rv?'j ':'jmp ')+dest)
  emit('.p2align 2','.globl '+f.name,'.type '+f.name+','+type+'function',f.name+':')
  if(arm)emit('stp x29, x30, [sp, #-'+size+']!','mov x29, sp')
  if(rv)emit('addi sp,sp,-'+size,'sd ra,0(sp)','sd s0,8(sp)','mv s0,sp')
  if(x86)emit('pushq %rbp','movq %rsp,%rbp','subq $'+size+',%rsp')
  f.params.forEach((_,i)=>store(i,reg(i)))
  for(const [k,v,a] of f.out){
   switch(k){
    case 'const':
     if(arm)emit('movz w0, #'+(v&65535),'movk w0, #'+(v>>>16)+', lsl #16')
     if(rv)emit('li a0,'+v)
     if(x86)emit('movl $'+v+',%eax')
     push();break
    case 'get':load(v);push();break
    case 'set':pop(0);store(v);break
    case 'op':
     pop(1);pop(0)
     if(arm){
      if(aop[v])emit(aop[v]+' w0, w0, w1')
      else emit('cmp w0, w1','cset w0, '+cond[v])
     }
     if(rv){
      if(rop[v])emit(rop[v]+' a0,a0,a1')
      else emit(...rel[v])
     }
     if(x86)emit(ops[v][0]+(v.length===1&&'+-*'.includes(v)?' %ecx,%eax':''))
     push();break
    case 'ascii':{
     const table=label('text'+lines.length),end=table+'_done'
     pop(0)
     emit('.pushsection .rodata',table+':','.byte '+Array.from(Buffer.from(v)).join(','),'.popsection')
     if(x86)emit('cmpl $'+v.length+',%eax','jb 1f','xorl %eax,%eax','jmp '+end,'1:','movl %eax,%eax','leaq '+table+'(%rip),%rdx','movzbl (%rdx,%rax),%eax')
     if(arm)emit('cmp w0, #'+v.length,'b.lo 1f','mov w0, #0','b '+end,'1:','adrp x2, '+table,'add x2, x2, :lo12:'+table,'ldrb w0, [x2,w0,uxtw]')
     if(rv)emit('li t0,'+v.length,'bltu a0,t0,1f','li a0,0','j '+end,'1:','lla t0,'+table,'add t0,t0,a0','lbu a0,0(t0)')
     emit(end+':');push();break
    }
    case 'read':
    case 'write':{
     const end=label('ram'+lines.length)
     if(k==='write')pop(1)
     pop(0)
     if(x86){
      emit('cmpl $1024,%eax','jb 1f','xorl %eax,%eax','jmp '+end,'1:','movl %eax,%eax','leaq .Ltohi_ram(%rip),%rdx')
      if(k==='write')emit('movl %ecx,(%rdx,%rax,4)','movl %ecx,%eax')
      else emit('movl (%rdx,%rax,4),%eax')
     }
     if(arm){
      emit('cmp w0, #1024','b.lo 1f','mov w0, #0','b '+end,'1:','adrp x2, .Ltohi_ram','add x2, x2, :lo12:.Ltohi_ram')
      if(k==='write')emit('str w1, [x2,w0,uxtw #2]','mov w0,w1')
      else emit('ldr w0, [x2,w0,uxtw #2]')
     }
     if(rv){
      emit('li t0,1024','bltu a0,t0,1f','li a0,0','j '+end,'1:','lla t0,.Ltohi_ram','slli a0,a0,2','add t0,t0,a0')
      if(k==='write')emit('sw a1,0(t0)','mv a0,a1')
      else emit('lw a0,0(t0)')
     }
     emit(end+':');push();break
    }
    case 'call':
     for(let i=names.get(v)-1;i>=0;i--){
      if(x86){pop(0);emit('movl %eax,'+r[i])}
      else pop(i)
     }
     if(x86&&depth%2)emit('subq $8,%rsp')
     emit((arm?'bl ':'call ')+v)
     if(x86&&depth%2)emit('addq $8,%rsp')
     push();break
    case 'if':
     pop(0)
     if(arm)emit('cbz w0, '+label(v,'alt'))
     if(rv)emit('beqz a0,'+label(v,'alt'))
     if(x86)emit('testl %eax,%eax','jz '+label(v,'alt'))
     break
    case 'else':jump(label(v,'end'));emit(label(v,'alt')+':');if(a)depth--;break
    case 'fi':emit(label(v,'end')+':');break
    case 'loop':
     emit(label(v)+':');load(a)
     if(arm)emit('cmp w0, #0','b.le '+label(v,'end'))
     if(rv)emit('blez a0,'+label(v,'end'))
     if(x86)emit('testl %eax,%eax','jle '+label(v,'end'))
     break
    case 'again':
     load(a);emit(arm?'sub w0, w0, #1':rv?'addiw a0,a0,-1':'subl $1,%eax')
     store(a);jump(label(v));emit(label(v,'end')+':');break
    case 'ret':pop(0);jump(label('return'));break
    default:throw Error('Unknown assembly instruction')
   }
  }
  if(depth)throw Error('Unbalanced stack in '+f.name)
  emit(label('return')+':')
  if(arm)emit('ldp x29, x30, [sp], #'+size)
  if(rv)emit('ld ra,0(sp)','ld s0,8(sp)','addi sp,sp,'+size)
  if(x86)emit('leave')
  emit('ret','.size '+f.name+',.-'+f.name)
 }
 return Buffer.from(lines.join('\n')+'\n.section .note.GNU-stack,"",'+type+'progbits\n')
}
