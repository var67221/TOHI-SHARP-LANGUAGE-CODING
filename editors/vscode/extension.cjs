const vscode = require('vscode')
const {LanguageClient,TransportKind} = require('vscode-languageclient/node')
const {execFile}=require('node:child_process')
const {join}=require('node:path')
let client
async function activate(context){
 const root=context.asAbsolutePath('out/tools')
 const env={...process.env,ELECTRON_RUN_AS_NODE:'1'}
 const output=vscode.window.createOutputChannel('TOHI#')
 context.subscriptions.push(output)
 client=new LanguageClient('tohi','TOHI# Language Server',{
   command:process.execPath,args:[join(root,'language-server','server.cjs')],
   options:{env},transport:TransportKind.stdio
 },{documentSelector:[{language:'tohi',scheme:'file'},{language:'tohi',scheme:'untitled'}]})
 for(const action of ['run','build','check','asm','web']){
   context.subscriptions.push(vscode.commands.registerCommand('tohi.'+action,async()=>{
     const doc=vscode.window.activeTextEditor?.document
     if(doc?.languageId!=='tohi'||doc.uri.scheme!=='file')
       return vscode.window.showWarningMessage('Save a .tohi file before using this command.')
     if(doc.isDirty&&!await doc.save())return
     const args=[join(root,'cli','tohi.cjs'),action,doc.fileName]
     if(action==='build'||action==='web'){
       const dest=await vscode.window.showSaveDialog({defaultUri:vscode.Uri.file(doc.fileName.replace(/\.tohi$/i,action==='web'?'.html':'.run')),saveLabel:'Create new output'})
       if(!dest)return
       args.push('-o',dest.fsPath)
     }
     output.clear()
     output.show(true)
     return new Promise(resolve=>{
       const child=execFile(process.execPath,args,{env,timeout:30000,maxBuffer:8*1024*1024},(err,stdout,stderr)=>{
         output.append(stdout+stderr)
         if(err)output.appendLine(err.killed?'Stopped after 30 seconds.':'Exit '+err.code)
         resolve({ok:!err,stdout,stderr})
       })
       child.stdin.end()
     })
   }))
 }
 await client.start()
}
function deactivate(){return client?.stop()}
module.exports={activate,deactivate}
