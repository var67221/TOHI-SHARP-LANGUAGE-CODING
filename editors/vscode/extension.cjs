const vscode = require('vscode')
const {LanguageClient,TransportKind} = require('vscode-languageclient/node')
const {execFile}=require('node:child_process')
const {join,dirname}=require('node:path')
const {addPreview}=require('./preview.cjs')
const localize=(en,ar)=>/^ar(?:-|$)/i.test(vscode.env.language)?ar:en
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
 addPreview(vscode,context,root,env)
 // 1.100 exposes this member, but calling it requires the proposed API.
 const [major,minor]=vscode.version.split('.').map(Number)
 if((major>1||major===1&&minor>=101)&&vscode.lm?.registerMcpServerDefinitionProvider && vscode.McpStdioServerDefinition){
   const changed=new vscode.EventEmitter()
   context.subscriptions.push(changed,vscode.lm.registerMcpServerDefinitionProvider('tohi.compiler',{
     onDidChangeMcpServerDefinitions:changed.event,
     provideMcpServerDefinitions(){
       if(!vscode.workspace.isTrusted||!vscode.workspace.getConfiguration('tohi').get('mcp.enabled',false))return []
       return [new vscode.McpStdioServerDefinition('TOHI# compiler',process.execPath,
         [join(root,'ai','server.cjs')],{ELECTRON_RUN_AS_NODE:'1'},context.extension.packageJSON.version)]
     }
   }),vscode.workspace.onDidChangeConfiguration(e=>{if(e.affectsConfiguration('tohi.mcp.enabled'))changed.fire()}))
 }
 context.subscriptions.push(vscode.commands.registerCommand('tohi.skills',async()=>{
   const uri=vscode.window.activeTextEditor?.document.uri
   const dir=uri&&vscode.workspace.getWorkspaceFolder(uri)?.uri
   if(!vscode.workspace.isTrusted||!dir||dir.scheme!=='file')return vscode.window.showWarningMessage(localize('Open a trusted project folder first.','افتح مجلد مشروع موثوقًا أولًا.'))
   const target=await vscode.window.showQuickPick(['codex','claude','copilot','cursor','gemini','opencode'],
     {title:localize('Install TOHI# skills in ','تثبيت مهارات TOHI# في ')+dir.fsPath,placeHolder:localize('Choose a client. Existing files are kept.','اختر المساعد. ستُحفظ الملفات الموجودة.')})
   if(!target)return
   execFile(process.execPath,[join(root,'cli','tohi.cjs'),'skills','install',target],{env,cwd:dir.fsPath},(err,stdout,stderr)=>{
     output.append(stdout+stderr)
     if(err)vscode.window.showErrorMessage(stderr.trim())
     else vscode.window.showInformationMessage('TOHI# · '+stdout.trim().split('\n').pop())
   })
 }))
 for(const action of ['run','build','check','checkNative','asm','web','bundle','test']){
   context.subscriptions.push(vscode.commands.registerCommand('tohi.'+action,async()=>{
     const doc=vscode.window.activeTextEditor?.document
     if(!vscode.workspace.isTrusted)return
     if(doc?.languageId!=='tohi'||doc.uri.scheme!=='file')
       return vscode.window.showWarningMessage(localize('Save a .tohi file before using this command.','احفظ الملف بامتداد .tohi قبل استخدام الأمر.'))
     if(doc.isDirty&&!await doc.save())return
     const args=[join(root,'cli','tohi.cjs'),action==='checkNative'?'check':action,action==='test'?dirname(doc.fileName):doc.fileName]
     if(action==='checkNative')args.push('--native')
     if(['build','web','bundle'].includes(action)){
       const dest=await vscode.window.showSaveDialog({defaultUri:vscode.Uri.file(doc.fileName.replace(/\.tohi$/i,action==='web'?'.html':action==='bundle'?'.bundle.tohi':'.run')),saveLabel:localize('Create new output','إنشاء ملف جديد')})
       if(!dest)return
       args.push('-o',dest.fsPath)
     }
     output.clear()
     output.show(true)
     return new Promise(resolve=>{
       const child=execFile(process.execPath,args,{env,timeout:30000,maxBuffer:8*1024*1024},(err,stdout,stderr)=>{
         output.append(stdout+stderr)
         if(err)output.appendLine(err.killed?localize('Stopped after 30 seconds.','توقّف التنفيذ بعد ٣٠ ثانية.'):'Exit '+err.code)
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
