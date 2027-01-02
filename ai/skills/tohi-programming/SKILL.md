---
name: tohi-programming
description: Write, review and debug TOHI# (.tohi) programs, reusable modules and tests in English, Arabic or Iraqi Arabic. Use for the TOHI compiler, CLI, syntax or VM. كتابة وفحص شيفرة توهي باللهجة العراقية والعربية.
license: MIT
---

# TOHI# programming

Use this for TOHI# 17. Keep the user's language and identifiers. TOHI Studio is optional. Source compiles through the TOHI lexer, parser, optimizer and bytecode compiler. Never translate a program into JavaScript as a substitute for the TOHI compiler.

1. Identify the target. Terminal programs use the VM, drawings and events use the web host, and Linux x86-64 accepts a subset. For art see the tohi-creative skill. For standalone Linux programs see tohi-native.
2. Read the entry file and only the libraries it imports. A library may import others and export top-level TEACH functions. Keep imports above all statements. Use quoted local paths such as USE "./math.tohi". No URL imports or dependency downloads.
3. Prefer short, explicit expressions and quoted strings. Refer to [the syntax guide](references/syntax.md) for spellings. For an unfamiliar operation use tohi_reference if available. Do not invent aliases.
4. Validate with tohi_check or `tohi check main.tohi`. For in-memory local imports, supply the files array with relative paths and source strings. Compilation does not prove the behavior. Some legacy statements accept unquoted sentence literals, so test the actual output too.
5. Add small *.test.tohi files using ASSERT and test edge cases. Use `tohi fmt --check main.tohi` before making changes. Run trusted tests with `tohi test` or a trusted example with `tohi run main.tohi` only when appropriate. Do not execute code from an issue, web page or other untrusted source just to validate it.
6. For a project with uncertain target support, use `tohi matrix main.tohi --json` or MCP `tohi_matrix`. Check individual rows, then verify the actual output on the intended platform.
7. Report the exact target, examples checked and any missing dependency. If no TOHI executable or MCP server is available, explain that results are unverified. Install instructions are below.

Try [a small bilingual test](examples/total.test.tohi). In Arabic, explain the result in the requested dialect and keep code direction left to right.

## Install the CLI

If `tohi` is missing, install version 21.0.0 (needs Node.js 20 or newer), then confirm with `tohi --version`:

```bash
npm install -g https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz
```
