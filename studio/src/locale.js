const requested=new URLSearchParams(location.search).get('lang')
let preferred
try{preferred=localStorage.getItem('tohi-language')}catch{}
const EN=(['ar','en'].includes(requested)?requested:preferred||navigator.language.split('-')[0])!=='ar'
const language=EN?'en':'ar'
document.documentElement.lang=language
document.documentElement.dir=EN?'ltr':'rtl'
const words=__WORDS__
function translateControls(root){
 if(!EN)return
 const tree=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 while(tree.nextNode()){
  const n=tree.currentNode
  if(n.parentElement.closest('style,script,textarea,pre'))continue
  const key=n.data.trim()
  if(Object.hasOwn(words,key))n.data=n.data.replace(key,words[key])
 }
 for(const el of root.querySelectorAll('[aria-label],[title],[placeholder]')){
   for(const key of ['title','placeholder','aria-label']){
     const s=el.getAttribute(key)
     if(Object.hasOwn(words,s))el.setAttribute(key,words[s])
   }
 }
}
function diagnostic(t){
 if(!EN)return String(t)
 const s=String(t),line=s.match(/سطر (\d+(?::\d+)?)/)?.[1]
 if(!/[\u0600-\u06ff]/.test(s))return s
 const translated=s.match(/^Error: ERROR ([a-z]+): ([^·]+?) · /)
 if(translated)return (line?'Line '+line+' · ':'')+translated[2]
 const reason=[
 [/يتطلب|يحتاج إلى|معاملات/,'Check the number of arguments and commas.'],
 [/الأحداث|الحركة/,'Events and animation require the web preview.'],
 [/نص غير مغلق/,'Unterminated string.'],
 [/مفتوح|ENOUGH/,'Check the block ending. Add ENOUGH to close it.'],
 [/غير معرّف|غير معرف/,'Unknown variable. Declare it before use.'],
 [/ثابت/,'Check constant values and assignments.'],
 [/لوحة|الرسم/,'Check canvas setup and drawing commands.'],
 [/غير مدعوم|لا يدعم/,'Unsupported feature in the selected target.'],
 [/حد التعليمات/,'Instruction limit reached. Check the loop or use native export.'],
 [/توقع|بقايا|متوقعة/,'Unexpected token. Check the expression.'],
 [/عدد غير صالح/,'Invalid number.']
 ].find(([pattern])=>pattern.test(s))
 const name=s.match(/\b[A-Z][A-Z_]+(?: [A-Z_]+)*\b/g)?.filter(w=>w!=='ERROR')[0]
 return [line?'Line '+line:'',name,reason?.[1]||'Check the syntax and target support in the guide.',s.match(/ERROR \d+/)?.[0]].filter(Boolean).join(' · ')
}
const starterHelp=[
 ['Draw your first star','Choose Your first star from Examples. Change the point count from 5 to 8 and press Run or Ctrl + Enter. Restore the previous code from More.'],
 ['Using this guide','Search by topic or command. Select a row to insert its first variant at the cursor. The copy button leaves your code intact. Replace placeholder names with your variables.'],
 ['Coordinates and layers','The origin is the upper left. X increases to the right and Y downwards. In Sunset Lake change sun to move the sun and its reflection together.'],
 ['Transform a shape','Use PUSH STYLE before translating or rotating, then POP STYLE to restore the previous origin. For a path, M moves, L draws a line, Q and C draw curves, and Z closes it.'],
 ['Animation','TIME is elapsed time in seconds. DT is the interval between frames capped at 0.1 seconds. Try NOW x IS x + 80 * DT. Use Draft resolution for busy scenes.'],
 ['Save and share','The draft is local to this browser. Save a .tohi file before switching devices. PNG captures the canvas. HTML includes the web VM. Three.js needs internet access.'],
 ['Fix an error','Check selects syntax errors. Terminal shows messages and VM displays the last successful build. The Linux export supports a subset of the preview language.']
]
const sampleNames=__SAMPLES__
const exampleName=k=>EN?(sampleNames[Object.keys(EX).indexOf(k)]||k):k
const exampleSource=k=>EN?(englishExamples[k]||EX[k]):EX[k]
const englishExamples=__ENEX__
function translateExamples(){
 const replacements={'فيبوناتشي':'Fibonacci','مجموع 1 إلى':'Sum from 1 to','النجوم':'Stars','مدير الإنجاز اليومي':'Daily goals','محفوظ محلياً داخل VM':'Saved on this device','التقدم الحالي':'Progress','أنجزت ':'Completed ',' من ':' of ',' مهمة':' tasks','إنجاز':'Complete','تراجع':'Undo','تصفير':'Reset','انقر لإعادة الأنميشن':'Tap to replay','انضرب! الطاقة':'took damage! HP','اتعالج! الطاقة':'healed! HP','علي':'Ali'}
 for(const [i,k] of Object.keys(EX).entries()){
  if(i<7||i>14)continue
  let v=EX[k].replace(/^NOTE .*$/gm,i===7?'NOTE Cache the result of each call':'NOTE Reuse the current frame for tail recursion')
  for(const [ar,en] of Object.entries(replacements))v=v.replaceAll(ar,en)
  englishExamples[k]=v
 }
 englishExamples['وردة هندسية']=`CANVAS 600, 600
BACKGROUND "#102436"
TRANSLATE 300, 300
BLEND "screen"
MARCH i FROM 1 TO 24
  ROTATE RAD(15)
  DRAW PATH "M0 0 Q-100 -160 0 -254 Q100 -160 0 0Z", "#188caa44"
  DRAW CURVE 0, 0, -100, -160, 0, -180, 0, -254, "#7ef8e7", 1
ENOUGH`
}
