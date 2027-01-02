function leb(n,signed=false){
 const out=[]
 for(;;){
  const b=n&127;n>>=7
  if(n===0&&(!signed||!(b&64))||signed&&n===-1&&(b&64))return [...out,b]
  out.push(b|128)
 }
}
module.exports=function wasm(funcs,names,ops){
 const data=[],offsets=new Map()
 for(const f of funcs)for(const [k,v] of f.out)if(k==='ascii'&&!offsets.has(v)){
  offsets.set(v,4096+data.length)
  data.push(...Buffer.from(v))
 }
 if(data.length>61440)throw Error('WASM string storage exceeds 60 KiB')
 const memory=data.length>0||funcs.some(f=>f.out.some(([k])=>k==='read'||k==='write'))
 const ids=[...names.keys()]
 const vec=a=>[...leb(a.length),...a]
 const sec=(n,a)=>[n,...vec([...leb(funcs.length),...funcs.flatMap(a)])]
 function body(f){
  const locals=f.slots-f.params.length+(memory?2:0)
  const bytes=locals?[1,...leb(locals),127]:[0]
  for(const [k,v,a] of f.out){
   switch(k){
    case 'get':bytes.push(32,...leb(v));break
    case 'set':bytes.push(33,...leb(v));break
    case 'const':bytes.push(65,...leb(v,true));break
    case 'op':bytes.push(ops[v][1]);break
    case 'ascii':
     bytes.push(34,f.slots,65,...leb(v.length,true),73,4,127,32,f.slots,45,0,...leb(offsets.get(v)),5,65,0,11)
     break
    case 'read':
    case 'write':{
     const i=f.slots,value=i+1
     if(k==='write')bytes.push(33,value)
     // Use an unsigned comparison for both negative and oversized indices.
     bytes.push(34,i,65,...leb(1024,true),73,4,127,32,i,65,2,116)
     if(k==='write')bytes.push(32,value,54,2,0,32,value)
     else bytes.push(40,2,0)
     bytes.push(5,65,0,11)
     break
    }
    case 'call':bytes.push(16,...leb(ids.indexOf(v)));break
    case 'if':bytes.push(4,a?127:64);break
    case 'else':bytes.push(5);break
    case 'fi':bytes.push(11);break
    case 'ret':bytes.push(15);break
    case 'loop':bytes.push(2,64,3,64,32,a,65,0,76,13,1);break
    case 'again':bytes.push(32,a,65,1,107,33,a,12,0,11,11);break
    default:throw Error('Unknown WASM instruction')
   }
  }
  // Exhaustive branches return directly. No implicit default return value.
  bytes.push(0,11)
  return vec(bytes)
 }
 const result=Buffer.from([0,97,115,109,1,0,0,0,
  ...sec(1,f=>[96,...vec(f.params.map(()=>127)),1,127]),...sec(3,(_,i)=>leb(i)),
  ...(memory?[5,4,1,1,1,1]:[]), // One private, non-growable 64 KiB page.
  ...sec(7,(f,i)=>[...vec(Buffer.from(f.name)),0,...leb(i)]),...sec(10,body),
  ...(data.length?[11,...vec([1,0,65,...leb(4096,true),11,...vec(data)])]:[])])
 if(!WebAssembly.validate(result))throw Error('Invalid WASM output')
 return result
}
