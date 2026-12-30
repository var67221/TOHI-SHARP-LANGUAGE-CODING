const {randomBytes}=require('node:crypto')
const {execFile}=require('node:child_process')
const {join,basename}=require('node:path')
function escape(text){
  return String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function render(page,title,problem=''){
  const nonce=randomBytes(18).toString('hex')
  const csp="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; frame-src 'self' data: blob:; img-src data: blob:; form-action 'none'; base-uri 'none'; connect-src 'none'"
  const source=escape(page.replace('<script>','<script nonce="'+nonce+'">'))
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<style>
body{background:var(--vscode-editor-background,#0e1118);color:var(--vscode-foreground,#fff);display:grid;grid-template-rows:auto 1fr;margin:0;height:100vh}
header{padding:10px 14px;display:flex;align-items:center;gap:10px;font-size:13px}
strong{color:var(--vscode-textLink-foreground,#98eeca)}small{margin-left:auto}iframe{width:100%;height:100%;border:none}
pre{white-space:pre-wrap;padding:16px;color:var(--vscode-errorForeground,#ffb4ab)}
</style></head><body>
<header><strong>TOHI#</strong> ${escape(title)}<small id="stats">${problem?'Compiler diagnostic':'Web VM'}</small></header>
${problem?'<pre>'+escape(problem)+'</pre>':'<iframe title="TOHI# output" sandbox="allow-scripts" srcdoc="'+source+'"></iframe>'}
<script nonce="${nonce}">
const view=document.querySelector('iframe'), stats=document.getElementById('stats')
addEventListener('message',event=>{
 if(!view||event.source!==view.contentWindow)return
 const data=event.data
 if(Number.isSafeInteger(data?.stats?.ops))stats.textContent=data.stats.ops+' VM ops'
 if(data?.c==='e'&&typeof data.tohi==='string'){
  const p=document.createElement('pre');p.textContent=data.tohi.slice(0,2000);view.replaceWith(p)
 }
})
</script></body></html>`
}
function addPreview(vscode,context,root,env){
  const {window,workspace,commands,ViewColumn}=vscode
  let panel,doc,timer,child,sequence=0
  const dispose=()=>{
    sequence++
    clearTimeout(timer)
    child?.kill()
    panel=doc=child=undefined
  }
  function refresh(){
    if(!panel||!doc||!workspace.isTrusted)return
    clearTimeout(timer)
    child?.kill()
    const number=++sequence
    const request={file:doc.uri.scheme==='file'?doc.fileName:null,text:doc.getText(),
      buffers:workspace.textDocuments.filter(d=>d.languageId==='tohi'&&d.uri.scheme==='file'&&d!==doc&&d.isDirty)
        .map(d=>[d.fileName,d.getText()])}
    const title=basename(doc.fileName)
    panel.title='TOHI# · '+title
    return new Promise(resolve=>{
      child=execFile(process.execPath,[join(root,'cli','preview.cjs')],{env,timeout:10000,maxBuffer:8*1024*1024},(err,stdout,stderr)=>{
        if(number!==sequence||!panel)return resolve({stale:true})
        child=undefined
        panel.webview.html=render(stdout,title,err?stderr||err.message:'')
        resolve({ok:!err,bytes:stdout.length})
      })
      child.stdin.on('error',()=>{})
      child.stdin.end(JSON.stringify(request))
    })
  }
  const command=(name,fn)=>commands.registerCommand('tohi.'+name,fn)
  context.subscriptions.push(
    command('preview',()=>{
      const active=window.activeTextEditor?.document
      if(!workspace.isTrusted||active?.languageId!=='tohi')return
      doc=active
      if(!panel){
        panel=window.createWebviewPanel('tohi.preview','TOHI#',{viewColumn:ViewColumn.Beside,preserveFocus:true},
          {enableScripts:true,localResourceRoots:[],retainContextWhenHidden:false})
        panel.onDidDispose(dispose)
      }else panel.reveal(ViewColumn.Beside,true)
      return refresh()
    }),
    command('stopPreview',()=>panel?.dispose()),
    workspace.onDidChangeTextDocument(e=>{
      if(!doc||e.document.languageId!=='tohi'||!workspace.getConfiguration('tohi',doc.uri).get('preview.autoRefresh',false))return
      clearTimeout(timer)
      timer=setTimeout(refresh,450)
    }),
    workspace.onDidCloseTextDocument(closed=>{if(closed===doc)panel?.dispose()}),
    {dispose(){panel?.dispose();dispose()}}
  )
}
module.exports={render,addPreview}
