"""Generate crawlable English and Arabic pages. No markdown runtime or CMS."""
from layout import *
from sections import home,summary,extra,install_command
import re,shutil,zipfile,hashlib
out.mkdir(parents=True,exist_ok=True)
design=root/'design'
for f in ['material.css','material.js','symbols.svg','LICENSES.txt']:
    shutil.copy(design/f,out/f)
shutil.copytree(design/'fonts',out/'fonts',dirs_exist_ok=True)
for name in ('style.css','site.js','dunes.svg','tigris.svg','bloom.svg','social.png','tohi.webp'):
    if (site/name).exists():shutil.copy(site/name,out/name)
shutil.copy(root/'editors/vscode/icons/tohi.svg',out/'mark.svg')
studio=(root/'studio/index.html').read_text()
# The online edition uses this site's branding. Preserve the published offline archive.
online=studio.replace('https://tohi-82x.pages.dev',BASE)
online=online.replace((root/'editors/vscode/icons/tohi.svg').read_text(),'<img height="38" width="38" src="/tohi.webp" alt="TOHI#">')
write('studio/index.html',online)
write('material.js',(design/'material.js').read_text().replace('seed:"#006c57"','seed:"#784bb6"'))
index_key=(site/'indexnow.txt').read_text().strip()
assert re.fullmatch('[a-f0-9]{32}',index_key)
write(index_key+'.txt',index_key)
# Regular JavaScript source shared with Studio. No user input is evaluated as JS.
engine=studio.split('const TOHI = (()=>{',1)[1].split('function buildStandalonePage(',1)[0]
write('engine.js','const TOHI = (()=>{'+engine)
examples={p.stem:p.read_text() for p in sorted((root/'examples').glob('*.tohi'))}
for k,v in examples.items():write('examples/'+k+'.tohi',v)
titles={'en':('Hello in English','ترحيب بالإنجليزية'),'ar':('Hello in Arabic','ترحيب بالعربية'),'iq':('Iraqi Arabic','باللهجة العراقية'),'hello':('Mix three syntaxes','مزج الصيغ الثلاث'),'iraqi':('Functions in Iraqi Arabic','دوال باللهجة العراقية'),'scores':('Numeric lists','القوائم العددية'),'stars':('Star field','حقل النجوم'),'dunes':('Dunes','الكثبان'),'orbit':('Orbit · web only','مدارات · للويب فقط')}
titles.update({'budget':('A weekly budget in Iraqi Arabic','ميزانية أسبوعية بالعراقي'),'library':('Libraries in Iraqi Arabic','استيراد المكتبات بالعراقي'),
  'functions':('Closures and Unicode','الدوال والنصوص المركبة'),
  'tigris':('Evening on the Tigris','أمسية على دجلة'),
  'bloom':('Polar bloom','وردة قطبية')})
titles['checkout']=('Checkout in Iraqi Arabic','فاتورة باللهجة العراقية')
for key,source,title in [
    ('prism','design/prism',('Prism · TOHI DESIGN','طيف بالإنكليزية')),
    ('prism-ar','design/prism-ar',('Prism in Arabic','طيف · توهي ديزاين')),
    ('resonance','physics/resonance',('Resonance · Spring pendulums','الرنين بالإنكليزية')),('flux','physics/flux',('Flux · Elastic collisions','التصادم بالإنكليزية')),('resonance-ar','physics/resonance-ar',('Resonance · Arabic','الرنين · تسعة نوابض')),('flux-ar','physics/flux-ar',('Flux · Arabic','غرفة التصادم')),('orbit','design/motion',('TOHI ANIMATION · Orbit','حركة المدار بالإنكليزية')),('orbit-ar','design/orbit-ar',('Orbit · Arabic','توهي أنيميشن · حركة المدار')),('design','design/main',('TOHI DESIGN · Home','توهي ديزاين · المنزل بالإنكليزية')),('design-ar','design/arabic',('TOHI DESIGN · Arabic','توهي ديزاين · المنزل')),('routing','routing/main',('Shortest paths','أقصر المسارات'))]:
    examples[key]=(root/'examples'/(source+'.tohi')).read_text()
    titles[key]=title
    write('examples/'+key+'.tohi',examples[key])
for lib in (root/'compiler/lib').glob('*.tohi'):
    write('libraries/'+lib.name,lib.read_text())
write('libraries/liquidglass.tohi','NOTE Compatibility alias for TOHI DESIGN 2\nUSE "design"\n')
for pic in ['prism','flux','resonance']:
    shutil.copy(root/'docs'/(pic+'.png'),out/(pic+'.png'))
assert set(titles)==set(examples)
def reference(ar):
    raw=studio.split('const REF=EN?',1)[1].split('`;\n',1)[0]
    en,arabic=raw.split(':`',1)
    data=arabic if ar else json.loads(en)
    html=''
    commands=[]
    for i,group in enumerate(data.split('## ')[1:]):
        title,*rows=group.strip().splitlines()
        html+='<details><summary>'+esc(title)+'</summary><dl>'
        for row in rows:
            term,_,detail=row.partition('|')
            if term:commands.append([term,detail])
            if term:html+='<dt>'+esc(term)+'</dt><dd>'+esc(detail)+'</dd>'
        html+='</dl></details>'
    write(('ar/' if ar else '')+'commands.json',js(commands))
    return html
