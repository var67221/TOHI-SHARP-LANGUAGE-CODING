# TOHI#

[TOHI#](https://tohi-xs-code.pages.dev/) · [Programming in Iraqi Arabic](https://tohi-xs-code.pages.dev/iraqi-arabic/) · [لغة برمجة باللهجة العراقية](https://tohi-xs-code.pages.dev/ar/iraqi-arabic/)

**TOHI# لغة برمجة مفتوحة المصدر** تقدر تكتب بيها بالإنجليزية والعربية واللهجة العراقية بنفس الملف. تستخدمها للحسابات والرسم والبرامج التفاعلية. [جرّبها من المتصفح](https://tohi-xs-code.pages.dev/ar/playground/) أو اشتغل من الطرفية ومحررك المفضل. [TOHI Studio](https://tohi-xs-code.pages.dev/studio/?lang=ar) بيئة التطوير الرسمية للغة.

## أول برنامج

احفظ هذا النص بترميز UTF-8 في ملف `hello.tohi`. النتيجة 2 ثم 4 ثم 6 بأسطر منفصلة.

```text
سوي ضعف(س)
  رجع س × ٢
بس
لف i من ١ الى ٣
  گول ضعف(i)
بس
```

تقدر تبدّل `سوي` بكلمة `دالة` أو `TEACH`، و`گول` بكلمة `اطبع` أو `SAY`، وتغلق الكتلة باستعمال `نهاية` أو `ENOUGH`.

## تثبيت الأدوات

[تحميل حزمة الطرفية للتثبيت بدون إنترنت](https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz)

ثبّت Node.js 20 أو أحدث مع npm، ثم نفّذ الأوامر من مجلد الملف.

```sh
npm i -g https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz
tohi version
tohi check hello.tohi
tohi run hello.tohi
```

## مشروع فيه أكثر من ملف

```sh
tohi init first
cd first
tohi test
tohi run main.tohi
```

ينشئ الأمر ثلاثة ملفات. يحوي `math.tohi` دالة، يستوردها `main.tohi` ويطبع 42، ويتحقق `math.test.tohi` من نتيجتها. يقرأ `tohi test` ملفات الاختبارات المباشرة في المجلد وينفّذها، فراجع المصدر قبل التشغيل.

جرّب المثال التالي بملف مستقل. الناتج 49 و75. أمر `جيب` يستورد المكتبة المضمّنة، وتعمل كذلك `استعمل` و`استخدم` و`USE`.

```text
جيب "arabic"
خلي طول = ٧
تأكد مربع(طول) == ٤٩، "راجع الحساب"
گول مربع(طول)
اطبع نسبة(٣، ٤)
```

ابدأ بالاستيرادات قبل باقي الأوامر. استخدم `جيب "./math.tohi"` لقراءة مكتبة محلية تحتوي استيرادات وتعريفات دوال. لعرض كل المكتبات المضمّنة نفّذ `tohi libraries`. ولتجميع ملفات المشروع في ملف نصّي واحد استخدم `tohi bundle main.tohi`.

## التشغيل والرسم

- `tohi run` يشغّل النص والحسابات، و`tohi asm` يعرض تعليمات الآلة الافتراضية، و`tohi fmt` ينسّق المسافات مع التحقق من ثبات شجرة البرنامج.
- `tohi web` يصدّر ملف HTML للرسم والتفاعل. يحتوي الملف على محرك التشغيل. تحتاج مشاهد Three.js إلى اتصال بالإنترنت.
- `tohi check --native main.tohi` يفحص توافق البرنامج مع المترجم الأصلي في الذاكرة. `tohi build main.tohi` ينتج ملف ELF يعمل على Linux x86-64 دون Node.js. إذا كان البرنامج يرسم، احفظ النتيجة عبر `./main.run > art.svg`.
- المحلّل والمترجم والآلة الافتراضية مكتوبة بجافاسكربت. يحوّل المترجم برنامج TOHI# إلى تعليمات الآلة الافتراضية أو تعليمات المعالج مباشرة. لا يترجم البرنامج إلى JavaScript.
- يدعم المترجم الأصلي قسمًا من اللغة. استخدم محرك الويب للحركة والصوت والأحداث والواجهات، والآلة الافتراضية للقوائم الديناميكية والدوال التي تتذكّر المتغيرات المحيطة.

[أمسية على دجلة](https://tohi-xs-code.pages.dev/ar/playground/?example=tigris) مثال مرسوم باللغة نفسها. جرّب تعديل ألوان السماء ثم اضغط «تشغيل».

## المحررات والذكاء الاصطناعي

نزّل [إضافة VS Code](https://tohi-xs-code.pages.dev/files/tohi.vsix) واستعمل **Install from VSIX**. افتح ملفًا ينتهي بـ `.tohi`. يعرض F12 تعريف الدالة، ويشغّل Ctrl+Alt+P المعاينة. افتح قائمة الإصلاحات السريعة عند نسيان نهاية كتلة. [دليل المحررات](../editors/README.md) يشرح تجهيز Zed وVim وNeovim وEmacs وSublime Text وحزمة TextMate.

لتثبيت مهارات مشروعك نفّذ `tohi skills` ثم اختر مساعدك. يعرض `tohi skills install codex --dry-run` الملفات المخطط لها. احذف `--dry-run` عند رغبتك بالتثبيت. يوفّر `tohi mcp` للمساعد خمس أدوات للفحص والتنسيق وقراءة المرجع وتعليمات البرنامج، دون تشغيل الكود المرسل.

[دليل اللغة](https://tohi-xs-code.pages.dev/ar/reference/) · [التنزيلات](https://tohi-xs-code.pages.dev/ar/downloads/) · [مهارات المساعد](https://tohi-xs-code.pages.dev/ar/ai/) · [التجميع الأصلي](../native/README.md) · [المساهمة](../CONTRIBUTING.md)

## إصدار ٢١

[مراقب النظام](https://tohi-xs-code.pages.dev/monitor/?lang=ar) · [دليل الأنظمة والأنوية](https://tohi-xs-code.pages.dev/ar/systems/) · [الكود](../examples/systems/monitor.tohi)

نفس ملف توهي يشغّل ثلاث مهام بالتناوب في المتصفح وفي نواة تجريبية. يعالج المرشّح ٩٦ قراءة، وتحسب المهمة الثانية عدد القراءات التي تصل إلى ١٩٢، وتجمع الثالثة آخر ٣٢ قراءة. هذه بيانات محاكاة داخل البرنامج. منفذ COM1 ولوحة المفاتيح وشاشة VGA تخصّان النواة في المحاكي.

```sh
tohi init lab --systems
cd lab
tohi matrix main.tohi --json
tohi build main.tohi -t wasm-app --template dashboard.html.in
tohi build main.tohi -t kernel64
qemu-system-x86_64 -cpu max -m 32M -nic none -kernel main.x64.elf
```

تحتاج إلى QEMU للإقلاع. تقدر تفتح main.app.html مباشرة بدون محاكي. النواة للتعلّم والاختبار، وما بيها نظام ملفات أو عزل للعمليات.

## إصدار ٢٠

- استعمل [توهي ديزاين](design.md) وحدها لرسم الواجهات الزجاجية. [جرّب طيف](https://tohi-xs-code.pages.dev/ar/playground/?example=prism-ar).
- يقبل فحص النطاق متغيّرات وكسوراً ويشمل الحدّين. يفحص القيمة عند هذا السطر. أعد الفحص بعد تعديل القيمة.
- شغّل ملفاً واحداً بمكتبات مدمجة عبر `tohi run --bounded demo.tohi`. الحد مليون تعليمة و٢٫٥ ثانية و٦٤ كيلوبايت للمخرجات. هذا الوضع لا يعزل الكود عن نظام التشغيل.
- ثبّت المكتبات المحلية بأمر `tohi lib add` واحفظ ملف القفل. افحص الوحدات المستوردة من lib عبر `tohi build main.tohi --locked --fast --json`.
- [سبع تجارب أداء](../benchmarks/README.md) تشمل الإصدارات ١٨ و١٩ و٢٠ وRust وBlood. الأرقام خاصة بحلقات عددية على لينكس x86-64.

```tohi
خلي الحد = 2.5
خلي س = 1.2
خلي بحدود س بين -0.5..الحد
گول س
```
