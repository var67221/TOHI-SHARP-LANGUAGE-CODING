if exists('b:current_syntax') | finish | endif
syntax case match
syntax match tohiKeyword /\<[A-Z][A-Z_]\+\>/
syntax keyword tohiArabic خلي گول احچي كول اذا بس نهاية خلص كرر لف سوي رجع طالما لو لا يلا من الى مرات لوحة خلفية اطبع عند اكتب دائرة حبر مستطيل نجمة قوس مسار خط منحنى بيضاوي مضلع إزاحة دوران تحجيم تقطيع شفافية توهج حلقة بذرة دمج كل إطار امسح اللوحة احفظ استعد الحالة ناعم النص قص تحقق تأكد تاكد استخدم استعمل جيب دع ثابت إذا وإلا دالة أرجع ارجع
syntax match tohiNumber /[0-9٠-٩۰-۹]\+\([.٫][0-9٠-٩۰-۹]\+\)\?/
syntax region tohiString start=/"/ skip=/\\./ end=/"/ oneline
syntax region tohiString start=/'/ skip=/\\./ end=/'/ oneline
syntax match tohiComment /^\s*\(#\|\/\/\|NOTE\>\).*$/
highlight default link tohiKeyword Keyword
highlight default link tohiArabic Keyword
highlight default link tohiString String
highlight default link tohiNumber Number
highlight default link tohiComment Comment
let b:current_syntax = 'tohi'
