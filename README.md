# TOHI#

[TOHI#](https://tohi-xs-code.pages.dev/) · [Programming in Iraqi Arabic](https://tohi-xs-code.pages.dev/iraqi-arabic/) · [لغة برمجة باللهجة العراقية](https://tohi-xs-code.pages.dev/ar/iraqi-arabic/)

**TOHI# is an open-source programming language for terminal tools, applications, numerical work and experimental systems programming.** Write English, Arabic and Iraqi Arabic in the same `.tohi` file. Use a terminal, an editor or a browser. The compiler targets the TOHI# bytecode VM and, for a supported subset, standalone Linux x86-64 machine code.

**TOHI# لغة برمجة مفتوحة المصدر** تدعم الإنجليزية والعربية واللهجة العراقية بنفس الملف. اكتب برنامجك وشغّله من الطرفية أو محررك المفضّل، وابنِ تطبيقات أندرويد موقّعة ومشاريع تفاعلية للويب وأنوية x86 تجريبية.

[Try TOHI#](https://tohi-xs-code.pages.dev/playground/) · [جرّب بالعربي](https://tohi-xs-code.pages.dev/ar/playground/) · [Reference](https://tohi-xs-code.pages.dev/reference/) · [الدليل العراقي والعربي](docs/README.ar.md) · [Downloads](https://tohi-xs-code.pages.dev/downloads/) · [MIT](LICENSE)

## TOHI# 21 · Systems programming

[Run the system monitor](https://tohi-xs-code.pages.dev/monitor/) · [جرّب مراقب النظام](https://tohi-xs-code.pages.dev/monitor/?lang=ar) · [Download the system kit](https://tohi-xs-code.pages.dev/files/TOHI-21-Systems.zip) · [System API](docs/systems.md) · [الدليل العربي](https://tohi-xs-code.pages.dev/ar/systems/)

[![System monitor running three workers in WebAssembly](docs/dashboard.png)](https://tohi-xs-code.pages.dev/monitor/)

One [TOHI# module](examples/systems/monitor.tohi) runs a cooperative scheduler, bounded queue and fixed-block memory pool. Use the same logic in a browser dashboard or boot it as an experimental kernel in QEMU. Try stepping through a worker, inspecting the signal and downloading a JSON snapshot. The 288 simulated readings come from the program itself.

```sh
npm install -g https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz
tohi init lab --systems
cd lab
tohi matrix main.tohi --json
tohi build main.tohi -t wasm-app --template dashboard.html.in
tohi build main.tohi -t kernel64
qemu-system-x86_64 -cpu max -m 32M -nic none -kernel main.x64.elf
```

- **Boot** · Protected-mode x86 and x86-64 long mode from a Multiboot v1 loader, VGA text, PS/2 keyboard and COM1 serial. The kernel uses signed 32-bit arithmetic. It has no filesystem, user processes or preemptive scheduler.
- **Integrate** · WebAssembly exports, custom HTML templates, x86-64 System V, ARM64 and RISC-V 64 assembly. The latter two are assembly targets with Linux user-mode tests.
- **Verify** · [Boot tests](tests/boot21.py) compare 28,000 VGA cells and the serial output against WASM. [ABI tests](tests/abi21.py) execute two linked programs on each of three architectures. [Inspect all ten compiler checks](https://tohi-xs-code.pages.dev/systems/targets.json) or use MCP `tohi_matrix` from an agent.
- **Choose a target** · The default `linux` compiler emits x86-64 ELF using binary64 arithmetic. It does not implement the systems RAM API. Web and mobile UI projects use the bytecode VM. See [the compatibility guide](docs/systems.md).

اكتب منطق البرنامج مرة واحدة، وشغّله عبر WebAssembly أو ابنِ نواة تفاعلية تجريبية. يوزّع مراقب النظام العمل على ثلاث مهام، ويدير طابوراً ويحرر الذاكرة بعد اكتمال الحساب. جرّب لوحة المتابعة بالمتصفح أو اختبر الإقلاع بمحاكي QEMU.

## TOHI# 20 · TOHI DESIGN, numerical loops and safer tool runs

[Run Prism](https://tohi-xs-code.pages.dev/playground/?example=prism) · [جرّب طيف](https://tohi-xs-code.pages.dev/ar/playground/?example=prism-ar) · [Source](examples/design/prism.tohi) · [المصدر العراقي](examples/design/prism-ar.tohi)

[![Prism rendered from TOHI#](docs/prism.png)](https://tohi-xs-code.pages.dev/playground/?example=prism)

One `USE "design"` brings in Liquid Glass. Draw the scene in TOHI#, make its canvas a wallpaper and place a keyboard-accessible glass selector over it. In Prism, each choice redraws the landscape with a different light palette. [Glass API and browser support](docs/design.md)

- **Linux x86-64** keeps eligible compound updates in SSE2 registers. Across four newly measured recurrence programs the median speedup over 19 ranged from 2.43× to 3.53×. Two older cases were slightly slower. [All seven measurements, inputs and caveats](benchmarks/README.md)
- **Range checks** now accept variable bounds and decimals on both the VM and native Linux x86-64. Try `GUARD speed IN -0.5..limit` or `خلي بحدود س بين -0.5..الحد`.
- **CLI** checks imported library hashes with `--locked` and offers a separate, resource-limited `run --bounded` mode. [Limits and trust boundaries](SECURITY.md)

```sh
tohi init colors --design
tohi build colors/prism.tohi -t html
tohi init lab --physics
tohi run --bounded lab/main.tohi
```

## TOHI PHYSICS

Drag a pearl to excite nine springs, or inject momentum into a chamber of 32 colliding discs. Both scenes are editable TOHI# programs. جرّب السحب وتغيير الجاذبية من الشريط الزجاجي.

| [Resonance](https://tohi-xs-code.pages.dev/playground/?example=resonance) · [الرنين](https://tohi-xs-code.pages.dev/ar/playground/?example=resonance-ar) | [Flux](https://tohi-xs-code.pages.dev/playground/?example=flux) · [غرفة التصادم](https://tohi-xs-code.pages.dev/ar/playground/?example=flux-ar) |
| --- | --- |
| [![Spring demo](docs/resonance.png)](examples/physics/resonance.tohi) | [![Collision demo](docs/flux.png)](examples/physics/flux.tohi) |

```sh
tohi run lab
tohi build lab/resonance.tohi -t pwa
tohi serve lab/resonance.web
```

[Physics and ARM64 guide](docs/physics.md) · [Measured performance vs 18, 19, Rust and Blood](benchmarks/README.md) · [Linux standalone CLI](https://github.com/var67221/tohi-lang/releases/download/v21.0.0/TOHI-21-Linux-x64.tar.gz)

## Build a project

[TOHI ANIMATION](https://tohi-xs-code.pages.dev/playground/?example=orbit) · [جرّب الحركة](https://tohi-xs-code.pages.dev/ar/playground/?example=orbit-ar) · [TOHI DESIGN](docs/design.md) · [Try the dashboard](https://tohi-xs-code.pages.dev/playground/?example=design) · [جرّب الواجهة بالعربي](https://tohi-xs-code.pages.dev/ar/playground/?example=design-ar)

```sh
tohi init home --design
tohi build home -t pwa
tohi serve home/main.web
```

Build responsive Web VM interfaces, manage individual .tohi libraries and test algorithms from your terminal. Windows setup registers tohi on your user PATH. Open a new CMD or PowerShell window after setup.

[Windows language installer](https://github.com/var67221/tohi-lang/releases/download/v21.0.0/TOHI-21-Windows-x64.exe) · [Integration guide / التكامل](INTEGRATION.md) · [Web Studio](https://tohi-xs-code.pages.dev/studio/)

![Lunar Relay running from a standalone TOHI web export](docs/relay.png)

| Start from a working project | Run from TOHI CMD | What it demonstrates |
|---|---|---|
| [Lunar Relay](examples/relay) | `tohi init relay --game` | A game loop, collision checks, sprite rendering, tap and keyboard input, an original audio cue and a JSON level |
| [مقهى النهر](examples/cafe) | `tohi init cafe --app` | An Arabic order calculator with JSON prices and reusable business logic |
| [VGA screen](examples/systems/screen.tohi) | `tohi init screen --kernel` | A freestanding 32-bit Multiboot demo that computes each text cell and halts |

```sh
tohi test relay
tohi build relay -t html
tohi build cafe -t pwa
tohi build screen -t kernel
```

Open `relay/main.html` offline. Import the project folder in Web Studio or edit its files in VS Code. These graphics run on the web VM. The experimental kernel backend uses a smaller integer language and runs in QEMU. The Windows EXE program target supports console programs.

بالإصدار ١٦ تگدر تبدي من لعبة أو تطبيق أو مثال نواة. ملفات الدوال تبقى داخل مجلدات المشروع. الصور والأصوات والبيانات تُدمج بنسخة الويب وقت البناء. اضغط على اللوحة للبدء، وبعدها حرّك المركبة باللمس أو الأسهم حتى تجمع ثمان كرات طاقة.

## One program, two execution paths

[Run this checkout example](examples/checkout.tohi) on the bytecode VM or compile it to a standalone Linux x86-64 executable. Both print **45000**. The program mixes Iraqi Arabic and English, applies a 10% discount and checks the result before printing.

```tohi
خلي السعر = ١٢٬٥٠٠
LET quantity BE 4
سوي خصم(مبلغ، معدل) = مبلغ * معدل / ١٠٠
خلي المجموع = السعر * quantity
خلي الصافي = المجموع - خصم(المجموع، ١٠)
ASSERT الصافي == 45_000
گول الصافي
```

```sh
node cli/tohi.cjs run examples/checkout.tohi
node cli/tohi.cjs build examples/checkout.tohi -t linux -o checkout.run
./checkout.run
```

The shared lexer also accepts binary and hexadecimal literals such as `0b1010_0101` and `0xFF`. Try [linking an assembly function](examples/systems/bridge.tohi), [exporting i32 functions to WebAssembly](examples/systems/core.tohi) or [drawing the Tigris](examples/tigris.tohi).

## Android release builds · توقيع تطبيقات أندرويد

[Set up signing once · إعداد التوقيع](docs/android-release.md). Build an installable APK or a Play upload bundle. Both package the TOHI Web VM in an offline Android WebView. Use the CLI from this checkout or TOHI CMD.

```sh
tohi build main.tohi -t apk --release
tohi build main.tohi -t aab --release
```

## Standalone development

Use [TOHI CMD, VS Code, LSP or GitHub Actions](INTEGRATION.md). Run `tohi test --changed` for affected tests, `tohi probe examples/verify/square.tohi squareOK` for sampled integer properties, and `GUARD month IN 1..12` for runtime range checks. Studio is web-only.

استخدم [دليل التكامل](INTEGRATION.md) للبرمجة من أي محرر أو من الطرفية. الاستوديو متاح على الويب ويمكنك تصدير ملفات مشروعك ووسائطه بصيغة ZIP.

## Your first program

Save one example as `hello.tohi` in UTF-8. Each prints 2, 4 and 6 on separate lines.

<table>
<tr><th>English</th><th>العربية</th><th>عراقي</th></tr>
<tr>
<td><pre dir="ltr">TEACH twice(x) = x * 2
MARCH i FROM 1 TO 3
  SAY twice(i)
ENOUGH</pre></td>
<td><pre dir="ltr">دالة ضعف(س) = س × ٢
لف i من ١ الى ٣
  اطبع ضعف(i)
نهاية</pre></td>
<td><pre dir="ltr">سوي ضعف(س) = س × ٢
لف i من ١ الى ٣
  گول ضعف(i)
بس</pre></td>
</tr>
</table>

## Install and run

[Download the versioned CLI archive](https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz) if you prefer to install offline.

Install [Node.js](https://nodejs.org/) 20 or newer and npm. The versioned CLI archive includes the compiler, both backends, built-in libraries, language server and AI tools. It has no external runtime packages.

```sh
npm i -g https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz
tohi version
tohi check hello.tohi
tohi run hello.tohi
```

Prefer a local checkout? Run `node cli/tohi.cjs run examples/iraqi.tohi` from the repository root. [Release files and checksums](https://github.com/var67221/tohi-lang/releases) are available for manual installation.

## Start a project

```sh
tohi init my-project
cd my-project
tohi run main.tohi
tohi test
tohi bundle main.tohi
tohi check --native main.tohi
tohi build main.tohi
```

The starter imports a local function and prints `42`. `tohi test` runs saved `*.test.tohi` files in the chosen folder. `bundle` writes one portable source file. `build` writes `main.run`. Run `./main.run` on Linux x86-64 after reviewing the source.

| Command | Purpose |
| --- | --- |
| `tohi help` | See all commands and flags |
| `tohi check main.tohi` | Compile to bytecode without execution |
| `tohi check --native main.tohi` | Test the real ELF emitter in memory without writing a file |
| `tohi fmt main.tohi` | Reindent in place after an AST comparison. Use `--check` to leave the file unchanged |
| `tohi asm main.tohi` | Disassemble VM instructions |
| `tohi libraries geometry` | Inspect a built-in module. Omit the name to list modules |
| `tohi web main.tohi` | Export HTML with the web runtime |
| `tohi build main.tohi -o demo.run` | Choose a new native output path |
| `tohi lsp` or `tohi-lsp` | Start the Language Server on stdio |
| `tohi skills` or `tohi mcp` | Inspect project skills or start the read-only MCP compiler service |

## Programming in Iraqi Arabic

[Run a weekly budget](https://tohi-xs-code.pages.dev/playground/?example=budget) or [read the source](examples/budget.tohi). The same file runs in the bytecode VM and compiles to standalone Linux x86-64. Everyday Iraqi words have precise meanings. `سوي` defines a function, `رجع` returns its result and `گول` prints a value.

## Creative coding

[![Evening on the Tigris, a sailboat at sunset rendered by the TOHI# native SVG backend](site/tigris.svg)](https://tohi-xs-code.pages.dev/playground/?example=tigris)

[Edit the drawing](https://tohi-xs-code.pages.dev/playground/?example=tigris) · [Read the source](examples/tigris.tohi) · [Try a moving orbit](https://tohi-xs-code.pages.dev/playground/?example=orbit) · [Browse examples](examples/)

Build the drawing from a checkout on Linux x86-64 with `node cli/tohi.cjs build examples/tigris.tohi -o tigris.run`. Then run `./tigris.run > tigris.svg`. The drawing above is the executable’s output.

## Execution model

The [lexer and parser](compiler/index.cjs) normalize aliases and build an AST. A [static linker](compiler/modules.cjs) resolves imports. The optimizer folds constants and removes unreachable branches. The bytecode compiler emits instructions for the [TOHI# stack VM](vm/index.cjs). A separate [native compiler](native/emit.js) reads the optimized AST and emits an ELF file directly.

The compiler and VM are written in JavaScript. TOHI# programs are never transpiled into JavaScript. The native executable runs without Node.js, a browser, the VM or a shared C runtime. TOHI# is not self-hosted.

| Target | Host | Examples of supported features |
| --- | --- | --- |
| CLI VM | Node.js 20+ | Terminal I/O, control flow, closures, records, dynamic lists, Unicode and tests |
| Web VM | Modern browser | VM features plus Canvas, events, UI, animation and audio. Optional Three.js scenes need a network connection |
| Native compiler, experimental | Build with Node.js or Studio. Run on Linux x86-64 | Numeric functions, checked fixed lists, loops, text output, assertions and static SVG |

Use the VM for dynamic collections, higher-order functions, MEMO and grapheme operations. Check [target limits](https://tohi-xs-code.pages.dev/native/), [language notes](docs/language.md) and [trust boundaries](SECURITY.md) before running downloaded code.

## Editors and AI tools

- [TOHI# Language Support for VS Code](https://tohi-xs-code.pages.dev/files/tohi.vsix) includes a compiler and LSP client. Install the VSIX manually in a trusted workspace. Use F12 for definitions and Ctrl+Alt+P for a web preview.
- [Editor setup](editors/README.md) covers Zed, Vim, Neovim, Emacs, Sublime Text and the TextMate bundle for compatible JetBrains IDEs. Features differ by editor.
- [AI skills and MCP](ai/README.md) cover programming, creative coding and native compilation. Inspect `tohi skills install codex --dry-run` before installing. The MCP server checks supplied code without executing it.
- [TOHI Studio](https://tohi-xs-code.pages.dev/studio/?lang=en) is the official IDE for TOHI#. The [playground](https://tohi-xs-code.pages.dev/playground/) opens examples without installing tools.

[Architecture](https://tohi-xs-code.pages.dev/architecture/) · [Libraries and tests](https://tohi-xs-code.pages.dev/libraries/) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)
