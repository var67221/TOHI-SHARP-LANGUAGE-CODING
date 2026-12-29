if(EN)translateExamples()
translateControls(document.body)
if(EN){
 document.title='TOHI Studio · Creative coding in English and Arabic'
 $('code').placeholder='Write TOHI# here or open an example'
 for(const opt of project.options)if(opt.value)opt.textContent=exampleName(opt.value)
 const descriptions=['List commands','Run code','Measure performance','Show bytecode','Show syntax tree','Optimization report','Stop','Check code','Copy standalone HTML','Copy reference','Expand preview','Cycle accent','theme 0-360','save name','open name','rm name','List files','Restore code','Clear terminal','Version']
 Object.values(CMD).forEach((pair,i)=>pair[0]=descriptions[i])
}
$('language').textContent=EN?'عربي':'EN'
$('language').setAttribute('aria-label',EN?'Switch to Arabic':'التبديل إلى الإنجليزية')
$('language').onclick=()=>{
 const next=EN?'ar':'en',url=new URL(location.href)
 const untouched=code.value===exampleSource('بحيرة الغروب')
 try{
   localStorage.setItem('tohi-language',next)
   localStorage.setItem('tohi9_code',JSON.stringify(code.value))
   if(untouched)localStorage.setItem('tohi-default-switch',next)
 }catch{if(!untouched){toast(EN?'Save your draft before switching languages.':'احفظ النص قبل تبديل اللغة.','e');return}}
 url.searchParams.set('lang',next);location.replace(url)
}
let resetSample=false
try{resetSample=localStorage.getItem('tohi-default-switch')===language;localStorage.removeItem('tohi-default-switch')}catch{}
