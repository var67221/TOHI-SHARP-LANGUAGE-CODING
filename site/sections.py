from layout import *

summary=(
 'TOHI# is an open-source programming language with English, Arabic and Iraqi Arabic syntax for applications, WebAssembly and experimental x86 kernels.',
 'TOHI# لغة برمجة مفتوحة المصدر باللهجة العراقية والعربية والإنكليزية لبناء التطبيقات وبرامج WebAssembly وأنوية x86 التجريبية.')
def highlight(text):
    parts=re.split(r'("[^"]*"|\b[A-Z]+\b|كرر|مرات|نهاية|گول|اطبع|خلي|بس|[0-9٠-٩]+)',text)
    return ''.join(esc(s) if i%2==0 else '<span class="'+('quoted' if s.startswith('"') else 'keyword')+'">'+esc(s)+'</span>' for i,s in enumerate(parts))
def home(ar,examples):
    t=lambda a,b:b if ar else a
    demo='ar' if ar else 'en'
    tabs=''.join(f'<button data-sample="{k}" aria-pressed="{str(k==demo).lower()}">{name}</button>' for k,name in [('en','English'),('ar','العربية'),('iq','عراقي')])
    snippets=''
    for k,msg in [('en','Hello, TOHI#'),('ar','أهلاً من TOHI#'),('iq','هلا بيكم من TOHI#')]:
        snippets+=f'<div data-code="{k}" {"" if k==demo else "hidden"}><pre dir="ltr"><code>{highlight(examples[k])}</code></pre><div class="output"><span>{icon("terminal")}{t("Output","الناتج")}</span><div dir="auto">'+esc((msg+'\n')*3).strip()+'</div></div></div>'
    cards=''
    for key,i,title,subtitle,en,ara in [
      ('tools','extension','Editor support','دعم المحرّرات','Check programs in VS Code or connect Zed, Neovim and Emacs to the language server.','افحص برنامجك في VS Code أو اربط Zed وNeovim وEmacs بخادم اللغة.'),
      ('ai','neurology','AI skills','مهارات الذكاء الاصطناعي','Give your assistant runnable examples and access to compiler diagnostics through MCP.','زوّد مساعدك بأمثلة قابلة للتشغيل وتشخيصات من المترجم عبر MCP.'),
      ('native','memory','Native compilation','التجميع المباشر','Compile supported programs to Linux x86-64 executables that print text or draw an SVG.','حوّل البرامج المدعومة إلى ملفات تنفيذية على Linux x86-64 لطباعة النص أو رسم SVG.')]:
        cards+=f'<a class="card" href="{path(key,ar)}"><div class="card-top"><span>{icon(i)}</span>{arrow}</div><h3>{t(title,subtitle)}</h3><p>{t(en,ara)}</p></a>'
    name=t('TOHI# scheduling three workers in WebAssembly','تطبيق مراقبة ثلاث مهام بلغة توهي')
    lang=t('An open-source programming language with <strong>English, Arabic and Iraqi Arabic</strong> syntax. Build apps and command-line tools, or take the same systems code from WebAssembly to an experimental x86-64 kernel.',
           'لغة برمجة مفتوحة المصدر <strong>باللهجة العراقية والعربية والإنكليزية</strong>. طوّر تطبيقات وأدوات للطرفية، واستعمل نفس كود الأنظمة في WebAssembly ونواة x86-64 تجريبية.')
    commands=code(install_command()+'\ntohi init my-project\ncd my-project\ntohi run main.tohi\ntohi test')
    return f'''<main id="main">
<section class="hero wrap">
<div class="hero-copy">
<a class="version" href="{path('changelog',ar)}"><span class="live"></span><bdi dir="ltr">v{VERSION}</bdi> <span class="divider"></span>{t('What’s new','شنو الجديد')}{arrow}</a>
<h1 dir="ltr">TOHI<span>#</span></h1>
<p>{lang}</p><p>{link(path('systems',ar),t('Systems programming and kernels →','برمجة الأنظمة والأنوية ←'),'text-link')} · {link(path('playground',ar),t('Try the language','جرّب اللغة'),'text-link')}</p>
<div class="row">{link('/monitor/'+t('','?lang=ar'),icon('play_arrow')+t('Run system monitor','شغّل مراقب النظام'),'btn large')}{link(path('downloads',ar),t('Download tools','تنزيل الأدوات')+arrow,'btn large alt')}</div>
</div>
<div class="art">
<img id="artwork" width="760" height="570" alt="{name}" src="/dashboard.png" fetchpriority="high">
<div class="art-caption"><a id="art-link" href="/monitor/{t('','?lang=ar')}">{icon('code')}<span dir="ltr" id="art-file">monitor.tohi</span>{icon('arrow_outward')}</a>
<div class="art-arrows"><button id="art-prev" aria-label="{t('Previous drawing','الرسمة السابقة')}">{icon('arrow_back','flow')}</button><button id="art-next" aria-label="{t('Next drawing','الرسمة التالية')}">{arrow}</button></div></div>
</div></section>
<section class="install wrap"><div><span class="tag" dir="ltr">TOHI# 21 / SYSTEMS</span>
<h2>{t('Boot the code you just ran','أقلع نفس الكود اللي شغّلته')}</h2>
<p>{t('Compile the scheduler for x86-64, then control it through the keyboard or serial port. The boot tests compare every VGA cell with the WebAssembly module.','جمّع مجدول المهام لمعمارية x86-64 وتحكّم بيه بلوحة المفاتيح أو المنفذ التسلسلي. يفحص اختبار الإقلاع كل خلية من شاشة النواة مقابل وحدة WebAssembly.')}</p>
<div class="row">{link(path('systems',ar),t('Build the kernel','ابنِ النواة'),'btn')}{link('/files/TOHI-21-Systems.zip',t('System kit','حزمة الأنظمة'),'btn alt')}</div></div>
{code('tohi init lab --systems'+chr(10)+'cd lab'+chr(10)+'tohi matrix main.tohi --json'+chr(10)+'tohi build main.tohi -t kernel64')}</section>
<section class="install wrap"><div><span class="tag" dir="ltr">TOHI DESIGN / 2</span>
<h2>{t('Four skies, one glass bar','أربع سماوات وشريط زجاجي واحد')}</h2>
<p>{t('Draw a landscape, then bend its reflection around a toolbar. Prism uses only TOHI DESIGN. Choose dawn, daylight, dusk or night.','ارسم الجبال والبحيرة وغيّر الضوء من الفجر إلى الليل. مثال طيف يستعمل توهي ديزاين وحدها لرسم المشهد ووضع شريط زجاجي يكسر الضوء عند الحواف.')}</p>
<div class="row">{link(path('playground',ar)+'?example='+t('prism','prism-ar'),t('Run Prism','شغّل طيف'),'btn')}{link(path('native',ar),t('7 benchmarks','٧ اختبارات أداء'),'btn alt')}</div></div>
<a href="{path('playground',ar)}?example={t('prism','prism-ar')}"><img src="/prism.png" width="1160" height="740" style="display:block;width:100%;height:auto;border-radius:28px" alt="{t('Prism at dusk','مشهد طيف وقت الغروب')}"></a></section>
<section class="install wrap physics19"><div><span class="tag" dir="ltr">TOHI PHYSICS</span>
<h2>{t('Set a wave in motion','حرّك الموجة بإيدك')}</h2>
<p>{t('Pull a spring or change gravity. Explore elastic collisions and Liquid Glass controls, then edit the simulation in your browser.','اسحب نابض أو غيّر الجاذبية من الشريط الزجاجي. جرّب التصادم بين ٣٢ كرة وعدّل المحاكاة من المتصفح.')}</p>
<div class="row">{link(path('playground',ar)+'?example='+t('resonance','resonance-ar'),t('Resonance','الرنين'),'btn')}{link(path('playground',ar)+'?example='+t('flux','flux-ar'),t('Flux chamber','غرفة التصادم'),'btn alt')}</div>
<p>{link(GH+'/tree/main/benchmarks',t('Linux benchmarks and sources','نتائج الأداء وكود القياس'),'text-link')}</p></div>
<a href="{path('playground',ar)}?example={t('resonance','resonance-ar')}"><img src="/resonance.png" width="1200" height="930" loading="lazy" style="display:block;width:100%;height:auto;border-radius:24px" alt="{t('Nine simulated springs','محاكاة تسعة نوابض')}"></a></section>
<section class="install wrap budget"><div><span class="tag">{icon('terminal')}{t('Iraqi Arabic','برمجة بالعراقي')}</span>
<h2>{t('What’s left this week?','شكد بقى من الميزانية؟')}</h2>
<p>{t('Start with 50,000 dinars. Subtract three expenses and test the result. The same program prints 26,000 in the browser and on Linux.','عدنا ٥٠ ألف دينار. نخصم منها ثلاث مصاريف ونتحقق من الرصيد. نفس البرنامج يطبع ٢٦ ألف بالمتصفح وعلى لينكس.')}</p>
<div class="row">{link(path('playground',ar)+'?example=budget',icon('play_arrow')+t('Run it','جرّب المثال'),'btn')}{link(path('iraqi-arabic',ar),t('Iraqi Arabic guide','دليل البرمجة بالعراقي')+arrow,'text-link')}</div></div>
{code(examples['budget'])}</section>
<section class="tour wrap" id="samples">
<div class="tour-intro"><span class="tag">{icon('code_blocks')}{t('Syntax','صياغة اللغة')}</span>
<h2>{t('One loop, <br>three ways','حلقة واحدة، <br>بثلاث صيغ')}</h2>
<p>{t('Choose a language to see how the same loop works. You can mix all three in one file.','اختَر صيغة وشوف شلون تتكرر التحية ثلاث مرّات. تقدر تجمع الصيغ الثلاث بملف واحد.')}</p>
{link(path('reference',ar),t('Language reference','مرجع اللغة')+arrow,'text-link')}</div>
<div class="box"><div class="bar"><div class="tabs">{tabs}</div><a id="edit" href="{path('playground',ar)}?example={demo}">{icon('play_arrow')}{t('Run','تشغيل')}</a></div>{snippets}</div>
</section>
<section class="tools-area wrap"><h2>{t('Build from your editor','اكتب وشغّل من محرّرك')}</h2><div class="cards">{cards}</div></section>
<section class="install wrap"><div><span class="tag">{icon('terminal')} CLI · Node.js 20+</span>
<h2>{t('Start a project','ابدأ مشروعك')}</h2>
<p>{t('Install the compiler, create a folder and run your first file.','ثبّت المترجم وأنشئ مجلدًا وشغّل أول ملف.')}</p>
<div class="row">{link(path('downloads',ar),icon('download')+routes['downloads'][ar],'btn')}{link(GH,'GitHub ↗','text-link')}</div></div>
{commands}</section>
<p class="wrap footnote">{t('TOHI# executes bytecode on its own VM. The web host is written in JavaScript and does not transpile your program to JavaScript.','تنفّذ TOHI# التعليمات على آلتها الافتراضية. بيئة الويب مكتوبة بلغة JavaScript وتنفّذ تعليمات TOHI# دون تحويل برنامجك إلى JavaScript.')} {link(path('architecture',ar),t('How it works','كيف تعمل')+arrow,'text-link')}</p>
</main>'''

