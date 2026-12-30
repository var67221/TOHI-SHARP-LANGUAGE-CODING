import models from '../cli/models.json'
import {basicSetup} from 'codemirror'
import {EditorState} from '@codemirror/state'
import {EditorView,keymap,hoverTooltip} from '@codemirror/view'
import {indentWithTab} from '@codemirror/commands'
import {autocompletion} from '@codemirror/autocomplete'
import {openSearchPanel} from '@codemirror/search'
import {StreamLanguage,syntaxHighlighting,HighlightStyle} from '@codemirror/language'
import {tags} from '@lezer/highlight'
import {setDiagnostics} from '@codemirror/lint'
const $=id=>document.getElementById(id), call=window.xs.call
let ar=localStorage.xsLang==='ar',active,view,folder,docs,serial=0,busy=false
const tabs=[],t=(a,b)=>ar?b:a
const icon=id=>'<svg class="mi" viewBox="0 0 960 960" aria-hidden="true"><use href="#i-'+id+'"></use></svg>'
const put=(id,text)=>$(id).textContent=text
const status=text=>put('status',text)
function show(text,phase='TOHI#'){
 put('phase',phase);put('output',text)
}
function fail(e){const s=e.message||String(e);show(s,'Error');status(s)}
window.addEventListener('unhandledrejection',ev=>fail(ev.reason))
function button(parent,label,cb,i){
 const node=document.createElement('button')
 if(i)node.innerHTML=icon(i)
 const span=document.createElement('span');span.textContent=label;node.append(span)
 node.onclick=cb;parent.append(node);return node
}
function locale(){
 document.documentElement.lang=ar?'ar':'en'
 document.documentElement.dir=ar?'rtl':'ltr'
 document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=el.dataset.t.split('|')[+ar]})
 document.querySelectorAll('[data-i]').forEach(el=>{
  if(!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin',icon(el.dataset.i))
 })
 put('lang',ar?'EN':'عربي')
 $('prompt').placeholder=t('Ask TOHI Intelligence…','اسأل TOHI Intelligence…')
 $('query').placeholder=t('Find a command…','ابحث عن أمر…')
 $('samples').replaceChildren()
 for(const [key,en,arabic,i] of [
  ['budget','Budget','الميزانية','terminal'],['library','Libraries','المكتبات','library_books'],['functions','Functions','الدوال','functions'],
  ['core','Kernel','النواة','memory'],['art','Tigris','دجلة','imagesmode'],['orbit','Orbit','المدار','motion_photos_on']])
  button($('samples'),t(en,arabic),async()=>add(await call('example',key)),i==='motion_photos_on'?'adjust':i)
 notice();if(active)paint()
}
function notice(){put('notice',($('model').value==='custom'?t('Custom provider','مزود مخصص'):'Cloudflare Workers AI')+' · '+t('Only attached code is sent','يُرسل الكود المرفق فقط'))}
function setup(){
 const tokens=new Map(docs.map(x=>[x.label,x]))
 const language=StreamLanguage.define({token(s){
  if(s.eatSpace())return null
  if(s.match(/^(?:#|\/\/|NOTE\b).*/))return 'comment'
  if(s.match(/^"(?:[^"\\]|\\.)*"?/)||s.match(/^'[^']*'?/))return 'string'
  if(s.match(/^(?:[0٠۰][xX][a-fA-F\p{N}_]+|[0٠۰][bB][01٠١۰۱_]+|\p{N}[\p{N}_٬]*(?:[.٫][\p{N}_]+)?(?:[eE][+-]?[\p{N}_]+)?)/u))return 'number'
  const w=s.match(/^[\p{L}_][\p{L}\p{N}_]*/u)
  if(w)return tokens.has(w[0])||/^[A-Z]+$/.test(w[0])?'keyword':'variableName'
  s.next();return null
 }})
 const extensions=[basicSetup,language,keymap.of([indentWithTab]),EditorView.lineWrapping,
  syntaxHighlighting(HighlightStyle.define([{tag:tags.keyword,color:'var(--p)',fontWeight:700},{tag:tags.string,color:'var(--md-secondary)'},{tag:tags.number,color:'var(--md-tertiary)'},{tag:tags.comment,color:'var(--sub)',fontStyle:'italic'}])),
  hoverTooltip((v,pos)=>{
   const range=v.state.wordAt(pos);if(!range)return null
   const item=tokens.get(v.state.sliceDoc(range.from,range.to));if(!item)return null
   return {pos:range.from,end:range.to,create(){const dom=document.createElement('div');dom.style.padding='8px';dom.textContent=item.detail;return {dom}}}
  }),
  autocompletion({override:[ctx=>{const m=ctx.matchBefore(/[\p{L}\p{N}_]*/u);if(!m||(!m.text&&!ctx.explicit))return null
   return {from:m.from,options:docs.map(x=>({label:x.label,type:'keyword',info:x.detail+'\n'+x.example}))}}]}),
  EditorView.updateListener.of(update=>{
   if(!active)return
   if(update.docChanged){
    active.src=update.state.doc.toString()
    paint();status(t('Edited','تم التعديل'))
   }
   const pos=update.state.selection.main.head,line=update.state.doc.lineAt(pos)
   put('loc','Ln '+line.number+'   Col '+(pos-line.from+1))
  })]
 return src=>EditorState.create({doc:src,extensions})
}
let state
function add(data){
 if(!data)return
 if(data.id&&tabs.some(x=>x.id===data.id))return focus(tabs.find(x=>x.id===data.id))
 const tab={...data,saved:data.src,state:state(data.src)};tabs.push(tab);focus(tab)
}
function focus(tab){
 if(active)active.state=view.state
 active=tab
 if(!view)view=new EditorView({state:tab.state,parent:$('editor')})
 else view.setState(tab.state)
 paint();view.focus();status(t('Ready','جاهز'));put('loc','Ln '+view.state.doc.lineAt(view.state.selection.main.head).number)
}
function close(tab){
 if(tab.src!==tab.saved&&!confirm(t('Discard changes?','تجاهل التعديلات؟')))return
 tabs.splice(tabs.indexOf(tab),1)
 if(active===tab){active=null;if(tabs.length)focus(tabs.at(-1));else newTab()}
 else paint()
}
const newTab=()=>add({src:'',name:'main'+(serial++||'')+'.tohi'})
function paint(){
 call('dirty',tabs.some(x=>x.src!==x.saved))
 $('tabs').replaceChildren();$('tree').replaceChildren()
 if(folder){
  const head=document.createElement('b');head.textContent=folder.name;$('tree').append(head)
  for(const x of folder.files){
   const b=button($('tree'),x.name,async()=>{
    const existing=tabs.find(a=>a.id===x.id)
    if(existing)focus(existing);else add(await call('read',x.id))
    $('files').classList.remove('reveal')
   },'description')
   b.title=x.name
   if(x.id===active.id)b.classList.add('active')
  }
 }
 for(const tab of tabs){
  const div=document.createElement('div'),name=(tab.src!==tab.saved?'● ':'')+tab.name
  if(tab===active)div.className='active'
  button(div,name,()=>focus(tab),'code');button(div,'×',()=>close(tab))
  $('tabs').append(div)
  if(!folder?.files.some(x=>x.id===tab.id)){
   const b=button($('tree'),name,()=>focus(tab),'description')
   if(tab===active)b.classList.add('active')
  }
 }
}
function data(tab=active){return {id:tab.id,name:tab.name,src:tab.src,buffers:tabs.filter(x=>x.id&&x!==tab&&x.src!==x.saved).map(x=>[x.id,x.src])}}
async function save(op='save'){
 const tab=active,info=await call(op,data(tab))
 if(info){tab.id=info.id;tab.name=info.name;tab.saved=info.src;paint();status(t('Saved','انحفظ')+' · '+info.name)}
}
function replace(src){view.dispatch({changes:{from:0,to:view.state.doc.length,insert:src}})}
function panel(ai){
 $('chat').hidden=!ai;$('preview').hidden=ai
 $('ai').classList.toggle('active',ai);$('view').classList.toggle('active',!ai)
}
const frame=document.querySelector('iframe')
function stop(){frame.removeAttribute('srcdoc');status(t('Stopped','توقف'))}
window.addEventListener('message',e=>{
 if(e.source!==frame.contentWindow)return
 if(typeof e.data?.tohi==='string'&&$('output').textContent.length<40000)$('output').append(e.data.tohi.slice(0,5000)+'\n')
 if(Number.isSafeInteger(e.data?.stats?.ops))put('phase','Web VM · '+e.data.stats.ops+' ops')
})
async function task(op,target){
 if(busy)return
 const tab=active,d=data(tab)
 busy=true;status(t('Working…','جاري العمل…'))
 try{
  const release=target==='apkRelease'||target==='aab'
  if(target==='apkRelease')target='apk'
  const android=release?{release,id:$('appId').value.trim()||undefined,versionCode:$('versionCode').value,versionName:$('versionName').value}:{}
  const r=await call(op,{...d,target,...android})
  if(!r)return status(t('Cancelled','أُلغي'))
  if(op==='build'){
   $('buildDialog').close()
   if(!r.ok)throw Error(r.error)
   show(r.value.output+'\n'+(r.value.signing||''),'TOHI Build · '+r.value.ms+' ms')
   return status(t('Exported','تم التصدير'))
  }
  if(active!==tab||tab.src!==d.src)return status(t('Changed · retry','تغيّر الملف، أعد المحاولة'))
  const line=view.state.doc.line(Math.min(view.state.doc.lines,Math.max(1,r.line||1)))
  view.dispatch(setDiagnostics(view.state,r.ok?[]:[{from:line.from,to:line.to,severity:'error',message:r.error}]))
  if(!r.ok)throw Error('L'+line.number+' · '+r.error)
  if(op==='check')show('✓ '+tab.name+'  ·  '+(target||'vm')+'  ·  '+(r.value.instructions?r.value.instructions+' instructions':r.value.bytes+' bytes'),'Compile only')
  if(op==='asm')show(r.value,'VM bytecode')
  if(op==='format')replace(r.value)
  if(op==='run'){show('','Web VM');panel(false);frame.srcdoc=r.value.replace('<script>','<script nonce="tohiWebRuntime">')}
  status(t('Done','تم'))
 }catch(e){$('buildDialog').close();fail(e)}
 finally{busy=false}
}
const descriptions={
 exe:['Windows EXE','Standalone x64 console program with TOHI VM. No browser graphics.','ملف كونسول مستقل مع آلة اللغة. بدون رسوم المتصفح.'],
 html:['HTML','Standalone Web VM page.','صفحة ويب مستقلة.'],linux:['Linux ELF','Native x86-64 subset.','ملف مستقل لينكس للجزء المدعوم.'],
 apkRelease:['Android APK · Release','Use your upload key. Set up signing in TOHI CMD before export.','يستخدم مفتاح الرفع. جهّز التوقيع أولًا من TOHI CMD.'],
 aab:['Android App Bundle · Release','Requires your upload key, Android SDK 35 and bundletool.','يحتاج مفتاح الرفع وحزمة Android SDK 35 وأداة bundletool.'],
 apk:['Android APK · Debug','Local debug signature. Requires ANDROID_HOME, SDK 35, Build Tools 35.0.0 and JDK 17+.','توقيع تجريبي محلي. يحتاج ANDROID_HOME وأدوات 35.0.0 وJDK 17+.'],
 android:['Android Studio','Gradle project folder.','مجلد مشروع Gradle.'],ios:['iOS · XcodeGen','Swift project. Generate and sign in Xcode on macOS.','مشروع Swift. البناء والتوقيع في Xcode على ماك.'],
 wasm:['WebAssembly','Pure i32 functions.','دوال صحيحة ٣٢ بت.'],s:['x86-64 Assembly','GNU assembly, System V ABI.','أسمبلي GNU بواجهة System V.'],kernel:['Kernel · Multiboot','Experimental 32-bit ELF. Use QEMU only.','نواة تجريبية ٣٢ بت للمحاكي QEMU.'],
 source:['TOHI# bundle','Single source with imports.','ملف واحد مع المكتبات.'],asm:['VM disassembly','Text listing of VM instructions.','قائمة تعليمات الآلة.'],pwa:['Web app','Folder with offline cache for HTTPS.','مجلد تطبيق ويب مع تخزين محلي عبر HTTPS.'],vm:['Bytecode JSON','Inspect the compiled VM data.','بيانات الآلة الافتراضية للفحص.']
}
function hint(){$('androidOptions').hidden=!['apkRelease','aab'].includes($('target').value);put('hint',descriptions[$('target').value][ar?2:1]+' '+t('Fast check tests compilation only.','الفحص السريع يختبر الترجمة فقط.'))}
function chat(msg,cls=''){
 const n=document.createElement('pre');n.dir='auto';n.textContent=msg;n.className=cls;$('history').append(n);n.scrollIntoView({block:'nearest'})
}
async function send(){
 if($('send').disabled)return
 const prompt=$('prompt').value.trim()
 if(!prompt)return $('prompt').focus()
 const tab=active,before=tab.src,range=view.state.selection.main
 const custom=$('model').value==='custom',edit=$('agent').checked,share=$('share').checked
 if(custom&&(!$('endpoint').value||!$('customModel').value))return $('provider').showModal()
 const source=share?(range.empty?before:before.slice(range.from,range.to)):''
 $('send').disabled=true;put('notice',t('Thinking…','جاري التفكير…'));chat(prompt,'mine')
 try{
  const answer=await call('assist',{prompt,source,edit,model:custom?$('customModel').value:$('model').value,endpoint:custom?$('endpoint').value:'',key:custom?$('key').value:''})
  $('prompt').value='';chat(answer)
  if(edit){
   const match=answer.match(/```(?:tohi#?)?\s*\n([\s\S]*?)```/i)
   const next=(match?match[1]:answer).trim()
   if(!next)return chat(t('No code returned','ما وصل كود'))
   const r=await call('check',{...data(tab),src:next})
   if(!r.ok)return chat('✕ '+r.error)
   const b=button($('history'),t('Replace entire file · checked','استبدال الملف كاملًا · مفحوص'),()=>{
    if(active!==tab||active.src!==before)return chat(t('Source changed. Ask again.','تغيّر المصدر، أعد الطلب.'))
    if(confirm(t('Replace the whole editor? Review the suggestion first.','استبدال الملف كاملًا؟ راجع الاقتراح أولًا.'))){replace(next);b.remove()}
   },'check')
   b.className='accent';b.scrollIntoView({block:'nearest'})
  }
 }catch(e){chat(e.message)}
 finally{$('send').disabled=false;notice()}
}
function commands(){
 const list=[['Open file','فتح ملف','open'],['Open folder','فتح مجلد','folder'],['New file','ملف جديد','new'],['Save','حفظ','save'],['Save as','حفظ باسم','saveAs'],['Format','تنسيق','format'],['Run','نفذ','run'],['Check','فحص','check'],['TOHI Build','تصدير','build'],['TOHI Intelligence','المساعد','ai'],['Bytecode','تعليمات','asm'],['Preferences','إعدادات','prefs']]
 $('actions').replaceChildren()
 for(const [en,ara,id] of list)if((en+' '+ara).toLowerCase().includes($('query').value.toLowerCase()))
  button($('actions'),t(en,ara),()=>{$('commands').close();if(id==='saveAs')save(id);else $(id).click()})
}
async function init(){
 const selector=$('model')
 const group=document.createElement('optgroup')
 group.label='Cloudflare Workers AI'
 for(const [id,name] of Object.entries(models))group.append(new Option(name,id))
 selector.prepend(group)
 selector.value=Object.hasOwn(models,localStorage.xsModel)?localStorage.xsModel:'oss'
 const cfg=await call('init');docs=cfg.docs;locale();state=setup();add(cfg.starter);panel(true)
 const size=$('size');size.oninput=()=>{
  put('pixels',size.value+' px')
  size.style.setProperty('--fill',(size.value-size.min)/(size.max-size.min)*100+'%')
  localStorage.xsSize=size.value;document.body.style.setProperty('--code',size.value+'px');view.requestMeasure()}
 size.value=localStorage.xsSize||16;size.oninput()
 put('output',t('Ready. Press F5 to run the active file.','جاهز. اضغط F5 لتشغيل الملف الحالي.'))
 for(const [id,s] of Object.entries(descriptions))$('target').add(new Option(s[0],id))
 const handlers={save:()=>save(),new:newTab,open:async()=>add(await call('open')),folder:async()=>{const d=await call('folder');if(d){folder=d;$('files').classList.add('reveal');paint()}},
  find:()=>openSearchPanel(view),ai:()=>panel(true),view:()=>panel(false),stop,clear:()=>show(''),lang:()=>{ar=!ar;localStorage.xsLang=ar?'ar':'en';locale()},
  build:()=>{hint();$('buildDialog').showModal()},fast:()=>{$('buildDialog').close();task('check',$('target').value)},export:()=>task('build',$('target').value),
  prefs:()=>$('provider').showModal(),settings:()=>$('provider').showModal(),send,
  palette:()=>{$('query').value='';commands();$('commands').showModal();$('query').focus()}}
 for(const [id,fn] of Object.entries(handlers))$(id).onclick=fn
 for(const id of ['run','format','asm','check'])$(id).onclick=()=>task(id)
 $('target').onchange=hint;$('query').oninput=commands
 $('query').onkeydown=e=>{if(e.key==='Enter')$('actions').firstChild?.click()}
 $('model').onchange=()=>{if($('model').value!=='custom')localStorage.xsModel=$('model').value;notice();if($('model').value==='custom')$('provider').showModal()}
 $('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}
 document.querySelectorAll('.suggest').forEach((b,i)=>b.onclick=()=>{
  if(i===2)return task('check','linux')
  $('prompt').value=b.textContent;$('agent').checked=i===1;$('prompt').focus();notice();if(!$('share').checked)put('notice',t('Select Attach code to include this file','فعّل «أرفق الكود» لإرسال الملف'))
 })
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return
  const k=e.key.toLowerCase(),c=e.ctrlKey||e.metaKey
  const id=k==='f5'?'run':c?({o:'open',s:'save',k:'palette',b:'build',n:'new'})[k]:null
  if(id){e.preventDefault();if(id==='save'&&e.shiftKey)save('saveAs');else $(id).click()}
  if(k==='escape')$('files').classList.remove('reveal')
 },true)
}
init().catch(fail)

// Position the ink at the pointer without inserting elements into editable text.
const motion=matchMedia('(prefers-reduced-motion: reduce)')
document.addEventListener('pointerdown',event=>{
 const el=event.target.closest('button')
 if(!el||el.disabled||motion.matches)return
 const r=el.getBoundingClientRect()
 el.style.setProperty('--x',event.clientX-r.left+'px')
 el.style.setProperty('--y',event.clientY-r.top+'px')
 el.classList.remove('ink')
 void el.offsetWidth
 el.classList.add('ink')
})
document.addEventListener('animationend',event=>{
 if(event.animationName==='inkSpread')event.target.classList.remove('ink')
})
for(const id of ['output','hint','status']){
 const el=$(id)
 new MutationObserver(()=>{
  if(!motion.matches&&el.textContent)el.animate([{opacity:.4,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:230,easing:'ease-out'})
 }).observe(el,{childList:true})
}
