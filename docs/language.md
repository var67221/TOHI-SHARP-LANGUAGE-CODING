# TOHI# Programming Language · 15.0

These notes describe the behavior of the implementation. The [parser](../compiler/index.cjs), [VM](../vm/index.cjs), [compiler tests](../tests/language15.test.cjs) and [native cases](../native/tests.cjs) are executable references. See the [full command catalog](https://tohi-82x.pages.dev/reference/) or [المرجع بالعربية](https://tohi-82x.pages.dev/ar/reference/).

## Source and layout

Use UTF-8 and the extension `.tohi`. Write one statement per logical line. Blank lines and lines beginning with `NOTE`, `#` or `//` are ignored. English keywords are uppercase. Identifiers can use Arabic letters. Outside quoted strings the lexer and statement parser normalize Arabic and Persian digits, the Arabic comma, the Arabic decimal separator, × and ÷.

Use a double or single quote around text. In some statement contexts the legacy smart-value parser can interpret otherwise unrecognized input as literal text. A successful compile cannot establish that every identifier will have a value at runtime. Prefer explicit quotes, run tests and inspect `tohi asm` when in doubt.

Inside a list, record or call, end a physical line with an opening delimiter or a comma to continue. Use balanced delimiters. Trailing commas in lists, records and calls are accepted.

```tohi
LET values BE [
  2,
  ٤,
  6,
]
SAY AVG(values)
```

## Equivalent forms

| Action | English | Arabic or Iraqi Arabic |
| --- | --- | --- |
| Import | `USE "arabic"` | `جيب "arabic"`, `استعمل "arabic"`, `استخدم "arabic"` |
| Output | `SAY x` | `اطبع x`, `گول x`, `كول x`, `احچي x` |
| Declare | `LET x BE 2` | `دع x = ٢`, `خلي x = ٢` |
| Constant | `SWEAR x IS 2` | `ثابت x = ٢` |
| Repeat | `REPEAT 3 TIMES` | `كرر ٣ مرات` |
| Inclusive counter | `MARCH i FROM 1 TO 5` | `لف i من ١ الى ٥` |
| Conditional | `IF x > 0 THEN SAY x` | `اذا x > ٠ يلا گول x` |
| Function | `TEACH f(x) = x * 2` | `دالة f(x) = x × ٢`, `سوي f(x) = x × ٢` |
| Return | `GIVE ME BACK x` | `رجع x`, `أرجع x`, `ارجع x` |
| Assertion | `ASSERT x == 2` | `تحقق x == ٢`, `تأكد x == ٢`, `تاكد x == ٢` |
| Close a block | `ENOUGH` | `بس`, `خلص`, `نهاية` |

## Values and control flow

The VM supports numbers, strings, booleans, null, lists, records and functions. Numeric calculations use binary64. Indices start at zero. Write `NOW x IS value` or `x = value` to update a variable. Compound assignment evaluates its target once.

Operator precedence from low to high is assignment, conditional `?:`, null coalescing `??`, OR, AND, equality, comparison, addition and subtraction, multiplication and division and remainder, power, unary and postfix operations. Parenthesize negative powers explicitly. `??` skips its right operand for zero, false and empty strings. It evaluates the fallback for null or a missing value.

Full blocks end explicitly. A single-line `THEN` or `يلا` can close a block on the same line. MARCH includes the endpoint if reached, infers a descending step when needed, and rejects a zero step. RETREAT breaks a loop. KEEP MARCHING continues it.

```tohi
خلي مجموع = ٠
لف i من ١ الى ٥
  مجموع += i
بس
تحقق مجموع == ١٥، "خطأ في الجمع"
گول مجموع
```

## Functions, lists and text

Declare a function with a body or a single expression. A function returned by another function retains access to the enclosing local bindings. Captures from the same call share the same storage. Different calls have independent bindings. Use MEMO TEACH only for pure functions. The VM caches by closure identity and primitive argument values, bypassing objects and non-finite numbers.

```tohi
TEACH scale(by) = x => x * by
LET values BE TRANSFORM([1, 2, 3, 4], scale(2))
LET kept BE FILTER(values, n => n > 4)
ASSERT FOLD(kept, 0, (sum, n) => sum + n) == 14
SAY kept[3] ?? "empty"
```

TRANSFORM, FILTER, SOME and ALL pass value and index to a synchronous callback. FOLD passes accumulator, value and index. ZIP pairs up to the shorter length. CHUNK needs a positive integer size. Use a loop for asynchronous work.

Use GLENGTH, GRAPHEMES and GSLICE for user-visible characters on a host with Intl.Segmenter. GSLICE excludes its ending index. LENGTH on a string counts UTF-16 code units. NORMALIZE defaults to NFC. DIGITS returns text.

```tohi
ASSERT GLENGTH("عِرَاق") == 4
ASSERT GSLICE("👩🏽‍💻 بغداد", 0, 1) == "👩🏽‍💻"
SAY NUM(DIGITS("١٢٫۵")) * 2
```

## Modules and tests

Start the file with USE directives. An imported file may contain imports, comments and function declarations. The [linker](../compiler/modules.cjs) loads each module once in dependency order. Function names are visible without a namespace. Circular imports and duplicate exports fail compilation. Importing a module adds its definitions to the selected backend, including unused functions.

```tohi
جيب "arabic"
تأكد مربع(٧) == ٤٩
گول مساحة_دائرة(٢)
SAY gcd(84, 30)
```

- [numbers](../compiler/lib/numbers.tohi) provides square, cube, percent, gcd and lcm. Use small integers for gcd and lcm.
- [geometry](../compiler/lib/geometry.tohi) includes polar coordinates and circle geometry. Angles are radians.
- [motion](../compiler/lib/motion.tohi) covers easing, oscillation and interpolation.
- [arabic](../compiler/lib/arabic.tohi) includes numbers and geometry plus Arabic function names.

Local paths such as `"./orbits.tohi"` are relative to the importing file. They must stay inside the entry directory. The CLI checks real paths and skips symlinks outside the project. No package discovery or remote loading occurs. Limits include 32 levels of imports, 128 modules and 2 Mi UTF-16 units of imported source. Studio accepts project folders. The browser playground includes the eight built-in libraries. See [TOHI DESIGN](design.md) for project-specific versions. MCP callers can supply an in-memory file map.

See [Observatory](../examples/observatory/) for an example. Use `tohi bundle main.tohi` to inline the libraries. The output keeps source comments identifying the units. Test files ending in `.test.tohi` run separately in filename order via `tohi test`. The runner visits the named directory only. ASSERT evaluates its message on failure and raises a VM error.

## Targets

The [bytecode compiler](../compiler/index.cjs) emits instructions, constant pools, closure descriptions and source lines. The VM uses a stack of function frames. The CLI host supplies terminal I/O. The web host supplies Canvas, timers, UI and input. See [execution architecture](https://tohi-82x.pages.dev/architecture/).

The [native emitter](../native/emit.js) uses the optimized AST and a [small assembly runtime](../native/output.S). Use `tohi check --native main.tohi` to check eligibility. The emitted Linux x86-64 ELF uses direct system calls and has no interpreter or dynamic loader. Use finite arithmetic and a single canvas or a text stream. The supported subset includes the following.

- Binary64 operations, numeric functions, self tail calls, numeric branches and loops. For powers use a constant integer exponent. LOG, LOG2 and LOG10 take positive numbers. ASIN and ACOS accept the closed interval from −1 to 1. Use ordinary angles for trigonometry.
- A fixed list contains 1 through 16,384 numbers. Declare it at program scope or directly in a numeric function. Each call has independent local storage. Indexing, element writes, iteration, LENGTH, FIRST, LAST, SUM and AVG are supported. Lists cannot be passed as function parameters. Stack frame sizes are limited.
- One static SVG scene with shapes, gradients, paths, transforms, arcs, dashes and clipping. Declare gradients outside loops. Use SEED before RANDOM. Pair PUSH STYLE with POP STYLE within the same block. Canvas and SVG rendering can differ.
- Text output uses up to six decimal places for finite values with magnitude below 2^63. Status 2 can indicate out-of-bounds or fractional indexing, a numeric limit, a zero step, output failure or the recursion guard. A failed native ASSERT writes its fixed message to standard error and exits with status 3.

Use the VM for closures, dynamic collections, grapheme operations, MEMO and dynamic `??`. Use the web host for interactive graphics. Always test each target used by a project.
