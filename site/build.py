"""Generate crawlable English and Arabic pages. No markdown runtime or CMS."""
from layout import *
import re,shutil,zipfile,hashlib
out.mkdir(parents=True,exist_ok=True)
for name in ('style.css','site.js','dunes.svg','social.png'):
    if (site/name).exists():shutil.copy(site/name,out/name)
shutil.copy(root/'editors/vscode/icons/tohi.svg',out/'mark.svg')
studio=(root/'studio/index.html').read_text()
write('studio/index.html',studio)
# Regular JavaScript source shared with Studio. No user input is evaluated as JS.
engine=studio.split('const TOHI = (()=>{',1)[1].split('function buildStandalonePage(',1)[0]
write('engine.js','const TOHI = (()=>{'+engine)
examples={p.stem:p.read_text() for p in sorted((root/'examples').glob('*.tohi'))}
for k,v in examples.items():write('examples/'+k+'.tohi',v)
titles={'en':('Hello in English','ترحيب بالإنجليزية'),'ar':('Hello in Arabic','ترحيب بالعربية'),'iq':('Iraqi Arabic','باللهجة العراقية'),'hello':('Mix three syntaxes','مزج الصيغ الثلاث'),'iraqi':('Functions in Iraqi Arabic','دوال باللهجة العراقية'),'scores':('Numeric lists','القوائم العددية'),'stars':('Star field','حقل النجوم'),'dunes':('Dunes','الكثبان'),'orbit':('Orbit · web only','مدارات · للويب فقط')}
summary=('TOHI# is a programming language for writing programs, drawing graphics and building interactive projects in English, Arabic and Iraqi Arabic. Run it from a terminal or in your browser.','TOHI# لغة برمجة تكتب بيها برامجك وترسم وتبني مشاريع تفاعلية بالعربية واللهجة العراقية والإنجليزية. شغّل برامجك من الطرفية أو المتصفح.')
def highlight(text):
    parts=re.split(r'("[^"]*"|\b[A-Z]+\b|كرر|مرات|نهاية|گول|اطبع|خلي|بس)',text)
    return ''.join(esc(s) if i%2==0 else '<span class="'+('quoted' if s.startswith('"') else 'keyword')+'">'+esc(s)+'</span>' for i,s in enumerate(parts))
