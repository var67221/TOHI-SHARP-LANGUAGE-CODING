const { arabic } = require('../compiler/index.cjs')
const docs = new Map()
function entry(labels,detail,example) {
  for(const label of labels.split('|')) docs.set(label,{label,detail,example})
}
entry('SAY|SHUT UP AND PRINT|SCREAM|اطبع|گول|كول|احچي','Print a value · اطبع قيمة','SAY "Hello"')
entry('LET|REMEMBER|خلي','Declare a variable · تعريف متغير','LET x BE 5')
entry('SWEAR','Declare a constant · تعريف ثابت','SWEAR limit IS 10')
entry('NOW','Update a variable · تغيير قيمة','NOW x IS x + 1')
entry('SQUAD','Create a list · قائمة','SQUAD values IS 2, 4, 8')
entry('IF|IF YOU DARE|اذا','Conditional · شرط','اذا x > 0 يلا گول x')
entry('ELSE|ELSE FINE|لو لا|لو اذا','Alternative branch · فرع بديل','ELSE FINE')
entry('MARCH|لف','Inclusive loop · عدّاد','لف i من 1 الى 5')
entry('REPEAT|DO IT AGAIN|كرر','Repeat a block · تكرار','كرر 3 مرات')
entry('AS LONG AS|WHILE|طالما','While loop · حلقة شرطية','AS LONG AS x < 5')
entry('TEACH|سوي|MEMO TEACH','Define a function · تعريف دالة','TEACH twice(x) = x * 2')
entry('GIVE ME BACK|رجع','Return a value · إرجاع قيمة','رجع x')
entry('ENOUGH|بس|خلص|نهاية','Close a block · إنهاء كتلة','ENOUGH')
entry('THEN|يلا','Inline command · أمر في السطر نفسه','IF x > 0 THEN SAY x')
entry('FOR EACH SOLDIER','Iterate a list · تكرار على قائمة','FOR EACH SOLDIER x IN values')
entry('FOR EACH CELL','Iterate grid coordinates · إحداثيات شبكة','FOR EACH CELL r, c IN 3 BY 3')
entry('CANVAS','Create a canvas · أنشئ لوحة','CANVAS 640, 480')
entry('BACKGROUND','Fill the canvas · خلفية اللوحة','BACKGROUND "#122339"')
entry('DRAW CIRCLE','Center, radius, color · مركز ونصف قطر ولون','DRAW CIRCLE 120, 90, 50, "gold"')
entry('DRAW STAR','Draw a star · ارسم نجمة','DRAW STAR 120, 90, 70, 30, 5, "gold"')
entry('WRITE','Draw text · اكتب على اللوحة','WRITE "Hello" AT 30, 40')
entry('EVERY FRAME','Frame callback, web only · لكل إطار في الويب','EVERY FRAME')
entry('SUM|AVG|LENGTH|COUNT|FIRST|LAST','Numeric list operation · دالة قائمة','SUM(values)')
entry('RAD|DEG|SIN|COS|ABS|SQRT|MIN|MAX|DIST|LERP|CLAMP|MAP|WRAP','Math function · دالة رياضية','')
entry('TIME|DT|WIDTH|HEIGHT|MOUSE','Web environment value · قيمة من بيئة الويب','')
for(const [alias,label] of Object.entries(arabic)) {
  if(!docs.has(label))entry(label,label+' · '+alias,'')
  if(!docs.has(alias))docs.set(alias,{...docs.get(label),label:alias})
}
function symbols(text){
  const result = new Map(docs)
  for(const m of text.matchAll(/^\s*(?:LET|REMEMBER|TEACH|MEMO TEACH|SQUAD|SWEAR|خلي|سوي)\s+([\p{L}_][\p{L}\p{N}_]*)/gmu))
    result.set(m[1],{label:m[1],detail:'Local symbol · اسم في الملف',example:m[0].trim()})
  return result
}
module.exports={docs,symbols}
