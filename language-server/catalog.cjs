const { arabic } = require('../compiler/index.cjs')
const docs = new Map()
function entry(labels,detail,example) {
  for(const label of labels.split('|')) docs.set(label,{label,detail,example})
}
entry('ASCII_AT','Read a printable ASCII literal at a zero-based offset · حرف من نص ثابت','ASCII_AT("TOHI", i)')
entry('RAM_READ','Private i32 scratch word at 0..1023 · قراءة خانة ذاكرة','RAM_READ(index)')
entry('RAM_WRITE','Store and return a signed i32 · خزن كلمة وأرجعها','RAM_WRITE(index, value)')
entry('queuePush','systems · queue up to 64 words · إضافة للطابور','queuePush(id)')
entry('queuePop','systems · remove oldest word · سحب أول عنصر','queuePop()')
entry('world','TOHI PHYSICS · metres, gravity and restitution · إنشاء عالم','world(12, 6, 9.81, 0.8)')
entry('disc','Disc with mass and velocity · جسم دائري','disc(w, 5, 1, 0.3, 1, 0, 0)')
entry('advance','Step the physics simulation · تقدّم المحاكاة','advance(w, DT)')
entry('glassBar|شريط_زجاجي','TOHI DESIGN · frosted bar · شريط زجاجي','glassBar()')
entry('glassClear|زجاج_صافي','Clear glass controls · زجاج شفاف','glassClear()')
entry('glassPanel|لوحة_زجاجية','Glass panel · لوحة زجاجية','glassPanel()')
entry('glassChoice|خيار_زجاجي','Glass selection button · خيار زجاجي','glassChoice("Day", "sun", true, onDay)')
entry('endGlass|اغلق_الزجاج','Close a glass surface · إغلاق الزجاج','endGlass()')
entry('wallpaper|خلفية_الرسم','Use canvas as wallpaper · خلفية من اللوحة','wallpaper()')
entry('spin|دوران','TOHI ANIMATION · rotate the last view · تدوير العنصر الأخير','spin("orbit", 6500)')
entry('elastic','TOHI ANIMATION · damped entrance · حركة نابضية','elastic("intro", 30, 0, 1200)')
entry('reveal|حرك','TOHI ANIMATION · reveal the last view · إظهار العنصر','reveal("intro", 600)')
entry('design','TOHI DESIGN · initialize page, accent, direction and theme · تهيئة الواجهة','design("Home", "#c5f584", "rtl", "auto")')
entry('grid|row|card|hero|بطاقة','TOHI DESIGN · open a layout container · افتح حاوية','card()')
entry('closePanel|اغلق','TOHI DESIGN · close a layout container · أغلق الحاوية','closePanel()')
entry('slider','TOHI DESIGN · percentage slider · منزلق النسبة','slider("Volume", 45, onChange)')
entry('toggle','TOHI DESIGN · accessible switch · مفتاح تبديل','toggle("Light", true, invert)')
entry('chart','TOHI DESIGN · bar chart · مخطط أعمدة','chart("Sales", [3, 5, 9])')
entry('device|جهاز','Web capability snapshot · معلومات بيئة المتصفح','device()')
entry('shortestPaths','Shortest distances from one node · أقصر المسارات','shortestPaths(matrix, 0)')
entry('binarySearch','Find first match in sorted numbers · بحث ثنائي','binarySearch([1, 2, 3], 2)')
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
entry('ASSET|مورد|ضم','Embed project data, a sprite or audio · تضمين ملف','ASSET "./assets/ship.png" AS ship')
entry('DRAW IMAGE|ارسم صورة','Draw an embedded image · ارسم صورة','DRAW IMAGE ship AT 12, 18, 96, 64')
entry('PLAY AUDIO|شغل صوت','Play embedded audio after a gesture · تشغيل صوت','PLAY AUDIO ping')
entry('WRITE','Draw text · اكتب على اللوحة','WRITE "Hello" AT 30, 40')
entry('EVERY FRAME','Frame callback, web only · لكل إطار في الويب','EVERY FRAME')
entry('SUM|AVG|LENGTH|COUNT|FIRST|LAST','Numeric list operation · دالة قائمة','SUM(values)')
entry('RAD|DEG|SIN|COS|ABS|SQRT|MIN|MAX|DIST|LERP|CLAMP|MAP|WRAP','Math function · دالة رياضية','')
entry('TIME|DT|WIDTH|HEIGHT|MOUSE','Web environment value · قيمة من بيئة الويب','')
entry('USE|استخدم|استعمل|جيب','Import a bundled library or a relative .tohi file · استيراد مكتبة','USE "geometry"')
entry('GUARD|احصر|خلي بحدود','Require a value inside inclusive bounds · تحقق من نطاق شامل','GUARD speed IN 0.0..limit')
entry('ASSERT|تحقق|تأكد|تاكد','Require a condition, with an optional message · تحقق من شرط','ASSERT amount >= 0, "Negative amount"')
entry('دع','Declare a variable · تعريف متغير','دع س = ٤')
entry('ثابت','Declare a constant · تعريف ثابت','ثابت حد = ١٠')
entry('إذا','Conditional · شرط','إذا س > ٠')
entry('وإلا|وإلا إذا','Alternative branch · فرع بديل','وإلا')
entry('دالة','Define a function · تعريف دالة','دالة ضعف(س) = س × ٢')
entry('أرجع|ارجع','Return a value · إرجاع قيمة','أرجع س')
entry('DRAW ARC','Clockwise arc in radians · قوس بالراديان','DRAW ARC 100, 100, 50, 0, PI, "gold", 4')
entry('DASH','Stroke dash pattern · نمط تقطيع الخط','DASH 4, 2')
entry('CLIP PATH','Limit drawing to a path · حصر الرسم داخل مسار','CLIP PATH "M0 0H100V100Z"')
entry('TRY YOUR LUCK|IF IT EXPLODES|NO MATTER WHAT','Exception handling · معالجة الأخطاء','TRY YOUR LUCK')
entry('BLUEPRINT|SKILL','Object blueprint or method · صنف أو دالة','BLUEPRINT Point(x,y)')
entry('ASK','Read input · قراءة إدخال','ASK name "Name?"')
entry('SLEEP','Wait in seconds · انتظار بالثواني','SLEEP 0.5')
entry('RETREAT|KEEP MARCHING','Exit or continue a loop · إنهاء دورة أو تخطيها','RETREAT')
entry('WHEN TAP|WHEN KEY|WHEN SIGNAL','Web event · حدث في الويب','WHEN TAP x, y')
entry('PUSH STYLE|POP STYLE','Save or restore drawing state · حفظ حالة الرسم واستعادتها','PUSH STYLE')
entry('DRAW LINE','Draw a segment · رسم خط','DRAW LINE 10, 10, 70, 90, "gold", 3')
entry('DRAW BOX','Rectangle from the top left · رسم مستطيل','DRAW BOX 10, 10, 60, 40, "gold"')
entry('DRAW ROUND BOX','Rectangle with rounded corners · مستطيل ناعم','DRAW ROUND BOX 20, 20, 110, 60, 14, "gold"')
entry('DRAW ELLIPSE','Ellipse with radii · بيضاوي','DRAW ELLIPSE 80, 90, 40, 18, "gold"')
entry('DRAW POLYGON','Regular polygon · مضلع منتظم','DRAW POLYGON 80, 90, 40, 6, "gold"')
entry('DRAW RING','Draw a ring · حلقة','DRAW RING 90, 100, 45, 5, "gold"')
entry('PI|TAU','Circle constant · ثابت دائري','TAU / 4')
const signatures = {
 ABS:'x',ROUND:'x',FLOOR:'x',CEIL:'x',SIGN:'x',MIN:'a, b',MAX:'a, b',SQRT:'x',POW:'base, exponent',
 TRUNC:'x',ASIN:'x',ACOS:'x',ATAN:'x',LOG:'x',LOG2:'x',LOG10:'x',HYPOT:'x, y',
 SIN:'radians',COS:'radians',TAN:'radians',ATAN2:'y, x',RAD:'degrees',DEG:'radians',DIST:'x1, y1, x2, y2',
 LERP:'from, to, t',SMOOTH:'low, high, value',CLAMP:'value, low, high',WRAP:'value, period',
 MAP:'value, inMin, inMax, outMin, outMax',RANDOM:'low, high',EASE_IN:'t',EASE_OUT:'t',EASE_IO:'t',
 LENGTH:'items',COUNT:'items',SUM:'items',AVG:'items',FIRST:'items',LAST:'items',SORT:'items',
 REVERSE:'items',JOIN:'items, separator',HAS:'items, value',UNIQUE:'items',MEDIAN:'items',RANGE:'from, to',
 TRANSFORM:'items, fn',FILTER:'items, predicate',FOLD:'items, initial, fn',SOME:'items, predicate',
 ALL:'items, predicate',ZIP:'a, b',CHUNK:'items, size',GRAPHEMES:'text',GLENGTH:'text',
 GSLICE:'text, start, end',NORMALIZE:'text, form',DIGITS:'text',NUM:'value',TEXT:'value',TRIM:'text',
 SPLIT:'text, separator',REPLACE:'text, old, replacement',SUBSTR:'text, start, end',CONTAINS:'text, part',
 MIX:'color1, color2, amount',HSL:'h, s, l',RGBA:'r, g, b, a',JSON_STR:'value',JSON_PARSE:'text'
}
const notes={
 ATAN:'Inverse tangent in radians · معكوس الظل بالراديان',ASIN:'Inverse sine in radians · معكوس الجيب بالراديان',
 ACOS:'Inverse cosine in radians · معكوس جيب التمام بالراديان',TRUNC:'Drop the fractional part · حذف الكسر باتجاه الصفر',
 HYPOT:'Length of a 2D vector · طول متجه ثنائي الأبعاد',LOG:'Natural logarithm · اللوغاريتم الطبيعي',
 LOG2:'Base-2 logarithm · اللوغاريتم الثنائي',LOG10:'Base-10 logarithm · اللوغاريتم العشري',
 GLENGTH:'Count grapheme clusters · عدد الحروف المرئية',
 GRAPHEMES:'Split into graphemes · تقسيم إلى حروف مرئية',
 GSLICE:'Slice by grapheme index · قص حسب الحروف المرئية',
 DIGITS:'Convert Arabic digits to ASCII · تحويل الأرقام العربية',
 NORMALIZE:'Normalize Unicode, default NFC · توحيد ترميز النص',
 TRANSFORM:'Map a synchronous callback over a list · تحويل عناصر قائمة',
 FILTER:'Keep matching items · تصفية العناصر',FOLD:'Reduce from an initial value · تجميع القيم',
 SOME:'Test any item · تحقق من عنصر واحد على الأقل',ALL:'Test all items · تحقق من كل العناصر',
 CHUNK:'Split into groups · تقسيم إلى مجموعات',ZIP:'Pair corresponding values · جمع العناصر المتقابلة',
 ROUND:'Round to nearest, ties toward positive infinity · تقريب لأقرب عدد صحيح'
}
for(const [label,parameters] of Object.entries(signatures)){
  const signature=label+'('+parameters+')'
  docs.set(label,{label,detail:notes[label]||docs.get(label)?.detail||'Built-in function · دالة مضمّنة',
    example:signature,params:parameters.split(', '),kind:3})
}
for(const [alias,label] of Object.entries(arabic)) {
  if(!docs.has(label))entry(label,label+' · '+alias,'')
  if(!docs.has(alias))docs.set(alias,{...docs.get(label),label:alias})
}
function symbols(text){
  const result = new Map(docs)
  for(const m of text.matchAll(/^\s*(?:LET|REMEMBER|TEACH|MEMO TEACH|SQUAD|SWEAR|خلي|سوي|دالة|دع|ثابت)\s+([\p{L}_][\p{L}\p{N}_]*)/gmu))
    result.set(m[1],{label:m[1],detail:'Local symbol · اسم في الملف',example:m[0].trim()})
  return result
}
module.exports = {docs,symbols,signatures}
