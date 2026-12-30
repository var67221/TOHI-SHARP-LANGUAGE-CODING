// Compilation stays in the editor. The downloaded executable contains no editor code.
const nativeBox=document.createElement('dialog')
nativeBox.id='nativeBox'
nativeBox.setAttribute('aria-labelledby','nativeTitle')
nativeBox.innerHTML=`<form method="dialog">
 <small dir="ltr" style="color:var(--p)">TOHI Native · Linux x86-64</small>
 <h2 id="nativeTitle" style="margin:8px 0">تصدير تنفيذي</h2>
 <p id="nativeStatus" role="status"></p>
 <div id="nativeReady">
 <p>شغّل الملف في مجلد التنزيلات على لينكس باستخدام الأمرين التاليين.</p>
 <pre id="nativeCmd" dir="ltr" style="padding:16px;border-radius:18px;background:var(--bg);overflow:auto"></pre>
 <p>الملف يعمل مباشرة بصلاحياتك خارج المتصفح. راجع الكود قبل تشغيله. زر «نفّذ» في الاستوديو يظل للمعاينة بمحرك الويب.</p>
 <button id="nativeSave" type="button" style="border-radius:28px;padding:13px">تنزيل tohi.run</button>
 </div>
 <button type="button" id="nativeHelp" style="background:var(--s2);color:var(--p);border-radius:28px;margin-top:8px">دليل التنفيذ المستقل</button>
 <button style="background:none;color:var(--dim);margin-top:6px">إغلاق</button>
</form>`
nativeBox.style.borderRadius='28px'
document.body.append(nativeBox)
$('nativeHelp').onclick=()=>{nativeBox.close();tab('guide');$('q').value=EN?'Native export':'التنفيذ المستقل';guide($('q').value)}
$('exportNative').onclick=()=>{
 $('menu').open=false
 $('nativeReady').hidden=true
 $('nativeSave').onclick=null
 try{
   const start=performance.now()
   const {out,svg}=nativeELF(TOHI.optimizeAST(TOHI.parseProgram(workspace.source(),workspace.options())).ast)
   const elapsed=performance.now()-start
   $('nativeStatus').textContent=EN?('Ready · '+(svg?'SVG drawing':'Text output')+' · '+out.length+' bytes · built in '+elapsed.toFixed(1)+' ms'):'جاهز • '+(svg?'رسم SVG':'إخراج نصّي')+' • '+out.length.toLocaleString()+' بايت • زمن البناء '+elapsed.toFixed(1)+' ms'
   $('nativeCmd').textContent='chmod +x tohi.run\n./tohi.run'+(svg?' > art.svg':'')
   $('nativeSave').onclick=()=>{saveFile(new Blob([out],{type:'application/octet-stream'}),'tohi.run');nativeBox.close()}
   $('nativeReady').hidden=false
 }catch(e){
   $('nativeStatus').textContent=EN?'Export failed. '+diagnostic(e.message):'تعذّر التصدير. '+e.message
   say($('nativeStatus').textContent,'e')
 }
 nativeBox.showModal()
}
