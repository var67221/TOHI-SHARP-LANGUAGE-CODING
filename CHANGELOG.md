# TOHI# changelog


## 21.0.0

- A shared i32 backend supports scoped locals, branches, conditional expressions, counted loops and early returns. New RV64 assembly output joins x86-64, AArch64 and WASM.
- Experimental kernel64 adds long-mode execution with NX and page protections. Both kernel targets handle PS/2, COM1 and an 80×25 display.
- TOHI SYSTEMS provides a bounded FIFO and a zero-on-allocation block pool. The monitor uses both for three cooperative tasks.
- The console and wasm-app targets embed a validated WebAssembly module in an offline HTML file.
- CLI matrix and MCP tohi_matrix compile-check ten targets. CI boots both kernels and checks their output.

## 20.0.0

- TOHI DESIGN 2 includes the Liquid Glass surfaces, choice controls and canvas wallpaper. The old import resolves to design. The Prism example runs in English and Arabic.
- Native Linux x86-64 supports register-resident expression trees and paired arithmetic updates. Seven reproducible benchmarks include raw samples and verified outputs.
- GUARD accepts decimal and variable endpoints in all three spellings.
- The CLI supports bounded terminal execution and locked project library imports. The preview server restricts request hosts and origins.

## 19.0.0

- TOHI PHYSICS, Liquid Glass controls, two bilingual interactive labs.
- Standalone Linux x64 distribution, AArch64 assembly and signed i32 bit operations.
- SSE2 register loops, packed independent updates and exact binary-grid translation folding. See benchmarks/ for reproducible results.

## 18.0.1

- Correct the TOHI ANIMATION library name and keep existing 18.0.0 imports working.

## 18.0.0

- TOHI ANIMATION tracks, keyframes, playback controls and reduced-motion support.
- TOHI DESIGN, device capability detection and algorithms libraries.
- Project library installation, independent updates and hash verification.
- Static site export, loopback preview server and bilingual dashboard templates.
- Windows per-user PATH setup and removal with CMD and PowerShell tests.

## 17.1.0

- Added range guards, seeded integer property checks and dependency-aware test selection.
- Replaced the desktop editor distribution with Windows CLI and Explorer integration.
- Web Studio now exports project ZIPs and omits the AI link. CLI agent tools remain optional.

## 17.0.0

- The language server no longer goes silent on Windows for a file URI without a drive letter.

- `tohi agent` is now a loop with session context, self-correction, `--file`, `-o`, `--steps`, `--test` and `--chat`.
- Unterminated strings and unbalanced expressions are compile errors instead of printing as text.
- `tohi check` warns about undefined names, unquoted text and extra arguments.
- `والا` works without the hamza, and unknown commands from other languages suggest the TOHI# spelling.
## 15.0.0

### Language and compilers

- Added static imports with USE, استخدم, استعمل and جيب. Four built-in libraries ship as TOHI# source. Local modules may import libraries and declare functions.
- Added assertions, multiline expressions inside delimiters, optional trailing commas, short-circuit `??`, Arabic declarations and function spellings.
- Implemented shared lexical captures for VM closures, higher-order list operations and Unicode grapheme helpers. Improved constant lookup and memoization keys.
- Extended the Linux x86-64 backend with local fixed lists, checked indexing, more numeric operations, constant integer powers, static SVG arcs, dashes and clipping. A failed ASSERT exits with status 3.
- Fixed branch stack balance in nested calls, single evaluation of compound assignment targets and invalid zero-step loops. A zero MARCH step now raises an error. Earlier versions could skip or repeat indefinitely. Existing keywords and opcode numbers are preserved.

### Developer tools

- Added `tohi init`, `test`, `libraries`, `bundle`, `check --native`, `skills` and `mcp`.
- Added LSP definitions, references, document symbols, parameter hints, imported-buffer diagnostics and quick fixes for missing terminators.
- Added sandboxed web preview, native compatibility check, project tests, source bundling, localized commands, skill installation and an opt-in MCP provider in VS Code.
- Shipped a Zed development kit, a Tree-sitter grammar, Emacs and Sublime Text support, plus improved Vim, Neovim and TextMate packages.
- Added three project skills and a read-only MCP service with five compiler tools.

### Site and Studio

- Added shared Material color roles, local fonts, custom palettes, contrast settings, keyboard search, bilingual documentation and native-generated artwork.
- Studio now supports multiple open files, selecting an entry, bundling, autocomplete, formatting, a command palette, draft restoration and code transfer from the playground. Preserve individual source files to keep the original layout.

## 14.0.0

- Extracted compiler, bytecode definitions, VM, browser host and native emitter from the Studio distribution. Preserved the old native CLI entry point.
- Added independent CLI, stdio LSP, VS Code extension, Vim plugin, Neovim configuration and TextMate bundle.
- Added language-first English and Arabic documentation, interactive playground and tested examples. Studio now lives under /studio/.
- Existing program syntax remains supported. Build scripts now generate studio/index.html. The website is generated under dist/public.

## 13.0.0

- Bilingual Studio, native fixed-size lists with index checks, reductions and extra numeric operations.
- [Release](https://github.com/var67221/tohi-lang/releases/tag/v13.0.0)
