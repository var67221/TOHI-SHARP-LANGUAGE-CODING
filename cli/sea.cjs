// Node SEA launcher. The compiler, TOHI libraries and tools live on the read-only VFS.
const fs=require('node:fs')
const cli=require('./cli/tohi.cjs')
async function start(){
 const fd=fs.openSync(process.execPath,'r')
 let data
 try{
  const size=fs.fstatSync(fd).size,end=Buffer.alloc(16)
  fs.readSync(fd,end,0,16,size-16)
  if(end.toString('ascii',4)==='TOHI-VM-APP!'){
   const n=end.readUInt32LE()
   if(n>33554432||n>size-16)throw Error('Invalid program size')
   data=Buffer.alloc(n)
   if(fs.readSync(fd,data,0,n,size-16-n)!==n)throw Error('Truncated program')
  }
 }finally{fs.closeSync(fd)}
 if(data)return cli.run(require('node:v8').deserialize(data))
 return cli.main(process.argv.slice(2))
}
start().catch(e=>{console.error((e.file||'tohi')+':'+(e.line||1)+': '+e.message);process.exitCode=1})
