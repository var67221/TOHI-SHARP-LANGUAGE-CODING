# TOHI# 15 quick reference

English commands are uppercase. Names are case sensitive. Write a statement per line. Full-line comments start with NOTE, # or //. A line ending with an opening bracket or an in-bracket comma can continue on the next line. Quoted strings preserve punctuation and digits.

| Meaning | English | Arabic or Iraqi |
| --- | --- | --- |
| Import | USE "numbers" | جيب "numbers" |
| Bind | LET n BE 3 | خلي ن = ٣ |
| Constant | SWEAR n IS 3 | ثابت ن = ٣ |
| Print | SAY n | اطبع ن or گول ن |
| Define | TEACH twice(x) = x * 2 | سوي ضعف(س) = س × ٢ |
| If | IF n > 2 | إذا ن > ٢ |
| Else | OTHERWISE | وإلا |
| Return | GIVE ME BACK n | رجع ن |
| Repeat | REPEAT 3 TIMES | كرر ٣ مرات |
| End block | ENOUGH | نهاية or بس |
| Assert | ASSERT n == 3 | تأكد ن == ٣ |

Variables update with n += 1. Index lists from zero. MARCH i FROM 1 TO 5 includes both endpoints. On the VM, expr ?? fallback evaluates the fallback only for null or a missing value. TRANSFORM(list, fn), FILTER(list, fn) and FOLD(list, initial, fn) accept synchronous callbacks. Use GLENGTH(text) for grapheme clusters. LENGTH measures UTF-16 code units for strings. DIGITS converts Arabic-Indic and Eastern Arabic digits and the decimal separator to ASCII.

Inspect `tohi libraries` and `tohi libraries geometry` for bundled definitions. The compiler rejects dependency cycles, duplicate exported names and paths outside the main file's directory. Use `tohi bundle main.tohi -o shared.tohi` to make a portable source file. Use fresh output names.