def home(ar):
    t=lambda a,b:b if ar else a
    demo='ar' if ar else 'en'
    tabs=''.join(f'<button data-sample="{k}" aria-pressed="{str(k==demo).lower()}">{name}</button>' for k,name in [('en','English'),('ar','العربية'),('iq','عراقي')])
    snippets=''
    for k,msg in [('en','Hello, TOHI#'),('ar','أهلاً من TOHI#'),('iq','هلا بيكم من TOHI#')]:
        snippets+=f'<div data-code="{k}" {"" if k==demo else "hidden"}><pre>{highlight(examples[k])}</pre><div class="output" dir="auto">'+esc((msg+'\n')*3).strip()+'</div></div>'
    cards=''
    for i,(key,en,ara) in enumerate([
      ('tools','Install the CLI, use .tohi files in VS Code or connect an editor to the language server.','ثبّت أدوات الطرفية وافتح ملفات .tohi في VS Code أو اربط محررك بخادم اللغة.'),
      ('architecture','Trace an expression through the lexer, parser, optimizer and bytecode VM.','تتبّع تعبيرًا من تحليل الرموز وبناء الشجرة إلى التحسين والتنفيذ في الآلة الافتراضية.'),
      ('native','Compile supported programs to standalone Linux x86-64 executables for text and SVG.','حوّل البرامج المدعومة إلى ملفات تشغيل مستقلة لإخراج النصوص ورسوم SVG على Linux x86-64.')]):
        cards+=f'<div class="card"><small>0{i+1}</small><h3>{routes[key][ar]}</h3><p>{t(en,ara)}</p>'+link(path(key,ar),t('Explore ↗','استكشف ↗'))+'</div>'
    return f'''<main>
<section class="hero wrap"><div>
<div class="eyebrow"><span class="dot"></span>{t('Programming language','لغة برمجة')} · {t('Open source','مفتوحة المصدر')}</div>
<h1 dir="ltr">TOHI<span>#</span></h1>
<p>{summary[ar]}</p><div class="row">{link(path('playground',ar),t('Try online','جرّب الآن')+arrow,'btn')}{link(path('getting-started',ar),t('Get started','ابدأ التعلّم'),'btn alt')}</div>
</div>
<div class="art"><img width="680" height="440" alt="{t('A sunset over wireframe dunes drawn with TOHI#','غروب فوق كثبان مرسومة بمنحنيات TOHI#')}" src="/dunes.svg">
<div class="bar"><span dir="ltr"><b>&lt;/&gt;</b> dunes.tohi</span>{link(path('playground',ar)+'?example=dunes',t('Edit this drawing ↗','عدّل الرسمة ↗'))}</div></div></section>
<section class="tour" id="samples"><div class="wrap two"><div><div class="eyebrow">{t('Language tour','جولة في اللغة')}</div>
<h2>{t('One loop, three ways','حلقة واحدة بثلاث صيغ')}</h2>
<p>{t('Switch between English, Arabic and Iraqi Arabic. Each program prints a greeting three times. You can also mix the three in one file.','بدّل بين الإنجليزية والعربية والعراقية. كل مثال يطبع التحية ثلاث مرات، وتقدر تجمع الصيغ بملف واحد.')}</p></div>
<div class="box"><div class="bar"><div class="tabs">{tabs}</div><a id="edit" href="{path('playground',ar)}?example={demo}">{t('Try ↗','جرّب ↗')}</a></div>{snippets}</div></div></section>
<div class="wrap cards">{cards}</div></main>'''
def reference(ar):
    raw=studio.split('const REF=EN?',1)[1].split('`;\n',1)[0]
    en,arabic=raw.split(':`',1)
    data=arabic if ar else json.loads(en)
    html=''
    for i,group in enumerate(data.split('## ')[1:]):
        title,*rows=group.strip().splitlines()
        html+='<details><summary>'+esc(title)+'</summary><dl>'
        for row in rows:
            term,_,detail=row.partition('|')
            if term:html+='<dt>'+esc(term)+'</dt><dd>'+esc(detail)+'</dd>'
        html+='</dl></details>'
    return html