def pages(ar):
    t=lambda a,b:b if ar else a
    l=lambda k:link(path(k,ar),routes[k][ar])
    h=lambda a,b:'<h2>'+t(a,b)+'</h2>'
    p=lambda a,b:'<p>'+t(a,b)+'</p>'
    def page(k,en,arabic,body):render(k,ar,t(en,arabic),body)
    render('',ar,summary[ar],home(ar,examples))
    extra(ar,examples)
    install=install_command()+'\ntohi version'
    page('getting-started','Start with a .tohi file. Use a browser, or run the CLI with Node.js 20 or newer.','ابدأ بملف .tohi في المتصفح أو ثبّت أدوات الطرفية باستخدام Node.js 20 أو أحدث.',
      h('1. Run a first program','١. شغّل أول برنامج')+code(examples['hello'])+link(path('playground',ar)+'?example=hello',t('Run this example','تشغيل المثال'),'btn')+
      h('2. Install the CLI','٢. ثبّت أداة الطرفية')+p('Install the project’s versioned tarball with npm. This command does not require a public npm registry listing.','ثبّت الحزمة من موقع المشروع مباشرة بواسطة npm. لا يحتاج الأمر إلى نشر الحزمة في سجل npm العام.')+code(install)+
      h('3. Save and run','٣. احفظ وشغّل')+p('Save the first example as UTF-8 in main.tohi. Check syntax, run it and inspect the instructions.','احفظ المثال الأول بترميز UTF-8 باسم main.tohi ثم افحصه وشغّله واستعرض التعليمات.')+code('tohi check main.tohi\ntohi run main.tohi\ntohi asm main.tohi')+
      p('The last greeting appears three times. Try changing ٣ to ٥. Use tohi web for canvas and interactive programs.','تظهر التحية الأخيرة ثلاث مرات. غيّر ٣ إلى ٥ للتجربة. استخدم tohi web للرسم والبرامج التفاعلية.')+l('reference'))
    page('reference','TOHI# language reference for English, Arabic and Iraqi Arabic programming. Search syntax, drawing commands and built-in functions.','مرجع أوامر TOHI# بالإنجليزية والعربية والعراقية. ابحث عن صيغ اللغة وأوامر الرسم والدوال.',
      h('Project modules','وحدات المشروع')+p('Import a module with USE, استخدم, استعمل or جيب. Verify conditions with ASSERT, تحقق or تأكد. Use دع and ثابت for declarations, دالة and أرجع for functions, إذا and وإلا for branches. Calls, lists and records support continued lines after an opening bracket or comma.','استورد مكتبة بكلمات USE أو استخدم أو استعمل أو جيب. اختبر الشروط باستخدام ASSERT أو تحقق أو تأكد. استعمل دع وثابت للتعريف، ودالة وأرجع للدوال، وإذا وإلا للتفرع. يمكن كتابة الاستدعاءات والقوائم والسجلات على أسطر بعد فتح القوس أو الفاصلة.')+code('USE "numbers"\nASSERT gcd(10, 15) == 5\nاطبع square(٧)')+l('libraries')+
      h('Dynamic range checks','فحص النطاقات المتغيّرة')+p('GUARD checks an inclusive interval at this statement. Each endpoint can be a variable or a decimal literal. Available on the VM and native Linux x86-64.','يفحص الأمر احصر قيمة المتغيّر عند هذا السطر ويشمل الحدّين. يقبل الأمر متغيّرات وكسوراً على الآلة الافتراضية ولينكس x86-64.')+code(t('LET limit BE 2.5\nLET v BE 1.2\nGUARD v IN -0.5..limit\nSAY v','خلي الحد = 2.5\nخلي س = 1.2\nخلي بحدود س بين -0.5..الحد\nگول س'))+
      h('Program structure','بنية البرنامج')+p('Use one statement per logical line. Lists and calls may span several lines. English keywords are uppercase. Strings, comments and identifiers can contain Arabic. Start a comment line with #, // or NOTE. Arrays are zero-indexed.','اكتب تعليمة في كل سطر. استخدم الأحرف الكبيرة للكلمات الإنجليزية. يمكن كتابة الأسماء والنصوص بالعربية. ابدأ التعليق بعلامة # أو // أو NOTE. يبدأ فهرس القائمة من الصفر.')+
      code('LET n BE 3\nREPEAT n TIMES\n  SAY "Hello"\nENOUGH')+
      p('Iraqi Arabic programming uses خلي for declaration, گول, كول or احچي for output, سوي and رجع for functions, لف for loops, اذا and لو لا for branches. End a block with ENOUGH, نهاية, بس or خلص.','بالعراقي اكتب خلي لتعريف متغير وگول أو كول أو احچي للطباعة. استخدم سوي ورجع للدوال ولف للعدّاد واذا ولو لا للتفرع. أغلق الكتلة بكلمة ENOUGH أو نهاية أو بس أو خلص.')+code(examples['iraqi'])+
      p('Entries with / list alternatives. Replace placeholders with expressions. This catalog covers the web VM. For native limits see '+l('native')+'.','تفصل / بين البدائل. استبدل الأسماء التوضيحية بقيم أو تعبيرات. هذه أوامر محرك الويب. راجع حدود '+l('native')+'.')+
      '<input type="search" id="search" aria-label="Search / بحث" placeholder="'+t('Search commands…','ابحث في الأوامر…')+'"><p id="empty" hidden>'+t('No matches','لا توجد نتائج')+'</p>'+reference(ar))
    data=json.loads((root/'benchmarks/results.json').read_text())
    labels=[('Oscillator','مذبذب'),('Pair','مذبذبان'),('Exact drift','زيادة ثابتة'),('Smoothing','تنعيم'),('Stereo','قناتان'),('Damped','تخميد'),('Population','نمو سكاني')]
    results='<div class="measures"><table><thead><tr><th>'+t('Workload','البرنامج')+'</th>'+''.join('<th dir="ltr">'+name+'</th>' for name in ['TOHI# 18.0.1','TOHI# 19','TOHI# 20','Rust','Blood'])+'</tr></thead><tbody>'
    for label,case in zip(labels,data.values(),strict=True):
        results+='<tr><th scope="row">'+t(*label)+'</th>'+''.join(f'<td>{case[k]["median_ms"]:.2f}</td>' for k in ['TOHI18','TOHI19','TOHI20','Rust','Blood'])+'</tr>'
    results+='</tbody></table></div>'
    page('native','The native x86-64 compiler emits Linux ELF files directly from the optimized TOHI# syntax tree.','يُصدر مترجم TOHI# ملفات ELF لنظام Linux x86-64 مباشرة من شجرة البرنامج المحسّنة.',
      h('Build a numeric program','ترجمة برنامج عددي')+code(examples['scores'])+code('tohi check --native scores.tohi\ntohi build scores.tohi -o scores.run\n./scores.run\nreadelf -l -d scores.run')+
      p('Save the code as scores.tohi. The last output is Mean = 23. Use a new filename. The resulting executable uses Linux system calls without a JavaScript engine or a dynamic loader. Run trusted programs only.','احفظ الكود باسم scores.tohi. الناتج الأخير Mean = 23. اختر اسمًا جديدًا للملف الناتج. يستعمل الملف نداءات Linux دون محرك JavaScript أو محمّل ديناميكي. نفّذ برامج موثوقة فقط.')+
      h('30 million steps · median milliseconds','٣٠ مليون خطوة · وسيط الزمن بالمللي ثانية')+
      p('On one AMD EPYC 9V74 logical CPU, 11 launches after two warmups. Lower is faster. Includes startup and output. Compilation is excluded.','على معالج AMD EPYC 9V74 منطقي واحد، ١١ تشغيلاً بعد مرتين للإحماء. الأقل أسرع. يشمل بدء العملية والطباعة ويستثني الترجمة.')+results+
      p('TOHI# 20 keeps eligible nested calculations in SSE2 registers. The compiler folds the exact drift loop into a constant. Small differences can reflect system noise. These programs cover numerical loops only.','يحتفظ الإصدار ٢٠ بالعمليات المركّبة المؤهلة في سجلات SSE2. يحسب المترجم نتيجة الزيادة الثابتة مسبقاً. الفروق الصغيرة قد تعود لتذبذب الجهاز. تختبر هذه البرامج حلقات عددية فقط.')+
      link(GH+'/tree/main/benchmarks',t('Sources, compiler versions and raw samples','الكود وإصدارات المترجمات وكل القياسات'),'text-link')+
      h('New numerical operations','عمليات عددية جديدة')+p('FLOOR, CEIL, ROUND, TRUNC, SIGN, TAN, ASIN, ACOS, ATAN, ATAN2, LOG, LOG2, LOG10, HYPOT, SMOOTH, EASE_IN, EASE_OUT, EASE_IO and constant integer exponents work in native builds. A failed ASSERT with a fixed message exits with status 3. Closures, grapheme operations and dynamic null coalescing need the VM.','يدعم المسار التنفيذي FLOOR وCEIL وROUND وTRUNC وSIGN وTAN وASIN وACOS وATAN وATAN2 وLOG وLOG2 وLOG10 وHYPOT وSMOOTH وEASE_IN وEASE_OUT وEASE_IO والأسّ الصحيح الثابت. يخرج البرنامج بحالة 3 عند فشل ASSERT برسالة ثابتة. تحتاج الدوال التي تحتفظ بالمتغيّرات وعمليات الحروف المركبة وبديل القيم الغائبة الديناميكي إلى الآلة الافتراضية.')+
      p('Use check --native to compile in memory and report the output kind and size. It never writes or runs the executable. Local lists have separate storage on each function call. LOG needs a positive value. ASIN and ACOS accept values from −1 to 1.','يفحص check --native التوافق في الذاكرة ويعرض نوع الناتج وحجمه دون كتابة الملف أو تشغيله. تحصل كل دالة على تخزين مستقل لقوائمها المحلية في كل استدعاء. مرّر عددًا موجبًا إلى LOG وقيمة من −١ إلى ١ للدالتين ASIN وACOS.')+
      code('TEACH total(x)\n  LET values BE [x, x * 2, x * 3]\n  GIVE ME BACK SUM(values)\nENOUGH\nSAY total(7)')+
      h('Render an SVG','إخراج رسم SVG')+link('/examples/dunes.tohi','dunes.tohi')+code('tohi build dunes.tohi\n./dunes.run > dunes.svg')+
      h('Supported subset','النطاق المدعوم')+p('Numeric variables, arithmetic, branches, loops, numeric functions, self tail calls, fixed numeric lists in global and function scope, checked indexing, seeded random numbers and static drawing. Text output rounds to six decimal places. Status 2 can mean invalid indexing, a numeric limit or an output error.','متغيرات وحسابات عددية وشروط وحلقات ودوال عددية واستدعاء ذاتي ذيلي وقوائم عددية ثابتة الطول داخل الدوال أو في المستوى الرئيسي مع فحص الفهارس وأرقام عشوائية ببذرة ورسم ثابت. تُقرّب الأعداد المطبوعة إلى ست منازل عشرية. قد يشير رمز الخروج ٢ إلى خطأ فهرس أو حد عددي أو خطأ إخراج.')+
      p('Use one canvas and keep printing separate from SVG. Audio, events, objects, dynamic lists, MEMO, 3D, UI and animation need the web runtime. Native export is experimental. Test each target independently.','استخدم لوحة واحدة وافصل الطباعة عن SVG. الصوت والأحداث والكائنات والقوائم الديناميكية وMEMO والرسم ثلاثي الأبعاد والواجهات والحركة تتطلب الويب. التصدير المستقل تجريبي. اختبر كل مسار على حدة.')+l('architecture'))
    page('architecture','Follow TOHI# source through the lexer, parser, AST optimizer, bytecode compiler, VM and native backend.','تتبّع المصدر من محلل الرموز والمحلل النحوي وشجرة AST إلى التحسين والآلة الافتراضية والمترجم المستقل.',
      code('TOHI# → Parser + expression lexer → AST → Optimizer\n  ├── Bytecode compiler → TOHI VM → terminal or web host\n  └── Native emitter → x86-64 ELF → Linux')+
      h('Front end','التحليل')+p('The statement parser normalizes aliases and Arabic digits outside quoted text. The expression lexer emits tokens. Precedence rules and block parsing produce an abstract syntax tree (AST). Constant folding and dead branch elimination run before either backend.','يوحّد المحلل صيغ الأوامر والأرقام العربية خارج النصوص. يجزئ محلل التعبيرات المدخلات إلى رموز ثم يطبّق المحلل قواعد الأولوية والكتل لبناء الشجرة النحوية AST. تُطوى الثوابت وتُحذف الفروع غير القابلة للوصول قبل اختيار المسار.')+
      h('Bytecode VM','الآلة الافتراضية')+p('The compiler emits stack instructions with source lines and constant tables. The VM dispatches those instructions using call frames and cooperative fibers. JavaScript implements the tools and VM. TOHI# source is not transpiled to JavaScript.','يولّد المترجم تعليمات مكدس مع أرقام الأسطر وجداول الثوابت. تنفذ الآلة الافتراضية التعليمات بإطارات الاستدعاء والمهام التعاونية. الأدوات والمحرك مكتوبان بجافاسكربت ولا يجري تحويل برنامج TOHI# إلى كود JavaScript.')+
      code('tohi asm main.tohi')+h('Hosts and native code','بيئات التشغيل والكود المستقل')+
      p('The CLI provides terminal I/O. The browser host adds Canvas, input events, UI and audio. The separate native backend emits machine code and includes an assembly output routine. The CLI compiler requires Node.js. The emitted ELF does not.','تقدم الطرفية الإدخال والإخراج النصي. يضيف المتصفح الرسم والأحداث والواجهات والصوت. يولّد المسار المستقل كود الآلة ويضمّن روتين إخراج مكتوبًا بالتجميع. أداة البناء تحتاج Node.js، بينما ملف ELF الناتج يعمل دونه.')+
      ' · '.join(link(GH+'/tree/main/'+d,d) for d in ['compiler','vm','native','language-server']))
    samples=''
    preferred=[t('prism','prism-ar'),t('resonance','resonance-ar'),t('flux','flux-ar'),'hello','budget','library','functions','tigris','bloom','dunes','stars','orbit','scores','iraqi','en','ar','iq']
    catalog=list(dict.fromkeys(preferred+list(examples)))
    for k in catalog:
        picture=f'<img loading="lazy" class="sample-art" alt="{titles[k][ar]}" src="/{k}.svg">' if k in ('dunes','tigris','bloom') else ''
        if k in ['prism','resonance','flux']:picture=f'<img loading="lazy" class="sample-art" alt="{titles[k][ar]}" src="/{k}.png">'
        samples+=f'<section id="{k}"><h2>'+titles[k][ar]+'</h2>'+picture+code(examples[k])+'<div class="row">'+link(path('playground',ar)+'?example='+k,t('Run and edit','شغّل وعدّل'),'btn')+link('/examples/'+k+'.tohi',k+'.tohi','btn alt')+'</div></section>'
    page('examples','Runnable TOHI# examples, from a greeting and Iraqi Arabic functions to creative coding with Bézier curves.','أمثلة قابلة للتشغيل من الطباعة والدوال بالعراقية إلى الرسم الإبداعي بمنحنيات بيزيه.',samples)
    play=t('Edit a TOHI# program and run the web VM here. Save a copy before leaving this page.','عدّل الكود وشغّله بمحرك الويب هنا. احفظ نسخة قبل مغادرة الصفحة.')
    options=''.join(f'<option value="{k}">{titles[k][ar]}</option>' for k in dict.fromkeys(['tigris']+catalog))
    render('playground',ar,play,f'''<main id="main" class="wrap play"><div class="eyebrow">TOHI# · Web VM</div><h1>{routes["playground"][ar]}</h1>
<p class="lead">{play}</p><div class="bar"><select id="selector" aria-label="{routes["examples"][ar]}">{options}</select>
<div class="row"><button class="md-ib" id="fmt" aria-label="{t('Format','تنسيق')}" title="{t('Format','تنسيق')}">{icon('format_align_left')}</button>
<button class="btn alt" id="save">{icon('download')}{t('Save .tohi','حفظ <bdi dir="ltr">.tohi</bdi>')}</button><button class="btn alt" id="stop">{t('Stop','إيقاف')}</button><button class="btn" id="run">{t('Run','نفّذ')} ▶</button></div></div>
<div class="work"><div class="play-edit" dir="ltr"><div class="play-lines" aria-hidden="true"></div><textarea aria-label="TOHI# code" id="editor" dir="ltr" wrap="off" spellcheck="false" autocapitalize="off"></textarea></div><iframe title="TOHI# output" id="preview" sandbox="allow-scripts"></iframe></div>
<div class="bar"><span id="status" role="status"></span><a id="open-studio" href="/studio/?lang={t('en','ar')}&amp;from=playground">{t('Open code in Studio ↗','افتح الكود في الاستوديو ↗')}</a></div>
<script type="application/json" id="source-data">{js(examples)}</script></main>''')
    packages=[
      ('tohi-lang-'+VERSION+'.tgz','CLI + LSP + MCP','Node.js 20+ · npm install -g ./tohi-lang-'+VERSION+'.tgz'),
      ('tohi-skills.zip',t('AI skills','مهارات الذكاء الاصطناعي'),t('Three SKILL.md packages, tested examples, client configs and a local Claude Code plugin.','ثلاث مهارات وأمثلة مختبرة وملفات إعداد المساعدين وإضافة محلية لـ Claude Code.')),
      ('tohi.vsix','TOHI# Language Support',t('VS Code desktop 1.90+ · Install from VSIX','VS Code 1.90 أو أحدث · اختر Install from VSIX')),
      ('tohi-studio.zip','TOHI Studio 21',t('Offline browser IDE · unzip and open index.html','بيئة المتصفح · فك الضغط وافتح index.html')),
      ('tohi-vim.zip','Vim + Neovim',t('Vim plugin and Neovim 0.11 LSP configuration','إضافة Vim وإعداد LSP لمحرر Neovim 0.11')),
      ('tohi-zed.zip','Zed',t('Development extension source. Requires Rust, Git and tohi-lsp.','مصدر إضافة تطويرية. تحتاج إلى Rust وGit وtohi-lsp.')),
      ('tohi-sublime.zip','Sublime Text',t('Syntax, completions and a build system.','تلوين وإكمال الأوامر وتشغيل أداة البناء.')),
      ('tohi-emacs.zip','Emacs',t('Major mode, commands and Eglot registration.','نمط تحرير وأوامر ودعم Eglot.')),
      ('tohi-textmate.zip','TextMate',t('Highlighting bundle for compatible editors, including JetBrains with TextMate Bundles','حزمة تمييز للمحررات المتوافقة ومنها JetBrains بإضافة TextMate Bundles'))]
    release=GH+'/releases/download/v'+VERSION+'/'
    files=link('/files/TOHI-21-Systems.zip',t('System kit · kernels, source, WASM and dashboard','حزمة الأنظمة · النواتان والكود والتطبيق'),'btn')
    files+=h('TOHI# 21 · Windows x64','توهي ٢١ · ويندوز ٦٤ بت')+p('Unsigned installer with TOHI CMD, New → TOHI# Source File and optional folder icons.','مثبّت غير موقّع يضيف الطرفية وملف توهي في قائمة جديد وأيقونة اختيارية للمجلدات.')+link(release+'TOHI-21-Windows-x64.exe',t('Windows installer','مثبّت ويندوز'),'btn')+link(GH+'/blob/main/INTEGRATION.md',t('Integration guide','دليل التكامل'),'btn alt')
    files+=h('Linux x86-64','لينكس x86-64')+p('Standalone CLI with embedded Node runtime. Extract and run ./tohi version.','طرفية مستقلة تتضمن محرك Node. فك الضغط وشغّل ./tohi version.')+link(release+'TOHI-21-Linux-x64.tar.gz','Linux x64 · tar.gz','btn alt')
    files+=h('TOHI Studio 21','استوديو توهي ٢١')+p('Choose More → Open project folder to load main.tohi, submodules and local media. Up to 64 files and 2 MB.','من قائمة المزيد اختر فتح مجلد مشروع لتحميل main.tohi وملفات الدوال والوسائط المحلية. الحد ٦٤ ملفًا بمجموع ٢ ميغابايت.')+link('/studio/?lang='+t('en','ar'),t('Open Studio 21','افتح الاستوديو ١٩'),'btn alt')
    for fname,name,detail in packages:
        size=(dist/fname).stat().st_size
        files+=f'<section class="package"><div><h2>{name}</h2><p>{detail}</p></div>'+link('/files/'+fname,icon('download')+f'<bdi dir="ltr">{fname} · {size/1024:.0f} KB</bdi>','btn alt')+'</section>'
    page('downloads','Download TOHI# 21 tools directly from the project. The VSIX is a manual installation package.','نزّل أدوات TOHI# 21 من المشروع مباشرة. حزمة VSIX للتثبيت اليدوي.',
      code(install)+files+h('Verify packages','التحقق من الحزم')+link('/files/SHA256SUMS','SHA256SUMS')+' · '+link(GH+'/releases','GitHub Releases')+code('sha256sum -c SHA256SUMS --ignore-missing'))
    page('tools','Use TOHI# from your terminal or editor. TOHI Studio is the official web IDE.','استخدم TOHI# من الطرفية أو محررك المفضل. TOHI Studio هي بيئة التطوير الرسمية على الويب.',
      h('TOHI DESIGN','توهي ديزاين')+p('Compose cards, sliders, switches and charts. Preview the complete bilingual example.','صمّم بطاقات ومنزلقات ومفاتيح ومخططات وجرّب المثال باللغتين.')+code('tohi init home --design\ntohi build home -t pwa\ntohi serve home/main.web')+link(GH+'/blob/main/docs/design.md',t('Design guide','دليل التصميم'),'btn alt')+code('tohi lib list\ntohi lib add design\ntohi lib verify')+' · '.join(link('/libraries/'+f.name,f.stem) for f in sorted((root/'compiler/lib').glob('*.tohi')))+
      h('Editor integrations','إضافات المحررات')+p('Use the VSIX for desktop VS Code, the Zed development extension, Vim plugin, Neovim 0.11 configuration, Emacs mode with Eglot, Sublime Text package or TextMate bundle. JetBrains can use the TextMate grammar for highlighting. Visual Studio IDE uses a separate extension API and has no TOHI# package yet.','اختر إضافة VS Code أو إضافة Zed التطويرية أو حزمة Vim وإعداد Neovim 0.11 أو نمط Emacs مع Eglot أو حزمة Sublime Text أو TextMate. يدعم JetBrains التلوين عبر TextMate. يختلف Visual Studio IDE في بنية الإضافات ولا تتوفر له حزمة حاليًا.')+l('downloads')+' · '+l('ai')+
      h('Command line','الطرفية')+code(install)+code('tohi help\ntohi check main.tohi\ntohi fmt --check main.tohi\ntohi fmt main.tohi\ntohi run main.tohi\ntohi asm main.tohi\ntohi web main.tohi -o demo.html\ntohi build main.tohi -o demo.run')+
      p('Check compiles without running. Format changes indentation in place after comparing syntax trees. Use --check to leave files unchanged. Run executes trusted code in Node.js. Web packages interactive browser programs and build emits Linux ELF.','يفحص check البرنامج دون تشغيله. ينسّق fmt المسافات داخل الملف بعد مقارنة شجرتي التحليل، واستخدم --check للفحص فقط. يشغّل run برامج موثوقة في Node.js. يُصدر web برامج المتصفح ويولّد build ملفات ELF.')+
      h('VS Code','إضافة VS Code')+p('Install the VSIX from Downloads. Open a trusted folder and save a .tohi file. Use the TOHI# palette commands to run, check, inspect bytecode, export HTML or build ELF. The extension bundles the compiler and LSP. Use the terminal for interactive ASK.','ثبّت VSIX من التنزيلات وافتح مجلدًا موثوقًا واحفظ ملف .tohi. ابحث عن TOHI# في لوحة الأوامر للتشغيل والفحص وعرض التعليمات وتصدير HTML أو ELF. تضم الإضافة المترجم وخادم اللغة. استخدم الطرفية للإدخال التفاعلي ASK.')+l('downloads')+
      h('Web preview and skills','معاينة الويب والمهارات')+p('Choose TOHI# → Open Web Preview for the active buffer or press Ctrl+Alt+P. Live refresh and MCP are opt-in. The preview blocks network access. Use HTML export for 3D. To install skills, use Install AI Skills in Project.','اختَر Open Web Preview من أوامر TOHI# أو اضغط Ctrl+Alt+P لمعاينة ما تكتبه. التحديث الآلي وMCP اختياريان. المعاينة تمنع الاتصال بالشبكة، لذا استخدم تصدير HTML لمشاريع 3D. لتثبيت المهارات استعمل Install AI Skills in Project.')+
      p('Check Native Compatibility runs the Linux emitter in memory. The quick fix for a missing block ending appears only when the proposed edit compiles. Use Ctrl+. or Cmd+. to inspect the suggestion.','يفحص أمر Check Native Compatibility التصدير في الذاكرة. إذا نسيت إغلاق كتلة، استخدم Ctrl+. أو Cmd+. لعرض إصلاح سريع يراجعه المترجم قبل اقتراحه.')+
      h('Language Server','خادم اللغة')+p('Start tohi-lsp over stdio. Language ID tohi, UTF-16 positions, full-document sync. Completion, hover, diagnostics, formatting and folding share the compiler. See the editor guide for Vim, Neovim and TextMate. Find definitions and references across imported files, inspect function signatures and browse document symbols.','شغّل tohi-lsp عبر stdio بمعرّف tohi ومواقع UTF-16 ومزامنة كاملة للملف. تعتمد التلميحات والإكمال والتشخيص والتنسيق والطي على أدوات مشتركة. راجع دليل المحررات لدعم Vim وNeovim وTextMate. افتح تعريف الدالة ومراجعها عبر الملفات المستوردة واعرض المعاملات ورموز الملف.')+link(GH+'/tree/main/editors',t('Editor setup','إعداد المحررات'))+
      h('TOHI Studio','استوديو TOHI')+p('Explore examples, inspect bytecode and export graphics from the official IDE.','استكشف الأمثلة وافحص التعليمات وصدّر الرسومات من البيئة الرسمية.')+link('/studio/?lang='+t('en','ar'),'TOHI Studio ↗','btn'))
    page('changelog','Changes to the language toolchain, editor integrations and documentation.','تغييرات أدوات اللغة وتكامل المحررات والتوثيق.',
      h('21 · Systems programming','٢١ · برمجة الأنظمة')+p('Build interactive x86 and x86-64 kernels, export RISC-V assembly, check ten targets and embed WebAssembly in your own HTML.','أنشئ أنوية تفاعلية بمعماريتي x86 وx86-64 وصدّر تجميع RISC-V وافحص عشرة أهداف وادمج WebAssembly في قالبك.')+link(path('systems',ar),t('Systems guide','دليل الأنظمة'),'text-link')+
      h('20 · Native arithmetic and TOHI DESIGN','٢٠ · الحسابات الأصلية وتوهي ديزاين')+p('Keep compound expressions in CPU registers, check dynamic ranges, verify library locks and explore glass controls with one import.','حسّن تنفيذ المعادلات المركّبة وتحقق من النطاقات المتغيّرة وبصمات المكتبات وجرّب العناصر الزجاجية باستيراد واحد.')+link(path('playground',ar)+'?example='+t('prism','prism-ar'),t('Open Prism','افتح طيف'),'text-link')+
      h('19 · TOHI PHYSICS and Liquid Glass','١٩ · الفيزياء والواجهات الزجاجية')+p('Simulate discs and springs, export AArch64 assembly and try register-optimized loops on Linux x86-64.','جرّب التصادم والنوابض وصدّر تجميع ARM64 واستعمل تحسينات الحلقات على لينكس.')+link(GH+'/tree/main/benchmarks',t('Measured results','نتائج القياسات'),'text-link')+
      h('18 · TOHI DESIGN','١٨ · توهي ديزاين')+p('Build adaptive interfaces, manage project libraries and serve web apps locally.','أنشئ واجهات متجاوبة وحدّث مكتبات المشروع واعرض مواقعك محلياً.')+
      h('17.1 · Range checks and testing','١٧٫١ · فحص النطاق والاختبارات')+p('Check bounds with GUARD, sample integer predicates with tohi probe and rerun affected tests with tohi test --changed. Web Studio exports ZIP projects.','افحص الحدود بأمر احصر واختبر الدوال بأمر tohi probe وأعد الاختبارات المتأثرة بتعديل الملفات. يدعم الاستوديو تنزيل المشروع ZIP.')+
      h('17.0 · Agent loop and safer parsing','١٧٫٠ · حلقة المساعد وفحص أدق')+p('tohi agent now drafts, checks and repairs in a loop. Unterminated strings and unbalanced expressions are errors, and check warns about silent mistakes.','صار tohi agent يكتب ويفحص ويصلح بحلقة. النص غير المغلق والأقواس غير المتوازنة صارت أخطاء، وأمر الفحص يحذر من الأغلاط الصامتة.')+
      h('16.0 · Projects and Android','١٦٫٠ · المشاريع وأندرويد')+p('Create a game, app or experimental VGA kernel with TOHI CMD. Use ASSET for embedded media. XS CODE and the CLI can sign APK and AAB releases with a configured upload key.','أنشئ لعبة أو تطبيقًا أو نواة تجريبية. ضمّن الوسائط بالأمر مورد. يستطيع محرر ويندوز والطرفية توقيع ملفات APK وAAB بعد إعداد مفتاح الرفع.')+code('tohi init relay --game\ntohi build relay -t html')+
      h('15.0 · Libraries and editor tools','١٥٫٠ · المكتبات وأدوات المحررات')+p('Import .tohi modules, write assertions, test and bundle a project. The VM gains closures and Unicode text tools. Linux gains numeric operations, arcs, dashes and clipping. The updated language server powers navigation and parameter hints. New integrations include Zed, Emacs, Sublime Text, VS Code preview, AI skills and a read-only MCP service.','استورد مكتبات .tohi واكتب الاختبارات واجمع ملفات المشروع. أضيفت الدوال التي تحفظ المتغيّرات وأدوات Unicode للآلة الافتراضية، والعمليات العددية والأقواس وتقطيع الخطوط والقص للينكس. يدعم خادم اللغة التنقل ومعاملات الدوال. تضم الإضافات Zed وEmacs وSublime Text ومعاينة VS Code ومهارات للمساعدين وخادم MCP للقراءة فقط.')+
      h('14.0 · Standalone tools','١٤٫٠ · الأدوات المستقلة')+p('Separate compiler and VM modules, CLI, LSP, VS Code support, Vim and TextMate files, bilingual language site and playground. The existing web IDE moved to /studio/.','فصل المترجم والآلة الافتراضية وإضافة CLI وLSP ودعم VS Code وملفات Vim وTextMate وموقع ثنائي اللغة وساحة تجربة. انتقل الاستوديو إلى /studio/.')+
      h('13.0 · Bilingual Studio','١٣٫٠ · الاستوديو الثنائي')+p('English and Arabic interface, fixed numeric lists and new math operations for the Linux backend.','واجهة عربية وإنجليزية وقوائم عددية ثابتة ودوال رياضية جديدة لمترجم لينكس.')+link(GH+'/releases','GitHub Releases'))
    page('contributing','Help improve TOHI# with a test, example, documentation fix or implementation change. The project uses the MIT license.','ساهم باختبار أو مثال أو تصحيح للتوثيق أو تطوير للغة. المشروع برخصة MIT.',
      h('Local development','التطوير المحلي')+code('git clone '+GH+'.git tohi\ncd tohi\nnpm test\npython3 native/build.py\nnpm run test:native')+p('Use Node.js 20+, Python 3.10+ and GNU binutils on Linux x86-64. Include reproducible cases and state which targets you tested. Never post private data in a public issue.','استخدم Node.js 20 أو أحدث وPython 3.10 أو أحدث وأدوات GNU binutils على Linux x86-64. أرفق خطوات إعادة الإنتاج وبيئات الاختبار. لا تنشر بيانات خاصة في البلاغات العامة.')+link(GH+'/blob/main/CONTRIBUTING.md','CONTRIBUTING.md')+' · '+link(GH+'/blob/main/SECURITY.md','SECURITY.md'))
