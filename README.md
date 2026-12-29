# TOHI#

**TOHI# is an open-source programming language for writing programs, drawing graphics and building interactive projects in English, Arabic and Iraqi Arabic.** Run a `.tohi` file from the terminal, work in VS Code, or try it in a browser. The compiler also exports a subset of the language to standalone Linux x86-64 executables.

**TOHI# لغة برمجة مفتوحة المصدر** تكتب بيها برامجك وترسم وتبني مشاريع تفاعلية بالعربية واللهجة العراقية والإنجليزية. تقدر تستخدم الطرفية أو محررك المفضّل أو تجرّبها بالمتصفح.

[**Try TOHI#**](https://tohi-82x.pages.dev/playground/) · [**جرّب بالعربي**](https://tohi-82x.pages.dev/ar/playground/) · [Language reference](https://tohi-82x.pages.dev/reference/) · [Install tools](https://tohi-82x.pages.dev/downloads/) · [الدليل العربي](docs/README.ar.md) · [MIT](LICENSE)

## A first loop

These programs use the same parser and VM. Save either as `hello.tohi`.

```text
LET name BE "TOHI#"
REPEAT 3 TIMES
  SAY "Hello, " + name
ENOUGH
```

```text
خلي اسم = "TOHI#"
كرر ٣ مرات
  گول "هلا بيكم من " + اسم
بس
```

## Install the CLI

With Node.js 20 or newer and npm, install the versioned package directly from the official site. No Studio installation is needed.

```sh
npm install -g https://tohi-82x.pages.dev/files/tohi-lang-14.0.0.tgz
tohi version
tohi check hello.tohi
tohi run hello.tohi
```

| Command | Purpose |
| --- | --- |
| `tohi help` | List commands and arguments |
| `tohi fmt hello.tohi` | Reindent in place after an AST comparison. Use `--check` to keep the file unchanged |
| `tohi asm hello.tohi` | Inspect bytecode without running it |
| `tohi web hello.tohi` | Produce a standalone HTML program using the web VM |
| `tohi build hello.tohi` | Create a new Linux x86-64 ELF file, `hello.run` |
| `tohi-lsp` | Start the Language Server over stdio |

## Creative coding

[![Dunes, a TOHI# sunset drawn with Bézier curves](site/dunes.svg)](https://tohi-82x.pages.dev/playground/?example=dunes)

[Edit Dunes online](https://tohi-82x.pages.dev/playground/?example=dunes) · [Read its source](examples/dunes.tohi) · [Explore Iraqi Arabic programming](examples/iraqi.tohi) · [Open TOHI Studio](https://tohi-82x.pages.dev/studio/)

## How execution works

The [lexer and parser](compiler/index.cjs) normalize language aliases and build an AST. The optimizer folds constants and removes unreachable branches. The bytecode compiler emits instructions for the [TOHI stack VM](vm/index.cjs). The [native backend](native/emit.js) reads the optimized AST directly. JavaScript implements the tools and VM. Neither execution path transpiles TOHI# programs to JavaScript.

| Target | Runs where | Capabilities |
| --- | --- | --- |
| CLI VM | Node.js | Terminal I/O, arithmetic, control flow, functions, lists and records |
| Web VM | Browser | Canvas, input, UI, animation and audio. Optional Three.js scenes use a network connection |
| Native compiler, experimental | Build with Node.js or Studio, run on Linux x86-64 | Numeric functions, checked fixed lists, loops, text and static SVG. No Node.js or shared runtime libraries required by the emitted executable |

Native support is partial. Events, sound, objects, dynamic lists, MEMO and 3D need the VM. Check [target limits](https://tohi-82x.pages.dev/native/) and [trust boundaries](SECURITY.md) before running downloaded code.

## Developer tools

- [TOHI# Language Support for VS Code](https://tohi-82x.pages.dev/files/tohi.vsix) includes a compiler and LSP client. Install the VSIX manually in a trusted workspace.
- [Vim, Neovim and TextMate](editors/README.md) have different feature sets. Visual Studio IDE and Zed do not have dedicated releases.
- [TOHI Studio](studio/) is the official IDE. [The playground](https://tohi-82x.pages.dev/playground/) runs examples without setup.

See the [language specification](docs/language.md), [architecture](https://tohi-82x.pages.dev/architecture/), [change history](CHANGELOG.md) and [contribution guide](CONTRIBUTING.md).