def install_command():
    return 'npm install -g '+BASE+'/files/tohi-lang-'+VERSION+'.tgz'

def extra(ar,examples):
    def t(en,arabic):return arabic if ar else en
    def h(en,arabic):return '<h2>'+t(en,arabic)+'</h2>'
    def p(en,arabic):return '<p>'+t(en,arabic)+'</p>'
    def play(name):return link(path('playground',ar)+'?example='+name,icon('play_arrow')+t('Try this example','جرّب المثال'),'btn')
    guide=h('How close is the syntax to everyday speech?', 'شكد قريبة من كلامنا اليومي؟')
    guide+=p('TOHI# is a programming language you can write in Iraqi Arabic. Its commands borrow everyday words. The parser expects specific spellings and grammar, so a free-form request like “work out my budget” needs to be expressed as instructions.','تگدر تبرمج باللهجة العراقية بكلمات من الحچي اليومي. مثلًا «خلي» تعرّف متغيّر و«گول» تطبع النتيجة. المترجم يفهم قواعد محددة، فعبارة مثل «احسبلي ميزانيتي» تحتاج تقسّمها لخطوات.')
    guide+=h('A function that checks a budget','دالة تحسب الباقي واختبار يتأكد من النتيجة')+code(examples['budget'])+play('budget')
    guide+=p('سوي defines a function, رجع returns a value and بس ends a block. The three expenses add up to 24,000. Subtracting them from 50,000 leaves 26,000. تحقق checks that result. Increase the first expense by 1,000 and run it again to see the assertion fail.','«سوي» تعرّف الدالة، «رجع» ترجع القيمة و«بس» تسدّ الكتلة. مجموع المصاريف ٢٤ ألف، يبقى ٢٦ ألف. «تحقق» تفحص الحساب. بدّل ١٢٥٠٠ إلى ١٣٥٠٠ وجرّب مرة ثانية، راح يفشل الاختبار لأن الباقي صار ٢٥ ألف.')
    guide+=h('Mix dialects and English in one program','اخلط العراقي والفصحى والإنكليزية بملف واحد')
    guide+=code('خلي عدد = ٧\nSAY عدد × ٣\nاطبع عدد + ١\nگول عدد')+p('The output is 21, 8 and 7. SAY, اطبع and گول call the same output instruction.','الناتج ٢١ ثم ٨ ثم ٧. الكلمات الثلاث تنفّذ نفس أمر الطباعة.')
    guide+=h('Run the same file outside the browser','شغّل نفس الملف من الطرفية')
    guide+=link('/examples/budget.tohi',t('Download budget.tohi','تنزيل budget.tohi'),'text-link')+code('npm i -g https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz\ntohi run budget.tohi\ntohi check --native budget.tohi\ntohi build budget.tohi\n./budget.run')
    guide+=p('Use Node.js 20+ and npm for the CLI. Run the final command on Linux x86-64. This numerical example compiles to a standalone program. The VM also supports dynamic lists, Unicode and closures. Use the browser for events and animation.','للطرفية تحتاج Node.js 20 أو أحدث وnpm. شغّل الأمر الأخير على لينكس x86-64. هذا المثال الحسابي يتحول لبرنامج مستقل. تدعم الآلة الافتراضية القوائم الديناميكية ونصوص Unicode والدوال التي تتذكر المتغيّرات. للأحداث والحركة استخدم المتصفح.')
    guide+=h('Next steps','جرّب مشاريع أكبر')+'<div class="row">'+''.join(link(path(k,ar),routes[k][ar],'btn alt') for k in ['libraries','tools','native','reference'])+'</div>'
    render('iraqi-arabic',ar,t('Learn TOHI#, an open-source programming language with human-readable Iraqi Arabic commands. Write a function, check a calculation and compile it for Linux.','تعلّم TOHI#، لغة برمجة باللهجة العراقية بأوامر قريبة من لغة البشر. اكتب دالة لحساب الميزانية واختبرها وشغّلها بملف مستقل على لينكس.'),guide)
    modules=h('Start with a bundled module','ابدأ بمكتبة جاهزة')+code(examples['library'])+play('library')
    modules+=p('The arabic module imports geometry and numbers. Its functions are written in TOHI# and run on both the VM and the Linux numerical backend.','تستورد المكتبة arabic مكتبتَي geometry وnumbers. دوالها مكتوبة بلغة TOHI# وتعمل على الآلة الافتراضية وفي البرامج العددية على لينكس.')
    modules+=code('tohi libraries\ntohi libraries numbers\ntohi init my-project\ncd my-project\ntohi test')
    modules+=h('Glass in TOHI DESIGN','الزجاج ضمن توهي ديزاين')+code('tohi init ui --design\ntohi build ui/prism.tohi -t html')+play('prism-ar' if ar else 'prism')
    modules+=h('Check dependencies and limit a run','تحقّق من المكتبات وقيّد التنفيذ')+code('tohi build main.tohi --locked --fast --json\ntohi run demo.tohi --bounded')+p('Locked builds verify imports in lib/ against tohi.lock.json. Bounded execution accepts one reviewed file with bundled libraries and caps time, instructions and output. Use OS isolation for untrusted code.','يتحقق البناء من المكتبات المستوردة داخل lib/ وفق ملف القفل. التشغيل المقيّد يحدّ الوقت والتعليمات وحجم المخرجات لملف واحد ومكتبات مدمجة. استعمل عزل نظام التشغيل للكود غير الموثوق.')
    modules+=h('TOHI PHYSICS + Liquid Glass','توهي فيزيكس والواجهات الزجاجية')+code('tohi init lab --physics\ntohi run lab\ntohi build lab/flux.tohi -t pwa')+play('flux-ar' if ar else 'flux')+link(GH+'/blob/main/docs/physics.md',t('Physics guide','دليل الفيزياء'),'btn alt')
    modules+=h('TOHI DESIGN','توهي ديزاين')+p('Use the web VM for controls and responsive layouts. Try the dashboard or run shortest-path calculations in the terminal.','استخدم محرك الويب لعناصر التحكم والتخطيطات المتجاوبة. جرّب لوحة التحكم أو احسب أقصر المسارات في الطرفية.')+play('design-ar' if ar else 'design')+code(examples['routing'])+play('routing')
    modules+=h('TOHI ANIMATION','TOHI ANIMATION')+p('Use keyframes, stagger and elastic motion with playback controls.','جرّب الإطارات المفتاحية والحركة المتتابعة والنابضية والتحكم بالسرعة.')+play('orbit-ar' if ar else 'orbit')
    modules+=h('Update one library','حدّث مكتبة واحدة')+code('tohi lib list\ntohi lib add design\ntohi lib verify\ntohi lib update ./downloads/design.tohi')+p('Import the local copy with USE "./lib/design.tohi". Keep tohi.lock.json with your sources. Updates reject local edits.','استورد النسخة المحلية بكتابة USE "./lib/design.tohi" واحتفظ بملف tohi.lock.json مع المشروع. يتوقف التحديث عند وجود تعديلات محلية.')
    for src in sorted((root/'compiler/lib').glob('*.tohi')):
        modules+='<details><summary dir="ltr">'+esc(src.name)+'</summary>'+code(src.read_text())+'</details>'
    modules+=h('Write your own library','اكتب مكتبتك الخاصة')+p('Save these two files together. Import paths are relative to the importing file and must stay inside the entry folder. A library can contain USE and top-level TEACH functions. Names are shared and each library loads once. Cycles and duplicate exports produce a diagnostic.','احفظ الملفين في المجلد نفسه. يبدأ المسار من الملف المستورِد ويبقى داخل مجلد البرنامج الرئيسي. تقبل المكتبات أوامر USE وتعريفات الدوال TEACH في المستوى الأعلى. تُحمّل كل مكتبة مرة واحدة، ويكشف المترجم الدوران وتكرار الأسماء.')
    modules+='<h3 dir="ltr">cost.tohi</h3>'+code('TEACH cost(price, count) = price * count')
    modules+='<h3 dir="ltr">main.tohi</h3>'+code('USE "./cost.tohi"\nSAY cost(7, 6)')
    modules+=h('Keep a test beside it','أضف اختبارًا بجانبه')+p('Save this as cost.test.tohi. Run tohi test in the same directory. The command runs trusted *.test.tohi files directly inside that directory. It exits with a nonzero status if any file fails.','احفظ هذا الملف باسم cost.test.tohi. شغّل tohi test في المجلد نفسه لتشغيل ملفات الاختبار الموثوقة التي تنتهي بـ .test.tohi فيه. تعني حالة الخروج غير الصفرية فشل اختبار أو تعذّر تشغيله.')
    modules+=code('USE "./cost.tohi"\nASSERT cost(7, 6) == 42, "total"\nتحقق cost(4, 0) == 0')
    modules+=code('tohi test\ntohi bundle main.tohi -o portable.tohi\ntohi run portable.tohi')
    modules+=p('Bundle inlines dependencies into one .tohi file for the Playground. Studio also accepts a selection of files from one folder.','يجمع bundle الاعتماديات في ملف .tohi واحد لساحة التجربة. يقبل الاستوديو أيضًا تحديد ملفات متعددة من مجلد واحد.')
    modules+=h('Functions that remember values','دوال تحتفظ بالقيم')+code(examples['functions'])+play('functions')
    modules+=p('On the bytecode VM a nested function keeps access to its enclosing variables. TRANSFORM, FILTER, FOLD, SOME and ALL take synchronous callbacks. The ?? operator evaluates the right side only for a missing value or null. GLENGTH and GSLICE respect Arabic marks and joined emoji.','تحتفظ الدالة الداخلية بمتغيّرات الدالة الحاوية في الآلة الافتراضية. تستعمل TRANSFORM وFILTER وFOLD وSOME وALL دوال متزامنة. يحسب العامل ?? الجانب الأيمن عند غياب القيمة أو كونها null فقط. تراعي GLENGTH وGSLICE التشكيل العربي والرموز المركبة.')
    render('libraries',ar,t('Import reusable TOHI# functions, write tests and share a self-contained .tohi program.','استورد دوال TOHI# قابلة لإعادة الاستخدام واكتب اختبارات وشارك برنامجًا بملف واحد.'),modules)
    ai=h('Install the skills','ثبّت المهارات')+p('Install the CLI first. In your project, choose a client below. Preview the changes before installing. The command preserves existing customizations and never edits global settings.','ثبّت أداة الطرفية أولًا، ثم اختَر مساعدك وشغّل الأوامر داخل مشروعك. يعرض الأمر الأول التغييرات قبل التثبيت. لا يغيّر المثبّت إعداداتك العامة ولا يستبدل ملفاتك المعدّلة.')
    ai+=link('/files/tohi-skills.zip',icon('download')+t('Download all skills','نزّل جميع المهارات'),'btn')+' '+link(path('downloads',ar),t('Get the CLI','تنزيل أداة الطرفية'),'text-link')
    ai+='<div class="clients">'
    for name,key,folder in [('Codex','codex','agents'),('Claude Code','claude','claude'),('GitHub Copilot','copilot','github'),('Cursor','cursor','cursor'),('Gemini CLI','gemini','gemini'),('OpenCode','opencode','opencode')]:
        ai+=f'<details><summary dir="ltr">{name} <small>.{folder}/skills/</small></summary>'+code('tohi skills install '+key+' --dry-run\ntohi skills install '+key)+'</details>'
    ai+='</div>'+p('Restart or reload the client if needed. Skill discovery depends on the client version and its trust settings. Each folder contains a SKILL.md, a short reference and a checked .tohi example.','أعد تحميل المساعد عند الحاجة. يعتمد اكتشاف المهارات على إصدار التطبيق وإعدادات الثقة. تضم كل مهارة ملف SKILL.md ومرجعًا مختصرًا ومثالًا مفحوصًا.')
    for name,en,arabic in [('tohi-programming','Write and test English, Arabic and Iraqi programs.','كتابة البرامج واختبارها بالصيغ الثلاث.'),('tohi-creative','Draw with Canvas and export static SVG artwork.','الرسم باللوحة وإخراج أعمال SVG ثابتة.'),('tohi-native','Check Linux x86-64 support and compare outputs.','التحقق من دعم Linux x86-64 ومقارنة النتائج.')]:
        ai+='<h3 dir="ltr">'+link(GH+'/tree/main/ai/skills/'+name,name)+'</h3>'+p(en,arabic)
    ai+=h('Connect the compiler with MCP','اربط المترجم عبر MCP')+p('The local stdio server accepts source text and optional in-memory library files. It never executes supplied programs or fetches dependencies. Only send code your client is allowed to process.','يقبل الخادم المحلي عبر stdio نص البرنامج ومكتبات تُرسل معه في الذاكرة. لا ينفّذ البرنامج ولا يحمّل اعتماديات خارجية. أرسل فقط الشيفرة المسموح لمساعدك بمعالجتها.')
    ai+=link(path('systems',ar),t('Systems guide','دليل الأنظمة'),'text-link')+' · '+link('/systems/targets.json','targets.json','text-link')
    ai+=code('tohi_matrix\ntohi_build_check\ntohi_check\ntohi_format\ntohi_native_check\ntohi_bytecode\ntohi_reference')
    ai+=p('In VS Code 1.101+ with MCP support, enable tohi.mcp.enabled in user settings with the TOHI# VSIX. Alternatively merge the following entry into .vscode/mcp.json if the CLI is on PATH. Choose one setup.','مع إضافة TOHI# في إصدارات VS Code الحديثة، فعّل tohi.mcp.enabled في إعدادات المستخدم. أو أضف المقطع التالي إلى .vscode/mcp.json إذا كانت أداة الطرفية ضمن PATH. اختر طريقة واحدة.')
    ai+=code((root/'ai/clients/vscode.json').read_text())+link(GH+'/tree/main/ai/clients',t('Client configuration examples','أمثلة الإعداد للمساعدين')+' ↗','text-link')
    render('ai',ar,t('Use TOHI# with developer assistants. Install three project skills or connect a read-only MCP server to the real compiler.','استخدم TOHI# مع مساعدي البرمجة. ثبّت ثلاث مهارات للمشروع أو اربط خادم MCP للقراءة فقط بالمترجم الفعلي.'),ai)
