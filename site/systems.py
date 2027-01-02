"""Build the published demo, downloadable binaries and machine-readable evidence."""
from layout import *
import subprocess as sp
import tempfile,shutil,zipfile,hashlib

def build_systems():
    assets=root/'examples/systems'
    for n in ['monitor','dashboard']:
        shutil.copy(root/'docs'/(n+'.png'),out/(n+'.png'))
    for n in ['monitor','dispatch']:
        write('examples/'+n+'.tohi',(assets/(n+'.tohi')).read_text())
    cli=['node',str(root/'cli/tohi.cjs')]
    src=assets/'monitor.tohi'
    with tempfile.TemporaryDirectory() as temp:
        d=Path(temp)
        for target,file in [('kernel','monitor.elf'),('kernel64','monitor.x64.elf'),('wasm','monitor.wasm'),('console','console.html'),('wasm-app','monitor.html')]:
            args=['--template',assets/'dashboard.html.in'] if target=='wasm-app' else []
            sp.run([*cli,'build',src,'-t',target,*args,'-o',d/file],check=True,stdout=sp.DEVNULL)
        for name,page in [('monitor','monitor'),('console','console')]:
            write(page+'/index.html',(d/(name+'.html')).read_text())
        for name in ['monitor.tohi','dispatch.tohi','dashboard.html.in']:
            shutil.copy(assets/name,d/name)
        for name in ['systems.md','monitor.png']:shutil.copy(root/'docs'/name,d/name)
        shutil.copy(root/'LICENSE',d/'LICENSE')
        matrix=json.loads(sp.check_output([*cli,'matrix',src,'--json']))
        matrix['source']=BASE+'/examples/monitor.tohi'
        matrix['notes']='Compile-only checks. The separate Linux binary64 backend does not implement RAM_WRITE. See /systems/ for emulator checks.'
        matrix['artifacts']={n:{'bytes':(d/n).stat().st_size,'sha256':hashlib.sha256((d/n).read_bytes()).hexdigest()} for n in ['monitor.elf','monitor.x64.elf','monitor.wasm']}
        write('systems/targets.json',js(matrix))
        (d/'targets.json').write_text(js(matrix))
        with zipfile.ZipFile(out/'files/TOHI-21-Systems.zip','w') as z:
            for f in sorted(d.iterdir()):
                z.writestr(zipfile.ZipInfo(f.name),f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    write('llms-full.txt',(out/'llms.txt').read_text()+'\n\n'+(root/'docs/systems.md').read_text()+'\n\n'+(root/'docs/language.md').read_text()+'\n\n'+src.read_text())

def systems_page(ar):
    t=lambda en,ara:ara if ar else en
    h=lambda a,b:'<h2>'+t(a,b)+'</h2>'
    p=lambda a,b:'<p>'+t(a,b)+'</p>'
    suffix='?lang=ar' if ar else ''
    description=t('Build an experimental x86-64 kernel, a WebAssembly module and an interactive application from the same TOHI# program.','ابنِ نواة تجريبية بمعمارية x86-64 ووحدة WebAssembly وتطبيقاً تفاعلياً من برنامج TOHI# واحد.')
    body='<div class="row">'+link('/monitor/'+suffix,t('Run system monitor','شغّل مراقب النظام'),'btn')+link('/console/'+suffix,t('Open WASM terminal','طرفية WebAssembly'),'btn alt')+'</div>'
    body+=p('The browser runs the scheduler in WebAssembly. Boot the included ELF in QEMU to exercise the kernel, PS/2 keyboard, VGA memory and serial driver.','يشغّل المتصفح المجدول عبر WebAssembly. أقلع ملف ELF بالمحاكي QEMU لتجربة النواة ولوحة مفاتيح PS/2 وذاكرة VGA والمنفذ التسلسلي.')
    body+=link('/files/TOHI-21-Systems.zip',t('Download the system kit','نزّل حزمة الأنظمة'),'text-link')+' · '+link('/examples/monitor.tohi','monitor.tohi','text-link')+' · '+link('/systems/targets.json','targets.json','text-link')
    body+=h('One queue, three workers','طابور واحد وثلاث مهام')+p('Step through 36 dispatches or run them all. Each worker processes 96 simulated readings. The signal filter ends at 113, the threshold counter at 24 and the rolling sum at 3792. All three allocated blocks return to the pool. Download the state as JSON.','نفّذ ٣٦ دورة خطوة بخطوة أو دفعة واحدة. تعالج كل مهمة ٩٦ قراءة محاكاة. قيمة المرشّح النهائية ١١٣، وعدد القراءات التي بلغت العتبة ٢٤، والمجموع المتحرّك ٣٧٩٢. تعود الكتل الثلاث إلى الذاكرة المتاحة. نزّل الحالة بصيغة JSON.')
    body+='<img width="720" height="400" src="/monitor.png" style="width:100%;height:auto;border-radius:22px" alt="'+t('Actual QEMU VGA capture','شاشة النواة الفعلية من QEMU')+'">'
    body+=h('Build with TOHI# 21','البناء باستخدام توهي ٢١')+code('tohi init lab --systems\ncd lab\ntohi matrix main.tohi --json\ntohi build main.tohi -t wasm-app --template dashboard.html.in\ntohi build main.tohi -t console\ntohi build main.tohi -t kernel64\nqemu-system-x86_64 -cpu max -m 32M -nic none -kernel main.x64.elf')
    body+=p('Use Space for one dispatch, B for six, Enter to finish and R to reset. The Multiboot v1 loader enters in 32-bit mode and switches to 64-bit execution. The i32 program uses read-only code and a non-executable stack on this target.','المسافة تنفّذ دورة واحدة، وB ست دورات، وEnter يكمل العمل، وR يعيد الضبط. يبدأ محمّل Multiboot بنمط ٣٢ بت وينتقل إلى تنفيذ ٦٤ بت. الحسابات بأعداد i32. يحمي هذا الهدف صفحات الكود من الكتابة والمكدس من التنفيذ.')
    body+=h('What the tests cover','شنو أثبتت الاختبارات؟')+p('Seven frames on each kernel in QEMU matched 28,000 VGA cells against WebAssembly. Tests also compare serial output and execute linked x86-64, AArch64 and RV64 examples. ARM and RISC-V are assembly targets tested in user emulation.','طابقنا ٢٨ ألف خلية شاشة مع WebAssembly عبر سبعة إطارات لكل نواة في QEMU. اختبرنا خرج المنفذ التسلسلي وشغّلنا أمثلة x86-64 وARM64 وRISC-V 64. الهدفان الأخيران يولّدان تجميعاً اختبرناه بمحاكاة برامج المستخدم.')
    body+=p('The scheduler is cooperative. The kernel has no user processes, filesystems, preemption or general-purpose drivers. The default Linux compiler uses a different numeric subset.','الجدولة تعاونية. لا تتضمن النواة عمليات مستخدم أو نظام ملفات أو جدولة استباقية أو تعريفات عامة. يستخدم مترجم لينكس الافتراضي مجموعة عددية مختلفة.')
    body+=link(GH+'/blob/main/docs/systems.md',t('Systems API and limits','الدوال والحدود'),'text-link')+' · '+link(GH+'/blob/main/tests/boot21.py',t('Boot test source','كود اختبار الإقلاع'),'text-link')
    render('systems',ar,description,body)
