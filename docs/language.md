# TOHI# Programming Language · implementation notes for 14.0

This is a versioned description of the tested core. The [parser](../compiler/index.cjs) defines the accepted syntax. The [command catalog](https://tohi-82x.pages.dev/reference/) also covers host-specific commands. The native backend implements a subset.

## Source

UTF-8, one statement per line. The parser ignores blank lines and lines beginning with `NOTE`, `#` or `//`. English keywords are uppercase. Identifiers may include Arabic letters. The lexer accepts quoted strings and numeric literals. Outside strings the parser normalizes Arabic and Persian digits, Arabic commas, the decimal separator, × and ÷. Use quoted strings for predictability. In some statement contexts the legacy smart-value parser treats an unparseable expression as literal text.

## Equivalent forms

| Action | English | Arabic or Iraqi Arabic |
| --- | --- | --- |
| Output | `SAY x` | `اطبع x`, `گول x`, `كول x`, `احچي x` |
| Declare | `LET x BE 2` | `خلي x = ٢` |
| Repeat | `REPEAT 3 TIMES` | `كرر ٣ مرات` |
| Inclusive counter | `MARCH i FROM 1 TO 5` | `لف i من ١ الى ٥` |
| Conditional | `IF x > 0 THEN SAY x` | `اذا x > ٠ يلا گول x` |
| Function | `TEACH f(x) = x * 2` | `سوي f(x) = x × ٢` |
| Return | `GIVE ME BACK x` | `رجع x` |
| Close a block | `ENOUGH` | `بس`, `خلص`, `نهاية` |

## Values and control flow

The VM supports numbers, strings, booleans, null, lists, records and functions. Numeric calculations use binary64. Indices start at zero. `NOW x IS value` updates a variable. Parentheses override precedence. From lower to higher precedence the expression parser handles assignment, ternary, OR, AND, equality, relational, additive, multiplicative, power, unary and postfix operations. Prefer explicit parentheses around negative powers.

Full blocks end explicitly. A single-line THEN or يلا form can close a block on the same line. MARCH is inclusive and infers a descending step when needed. Use a nonzero step. RETREAT breaks a loop and KEEP MARCHING continues. Functions can be declared with a body or a single expression. MEMO TEACH caches call results in the VM. See the [regression fixtures](../tests/toolchain.test.cjs) and [native cases](../native/tests.cjs).

## Execution and limits

The VM uses opcodes, a constant pool and function frames. The web host implements drawing and event commands. The Node CLI supplies text input and output. The native target emits ELF directly, with its own output routine. Use a single canvas or a text stream for native output. Fixed numeric lists are global and nonempty. Invalid native list indexing exits with status 2. Native text formatting rounds to six places. These targets are not guaranteed to be numerically or visually identical.