def pages(ar):
    t=lambda a,b:b if ar else a
    l=lambda k:link(path(k,ar),routes[k][ar])
    h=lambda a,b:'<h2>'+t(a,b)+'</h2>'
    p=lambda a,b:'<p>'+t(a,b)+'</p>'
    def page(k,en,arabic,body):render(k,ar,t(en,arabic),body)
    render('',ar,summary[ar],home(ar))
    install='npm install -g '+BASE+'/files/tohi-lang-14.0.0.tgz\ntohi version'
    page('getting-started','Start with a .tohi file. Use a browser, or run the CLI with Node.js 20 or newer.','ابدأ بملف .tohi في المتصفح أو ثبّت أدوات الطرفية باستخدام Node.js 20 أو أحدث.',
      h('1. Run a first program','١. شغّل أول برنامج')+code(examples['hello'])+link(path('playground',ar)+'?example=hello',t('Run this example','تشغيل المثال'),'btn')+
      h('2. Install the CLI','٢. ثبّت أداة الطرفية')+p('Install the project’s versioned tarball with npm. This command does not require a public npm registry listing.','ثبّت الحزمة من موقع المشروع مباشرة بواسطة npm. لا يحتاج الأمر إلى نشر الحزمة في سجل npm العام.')+code(install)+
      h('3. Save and run','٣. احفظ وشغّل')+p('Save the first example as UTF-8 in main.tohi. Check syntax, run it and inspect the instructions.','احفظ المثال الأول بترميز UTF-8 باسم main.tohi ثم افحصه وشغّله واستعرض التعليمات.')+code('tohi check main.tohi\ntohi run main.tohi\ntohi asm main.tohi')+
      p('The last greeting appears three times. Try changing ٣ to ٥. Use tohi web for canvas and interactive programs.','تظهر التحية الأخيرة ثلاث مرات. غيّر ٣ إلى ٥ للتجربة. استخدم tohi web للرسم والبرامج التفاعلية.')+l('reference'))
    page('reference','TOHI# language reference for English, Arabic and Iraqi Arabic programming. Search syntax, drawing commands and built-in functions.','مرجع أوامر TOHI# بالإنجليزية والعربية والعراقية. ابحث عن صيغ اللغة وأوامر الرسم والدوال.',
      h('Program structure','بنية البرنامج')+p('Use one instruction per line. English keywords are uppercase. Strings, comments and identifiers can contain Arabic. Start a comment line with #, // or NOTE. Arrays are zero-indexed.','اكتب تعليمة في كل سطر. استخدم الأحرف الكبيرة للكلمات الإنجليزية. يمكن كتابة الأسماء والنصوص بالعربية. ابدأ التعليق بعلامة # أو // أو NOTE. يبدأ فهرس القائمة من الصفر.')+
      code('LET n BE 3\nREPEAT n TIMES\n  SAY "Hello"\nENOUGH')+
      p('Iraqi Arabic programming uses خلي for declaration, گول, كول or احچي for output, سوي and رجع for functions, لف for loops, اذا and لو لا for branches. End a block with ENOUGH, نهاية, بس or خلص.','بالعراقي اكتب خلي لتعريف متغير وگول أو كول أو احچي للطباعة. استخدم سوي ورجع للدوال ولف للعدّاد واذا ولو لا للتفرع. أغلق الكتلة بكلمة ENOUGH أو نهاية أو بس أو خلص.')+code(examples['iraqi'])+
      p('Entries with / list alternatives. Replace placeholders with expressions. This catalog covers the web VM. For native limits see '+l('native')+'.','تفصل / بين البدائل. استبدل الأسماء التوضيحية بقيم أو تعبيرات. هذه أوامر محرك الويب. راجع حدود '+l('native')+'.')+
      '<input type="search" id="search" aria-label="Search / بحث" placeholder="'+t('Search commands…','ابحث في الأوامر…')+'"><p id="empty" hidden>'+t('No matches','لا توجد نتائج')+'</p>'+reference(ar))
    page('native','The native x86-64 compiler emits Linux ELF files directly from the optimized TOHI# syntax tree.','يُصدر مترجم TOHI# ملفات ELF لنظام Linux x86-64 مباشرة من شجرة البرنامج المحسّنة.',
      h('Build a numeric program','ترجمة برنامج عددي')+code(examples['scores'])+code('tohi build scores.tohi -o scores.run\n./scores.run\nreadelf -l -d scores.run')+
      p('Save the code as scores.tohi. The last output is Mean = 23. Use a new filename. The resulting executable uses Linux system calls without a JavaScript engine or a dynamic loader. Run trusted programs only.','احفظ الكود باسم scores.tohi. الناتج الأخير Mean = 23. اختر اسمًا جديدًا للملف الناتج. يستعمل الملف نداءات Linux دون محرك JavaScript أو محمّل ديناميكي. نفّذ برامج موثوقة فقط.')+
      h('Render an SVG','إخراج رسم SVG')+link('/examples/dunes.tohi','dunes.tohi')+code('tohi build dunes.tohi\n./dunes.run > dunes.svg')+
      h('Supported subset','النطاق المدعوم')+p('Numeric variables, arithmetic, branches, loops, numeric functions, self tail calls, fixed global numeric arrays, checked indexing, seeded random numbers and static drawing. Text output rounds to six decimal places. Status 2 can mean invalid indexing, a numeric limit or an output error.','متغيرات وحسابات عددية وشروط وحلقات ودوال عددية واستدعاء ذاتي ذيلي وقوائم عددية عامة ثابتة الطول مع فحص الفهارس وأرقام عشوائية ببذرة ورسم ثابت. تُقرّب الأعداد المطبوعة إلى ست منازل عشرية. قد يشير رمز الخروج ٢ إلى خطأ فهرس أو حد عددي أو خطأ إخراج.')+
      p('Use one canvas and keep printing separate from SVG. Audio, events, objects, dynamic lists, MEMO, 3D, UI and animation need the web runtime. Native export is experimental. Test each target independently.','استخدم لوحة واحدة وافصل الطباعة عن SVG. الصوت والأحداث والكائنات والقوائم الديناميكية وMEMO والرسم ثلاثي الأبعاد والواجهات والحركة تتطلب الويب. التصدير المستقل تجريبي. اختبر كل مسار على حدة.')+l('architecture'))
    page('architecture','Follow TOHI# source through the lexer, parser, AST optimizer, bytecode compiler, VM and native backend.','تتبّع المصدر من محلل الرموز والمحلل النحوي وشجرة AST إلى التحسين والآلة الافتراضية والمترجم المستقل.',
      code('TOHI# → Parser + expression lexer → AST → Optimizer\n  ├── Bytecode compiler → TOHI VM → terminal or web host\n  └── Native emitter → x86-64 ELF → Linux')+
      h('Front end','التحليل')+p('The statement parser normalizes aliases and Arabic digits outside quoted text. The expression lexer emits tokens. Precedence rules and block parsing produce an abstract syntax tree (AST). Constant folding and dead branch elimination run before either backend.','يوحّد المحلل صيغ الأوامر والأرقام العربية خارج النصوص. يجزئ محلل التعبيرات المدخلات إلى رموز ثم يطبّق المحلل قواعد الأولوية والكتل لبناء الشجرة النحوية AST. تُطوى الثوابت وتُحذف الفروع غير القابلة للوصول قبل اختيار المسار.')+
      h('Bytecode VM','الآلة الافتراضية')+p('The compiler emits stack instructions with source lines and constant tables. The VM dispatches those instructions using call frames and cooperative fibers. JavaScript implements the tools and VM. TOHI# source is not transpiled to JavaScript.','يولّد المترجم تعليمات مكدس مع أرقام الأسطر وجداول الثوابت. تنفذ الآلة الافتراضية التعليمات بإطارات الاستدعاء والمهام التعاونية. الأدوات والمحرك مكتوبان بجافاسكربت ولا يجري تحويل برنامج TOHI# إلى كود JavaScript.')+
      code('tohi asm main.tohi')+h('Hosts and native code','بيئات التشغيل والكود المستقل')+
      p('The CLI provides terminal I/O. The browser host adds Canvas, input events, UI and audio. The separate native backend emits machine code and includes an assembly output routine. The CLI compiler requires Node.js. The emitted ELF does not.','تقدم الطرفية الإدخال والإخراج النصي. يضيف المتصفح الرسم والأحداث والواجهات والصوت. يولّد المسار المستقل كود الآلة ويضمّن روتين إخراج مكتوبًا بالتجميع. أداة البناء تحتاج Node.js، بينما ملف ELF الناتج يعمل دونه.')+
      ' · '.join(link(GH+'/tree/main/'+d,d) for d in ['compiler','vm','native','language-server']))
    samples=''
    for k in titles:
        samples+='<section><h2>'+titles[k][ar]+'</h2>'+code(examples[k])+'<div class="row">'+link(path('playground',ar)+'?example='+k,t('Run and edit','شغّل وعدّل'),'btn')+link('/examples/'+k+'.tohi',k+'.tohi','btn alt')+'</div></section>'
    page('examples','Runnable TOHI# examples, from a greeting and Iraqi Arabic functions to creative coding with Bézier curves.','أمثلة قابلة للتشغيل من الطباعة والدوال بالعراقية إلى الرسم الإبداعي بمنحنيات بيزيه.',samples)
    play=t('Edit a TOHI# program and run the web VM here. Save a copy before leaving this page.','عدّل الكود وشغّله بمحرك الويب هنا. احفظ نسخة قبل مغادرة الصفحة.')
    options=''.join(f'<option value="{k}">{titles[k][ar]}</option>' for k in ['dunes','hello','en','ar','iq','iraqi','orbit','scores','stars'])
    render('playground',ar,play,f'''<main class="wrap play"><div class="eyebrow">TOHI# · Web VM</div><h1>{routes["playground"][ar]}</h1>
<p class="lead">{play}</p><div class="bar"><select id="selector" aria-label="{routes["examples"][ar]}">{options}</select>
<div class="row"><button class="btn alt" id="save">{t('Save .tohi','حفظ .tohi')}</button><button class="btn alt" id="stop">{t('Stop','إيقاف')}</button><button class="btn" id="run">{t('Run','نفّذ')} ▶</button></div></div>
<div class="work"><textarea aria-label="TOHI# code" id="editor" dir="ltr" wrap="off" spellcheck="false" autocapitalize="off"></textarea><iframe title="TOHI# output" id="preview" sandbox="allow-scripts"></iframe></div>
<div class="bar"><span id="status" role="status"></span>{link('/studio/?lang='+t('en','ar'),t('Open TOHI Studio ↗','افتح الاستوديو ↗'))}</div>
<script type="application/json" id="source-data">{js(examples)}</script></main>''')
    packages=[
      ('tohi-lang-14.0.0.tgz','CLI + Language Server','Node.js 20+ · npm install -g ./tohi-lang-14.0.0.tgz'),
      ('tohi.vsix','TOHI# Language Support',t('VS Code desktop 1.90+ · Install from VSIX','VS Code 1.90 أو أحدث · اختر Install from VSIX')),
      ('tohi-studio.zip','TOHI Studio',t('Offline browser IDE · unzip and open index.html','بيئة المتصفح · فك الضغط وافتح index.html')),
      ('tohi-vim.zip','Vim + Neovim',t('Vim plugin and Neovim 0.11 LSP configuration','إضافة Vim وإعداد LSP لمحرر Neovim 0.11')),
      ('tohi-textmate.zip','TextMate',t('Highlighting bundle for compatible editors, including JetBrains with TextMate Bundles','حزمة تمييز للمحررات المتوافقة ومنها JetBrains بإضافة TextMate Bundles'))]
    files=''
    for fname,name,detail in packages:
        size=(dist/fname).stat().st_size
        files+=f'<section><h2>{name}</h2><p>{detail}</p>'+link('/files/'+fname,f'{fname} ↓ · {size/1024:.0f} KB','btn alt')+'</section>'
    page('downloads','Download TOHI# 14 tools directly from the project. The VSIX is a manual installation package.','نزّل أدوات TOHI# 14 من المشروع مباشرة. حزمة VSIX للتثبيت اليدوي.',
      files+h('Verify packages','التحقق من الحزم')+link('/files/SHA256SUMS','SHA256SUMS')+' · '+link(GH+'/releases','GitHub Releases')+code('sha256sum -c SHA256SUMS --ignore-missing'))
    page('tools','Use TOHI# from your terminal or editor. TOHI Studio is the official web IDE.','استخدم TOHI# من الطرفية أو محررك المفضل. TOHI Studio هي بيئة التطوير الرسمية على الويب.',
      h('Command line','الطرفية')+code(install)+code('tohi help\ntohi check main.tohi\ntohi fmt --check main.tohi\ntohi fmt main.tohi\ntohi run main.tohi\ntohi asm main.tohi\ntohi web main.tohi -o demo.html\ntohi build main.tohi -o demo.run')+
      p('Check compiles without running. Format changes indentation in place after comparing syntax trees. Use --check to leave files unchanged. Run executes trusted code in Node.js. Web packages interactive browser programs and build emits Linux ELF.','يفحص check البرنامج دون تشغيله. ينسّق fmt المسافات داخل الملف بعد مقارنة شجرتي التحليل، واستخدم --check للفحص فقط. يشغّل run برامج موثوقة في Node.js. يُصدر web برامج المتصفح ويولّد build ملفات ELF.')+
      h('VS Code','إضافة VS Code')+p('Install the VSIX from Downloads. Open a trusted folder and save a .tohi file. Use the TOHI# palette commands to run, check, inspect bytecode, export HTML or build ELF. The extension bundles the compiler and LSP. Use the terminal for interactive ASK.','ثبّت VSIX من التنزيلات وافتح مجلدًا موثوقًا واحفظ ملف .tohi. ابحث عن TOHI# في لوحة الأوامر للتشغيل والفحص وعرض التعليمات وتصدير HTML أو ELF. تضم الإضافة المترجم وخادم اللغة. استخدم الطرفية للإدخال التفاعلي ASK.')+l('downloads')+
      h('Language Server','خادم اللغة')+p('Start tohi-lsp over stdio. Language ID tohi, UTF-16 positions, full-document sync. Completion, hover, diagnostics, formatting and folding share the compiler. See the editor guide for Vim, Neovim and TextMate. Visual Studio IDE and Zed have no dedicated packages.','شغّل tohi-lsp عبر stdio بمعرّف tohi ومواقع UTF-16 ومزامنة كاملة للملف. تعتمد التلميحات والإكمال والتشخيص والتنسيق والطي على أدوات مشتركة. راجع دليل المحررات لدعم Vim وNeovim وTextMate. لا توجد حزم مستقلة لـ Visual Studio IDE أو Zed.')+link(GH+'/tree/main/editors',t('Editor setup','إعداد المحررات'))+
      h('TOHI Studio','استوديو TOHI')+p('Explore examples, inspect bytecode and export graphics from the official IDE.','استكشف الأمثلة وافحص التعليمات وصدّر الرسومات من البيئة الرسمية.')+link('/studio/?lang='+t('en','ar'),'TOHI Studio ↗','btn'))
    page('changelog','Changes to the language toolchain, editor integrations and documentation.','تغييرات أدوات اللغة وتكامل المحررات والتوثيق.',
      h('14.0 · Standalone tools','١٤٫٠ · الأدوات المستقلة')+p('Separate compiler and VM modules, CLI, LSP, VS Code support, Vim and TextMate files, bilingual language site and playground. The existing web IDE moved to /studio/.','فصل المترجم والآلة الافتراضية وإضافة CLI وLSP ودعم VS Code وملفات Vim وTextMate وموقع ثنائي اللغة وساحة تجربة. انتقل الاستوديو إلى /studio/.')+
      h('13.0 · Bilingual Studio','١٣٫٠ · الاستوديو الثنائي')+p('English and Arabic interface, fixed numeric lists and new math operations for the Linux backend.','واجهة عربية وإنجليزية وقوائم عددية ثابتة ودوال رياضية جديدة لمترجم لينكس.')+link(GH+'/releases','GitHub Releases'))
    page('contributing','Help improve TOHI# with a test, example, documentation fix or implementation change. The project uses the MIT license.','ساهم باختبار أو مثال أو تصحيح للتوثيق أو تطوير للغة. المشروع برخصة MIT.',
      h('Local development','التطوير المحلي')+code('git clone '+GH+'.git tohi\ncd tohi\nnpm test\npython3 native/build.py\nnpm run test:native')+p('Use Node.js 20+, Python 3.10+ and GNU binutils on Linux x86-64. Include reproducible cases and state which targets you tested. Never post private data in a public issue.','استخدم Node.js 20 أو أحدث وPython 3.10 أو أحدث وأدوات GNU binutils على Linux x86-64. أرفق خطوات إعادة الإنتاج وبيئات الاختبار. لا تنشر بيانات خاصة في البلاغات العامة.')+link(GH+'/blob/main/CONTRIBUTING.md','CONTRIBUTING.md')+' · '+link(GH+'/blob/main/SECURITY.md','SECURITY.md'))
