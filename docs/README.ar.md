# TOHI#

**لغة برمجة مفتوحة المصدر** تدعم الإنجليزية والعربية واللهجة العراقية في نفس الملف. ابدأ من الطرفية أو VS Code أو [ساحة التجربة](https://tohi-82x.pages.dev/ar/playground/). [TOHI Studio](https://tohi-82x.pages.dev/studio/?lang=ar) هي بيئة التطوير الرسمية للغة.

## أول برنامج

احفظ النص بترميز UTF-8 في ملف hello.tohi.

```text
سوي ضعف(س)
  رجع س × ٢
نهاية
لف i من ١ الى ٣
  گول ضعف(i)
بس
```

ثبّت Node.js 20 أو أحدث ثم نفّذ الأوامر التالية. الناتج المتوقع هو ٢ ثم ٤ ثم ٦ في أسطر منفصلة.

```sh
npm install -g https://tohi-82x.pages.dev/files/tohi-lang-14.0.0.tgz
tohi check hello.tohi
tohi run hello.tohi
```

## اختيار المسار

- استخدم `tohi run` للنص والحسابات، و`tohi asm` لعرض تعليمات الآلة الافتراضية، و`tohi fmt` لتنسيق المسافات.
- استخدم `tohi web` لبرامج الرسم والتفاعل. يتضمن ملف HTML محرك الويب. مشاهد Three.js تتطلب اتصالًا بالإنترنت.
- استخدم `tohi build` للبرامج المدعومة في المترجم التجريبي. ينتج ملف ELF يعمل على Linux x86-64 دون Node.js. الرسم المستقل ثابت بصيغة SVG.
- يعمل المحلل والمترجم والآلة الافتراضية بجافاسكربت. يُترجم برنامج TOHI# إلى تعليمات الآلة الافتراضية أو كود المعالج، ولا يتحوّل إلى برنامج JavaScript.

[دليل اللغة](https://tohi-82x.pages.dev/ar/reference/) · [التنزيلات](https://tohi-82x.pages.dev/ar/downloads/) · [دليل Native](../native/README.md) · [المساهمة](../CONTRIBUTING.md)