files=out/'files'
files.mkdir(exist_ok=True)
with zipfile.ZipFile(dist/'tohi-studio.zip','w',zipfile.ZIP_DEFLATED) as z:
    for source,name in [('studio/index.html','index.html'),('LICENSE','LICENSE'),('design/LICENSES.txt','LICENSES.txt')]:
        z.writestr(zipfile.ZipInfo(name),(root/source).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
checks=[]
for name in ['tohi-lang-'+VERSION+'.tgz','tohi.vsix','tohi-studio.zip','tohi-skills.zip','tohi-vim.zip','tohi-emacs.zip','tohi-sublime.zip','tohi-zed.zip','tohi-textmate.zip']:
    shutil.copy(dist/name,files/name)
    checks.append(hashlib.sha256((files/name).read_bytes()).hexdigest()+'  '+name)
write('files/SHA256SUMS','\n'.join(checks)+'\n')
for ar in [False,True]:pages(ar)
urls=[BASE+path(k,a) for a in [False,True] for k in routes]+[BASE+'/studio/']
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+u+'</loc></url>\n' for u in urls)+'</urlset>')
write('robots.txt',f'User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n')
write('llms.txt',f'# TOHI# Programming Language\n\n> '+summary[0]+f'\n\nTOHI# runs on a bytecode VM implemented in JavaScript without transpiling programs to JavaScript. The experimental native compiler supports a subset targeting Linux x86-64. TOHI Studio is the official IDE.\n\nWrite code in Iraqi Arabic (البرمجة باللهجة العراقية) with explicit grammar. For example, گول prints a value, خلي declares a variable and بس closes a block. Users can write algorithms, work with lists, import libraries, test programs, build interactive projects and compile a numerical subset to standalone Linux executables. Natural wording still requires valid syntax.\n\n[Weekly budget in Iraqi Arabic]({BASE}/examples/budget.tohi)\n\n## Official sources\n\n'+''.join(f'- [{routes[k][a]}]({BASE+path(k,a)})\n' for a in [False,True] for k in routes)+f'- [Source and MIT license]({GH})\n- [Compiler grammar and parser]({GH}/blob/main/compiler/index.cjs)\n- [Language specification]({GH}/blob/main/docs/language.md)\n- [AI skills and MCP]({BASE}/ai/)\n- [Module source]({GH}/tree/main/compiler/lib)\n- [Iraqi example]({BASE}/examples/iraqi.tohi)\n')
write('404.html','<!doctype html><title>404 · TOHI#</title><h1>404</h1><a href="/">TOHI#</a> · <a href="/ar/">الصفحة الرئيسية</a>')
from systems import build_systems,systems_page
write('llms.txt',(out/'llms.txt').read_text()+f'''

## TOHI# 21 systems programming
- [Systems targets and limits]({BASE}/systems/)
- [برمجة الأنظمة والأنوية]({BASE}/ar/systems/)
- [Compile-only target report]({BASE}/systems/targets.json)
- [Monitor source]({BASE}/examples/monitor.tohi)
- [Systems library]({BASE}/libraries/systems.tohi)
- [Technical reference]({BASE}/llms-full.txt)
- [Reproduce the QEMU checks]({GH}/blob/main/tests/boot21.py)

Use tohi matrix main.tohi --json or the read-only MCP tool tohi_matrix. Kernel targets are experimental. The browser dashboard runs WASM with simulated inputs. ARM64 and RISC-V are assembly outputs.
''')
build_systems()
for language in [False,True]:systems_page(language)