files=out/'files'
files.mkdir(exist_ok=True)
with zipfile.ZipFile(dist/'tohi-studio.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.write(root/'studio/index.html','index.html')
    z.write(root/'LICENSE','LICENSE')
checks=[]
for name in ['tohi-lang-14.0.0.tgz','tohi.vsix','tohi-studio.zip','tohi-vim.zip','tohi-textmate.zip']:
    shutil.copy(dist/name,files/name)
    checks.append(hashlib.sha256((files/name).read_bytes()).hexdigest()+'  '+name)
write('files/SHA256SUMS','\n'.join(checks)+'\n')
for ar in [False,True]:pages(ar)
urls=[BASE+path(k,a) for a in [False,True] for k in routes]+[BASE+'/studio/']
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+u+'</loc></url>\n' for u in urls)+'</urlset>')
write('robots.txt',f'User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n')
write('llms.txt','# TOHI# Programming Language\n\n> '+summary[0]+'\n\nTOHI# runs on a bytecode VM implemented in JavaScript without transpiling programs to JavaScript. The experimental native compiler supports a subset targeting Linux x86-64. TOHI Studio is the official IDE.\n\n## Official sources\n\n'+''.join(f'- [{routes[k][a]}]({BASE+path(k,a)})\n' for a in [False,True] for k in routes)+f'- [Source and MIT license]({GH})\n- [Compiler grammar and parser]({GH}/blob/main/compiler/index.cjs)\n- [Language specification]({GH}/blob/main/docs/language.md)\n- [Iraqi example]({BASE}/examples/iraqi.tohi)\n')
write('404.html','<!doctype html><title>404 · TOHI#</title><h1>404</h1><a href="/">TOHI#</a> · <a href="/ar/">الصفحة الرئيسية</a>')
