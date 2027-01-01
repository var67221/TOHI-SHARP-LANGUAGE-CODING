const fs=require('node:fs'),path=require('node:path')
async function explorer(action,args,main){
 if(process.platform!=='win32'||args.length!==1)throw Error('Windows: tohi folder <directory> or tohi inspect <file>')
 try{
  if(action==='inspect')return await main(['check',args[0]])
  const dir=fs.realpathSync(args[0]),icon=path.join(path.dirname(process.execPath),'tohi.ico')
  const ini=path.join(dir,'desktop.ini')
  if(!fs.existsSync(icon))throw Error('Install TOHI# Windows tools first')
  const attrib=(...a)=>require('node:child_process').execFileSync(path.join(process.env.SystemRoot,'System32','attrib.exe'),a)
  const data='\uFEFF[.ShellClassInfo]\r\nIconResource='+icon+',0\r\n'
  fs.writeFileSync(ini,data,{encoding:'utf16le',flag:'wx'})
  attrib('+s','+h',ini)
  attrib('+r',dir)
  console.log('TOHI# icon applied. Refresh Explorer.')
 }catch(e){console.error(e.message);process.exitCode=1}
 finally{
  if(process.stdin.isTTY){
   const r=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout})
   try{await r.question('Enter to close')}finally{r.close()}
  }
 }
}
module.exports=explorer
