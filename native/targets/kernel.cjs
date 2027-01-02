// Both targets enter through a Multiboot v1 ELF32 container.
// kernel64 executes the user program in x86 long mode with i32 values.
const boot=require('./boot.json')
module.exports=function kernel(funcs,names,ops,long){
 const mode=names.get('kernel')===0?0:names.get('cell')===2?1:
  names.get('cell')===3&&names.get('init')===0&&names.get('step')===2?2:-1
 if(mode<0)throw Error('Define kernel(), cell(x,y), or init() + step(state,key) + cell(x,y,state)')
 const entry=256,base=0x100000,stack=0x200000,stride=long?8:4
 const b=[...Buffer.from(boot[long?64:32],'hex')],offsets=new Map(),patches=[]
 const word=v=>[v&255,v>>>8&255,v>>>16&255,v>>>24&255]
 b[28]=mode
 for(const [i,name] of ['kernel','init','cell','step'].entries()){
  if(names.has(name))patches.push([9+5*i,name])
 }
 function ref(key,...prefix){
  b.push(...prefix);patches.push([b.length,key]);b.push(0,0,0,0)
 }
 for(const f of funcs){
  const pos=i=>i<f.params.length?stride*(1+f.params.length-i):-stride*(i-f.params.length+1)
  const label=(id,s='')=>f.name+':'+id+s
  offsets.set(f.name,b.length)
  b.push(0x55)
  if(long)b.push(0x48)
  b.push(0x89,0xe5)
  const locals=f.slots-f.params.length
  if(locals){
   if(long)b.push(0x48)
   b.push(0x81,0xec,...word(stride*locals))
  }
  for(const [k,v,a] of f.out){
   switch(k){
    case 'const':b.push(0x68,...word(v));break
    case 'get':b.push(0x8b,0x85,...word(pos(v)),0x50);break
    case 'set':b.push(0x58,0x89,0x85,...word(pos(v)));break
    case 'op':b.push(0x59,0x58,...ops[v][2],0x50);break
    case 'ascii':{
     const access=Symbol(),end=Symbol()
     b.push(0x58,0x3d,...word(v.length))
     ref(access,0x0f,0x82)
     b.push(0x31,0xc0);ref(end,0xe9)
     const addr=base+entry+b.length
     b.push(...Buffer.from(v))
     offsets.set(access,b.length)
     if(long)b.push(0x89,0xc0)
     b.push(0x0f,0xb6,0x80,...word(addr))
     offsets.set(end,b.length)
     b.push(0x50);break
    }
    case 'read':
    case 'write':{
     // 0x1e4000 is the only accessible scratch page. Check before scaling.
     const access=Symbol(),end=Symbol()
     if(k==='write')b.push(0x59)
     b.push(0x58,0x3d,...word(1024))
     ref(access,0x0f,0x82)
     b.push(0x31,0xc0);ref(end,0xe9)
     offsets.set(access,b.length)
     if(long)b.push(0x89,0xc0)
     if(k==='write')b.push(0x89,0x0c,0x85,...word(0x1e4000),0x89,0xc8)
     else b.push(0x8b,0x04,0x85,...word(0x1e4000))
     offsets.set(end,b.length)
     b.push(0x50);break
    }
    case 'call':
     ref(v,0xe8)
     if(long)b.push(0x48)
     b.push(0x83,0xc4,names.get(v)*stride,0x50);break
    case 'if':b.push(0x58,0x85,0xc0);ref(label(v,'alt'),0x0f,0x84);break
    case 'else':ref(label(v,'end'),0xe9);offsets.set(label(v,'alt'),b.length);break
    case 'fi':offsets.set(label(v,'end'),b.length);break
    case 'loop':
     offsets.set(label(v),b.length)
     b.push(0x83,0xbd,...word(pos(a)),0);ref(label(v,'end'),0x0f,0x8e);break
    case 'again':
     b.push(0xff,0x8d,...word(pos(a)));ref(label(v),0xe9)
     offsets.set(label(v,'end'),b.length);break
    case 'ret':b.push(0x58,0xc9,0xc3);break
    default:throw Error('Unknown kernel instruction')
   }
   if(entry+b.length>0x80000)throw Error('Kernel exceeds 512 KiB')
  }
 }
 const buf=Buffer.alloc(entry+b.length);Buffer.from(b).copy(buf,entry)
 for(const [offset,id] of patches){
  if(!offsets.has(id))throw Error('Missing symbol '+id)
  buf.writeInt32LE(offsets.get(id)-offset-4,entry+offset)
 }
 buf.set([127,69,76,70,1,1,1]);buf.set([2,0,3,0],16)
 const u=(i,v)=>buf.writeUInt32LE(v>>>0,i)
 u(20,1);u(24,base+entry);u(28,52);buf.set([52,0,32,0,2,0],40)
 const reserved=131072
 ;[1,0,base,base,buf.length,buf.length,5,4096,1,0,stack-reserved,stack-reserved,0,reserved,6,4096].forEach((v,i)=>u(52+4*i,v))
 u(128,0x1badb002);u(132,0);u(136,-0x1badb002)
 return buf
}
