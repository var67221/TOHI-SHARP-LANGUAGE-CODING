# Editor support for TOHI#

[البداية بالعربية](https://tohi-82x.pages.dev/ar/tools/) · [Downloads](https://tohi-82x.pages.dev/downloads/) · [CLI setup](https://tohi-82x.pages.dev/getting-started/)

Use UTF-8 and the extension `.tohi`. Open only trusted projects. All packages are direct downloads from the project.

| Editor | Installation | Features |
| --- | --- | --- |
| VS Code desktop 1.90+ | [VSIX](https://tohi-82x.pages.dev/files/tohi.vsix) | Bundled compiler, server, web preview, commands, snippets, AI integration |
| Zed | [Development source](https://tohi-82x.pages.dev/files/tohi-zed.zip) | Tree-sitter highlighting, file detection and LSP adapter |
| Vim | [Vim pack](https://tohi-82x.pages.dev/files/tohi-vim.zip) | Highlighting, file settings and CLI commands |
| Neovim 0.11+ | Same pack with `neovim/tohi.lua` | Vim support and LSP |
| Emacs | [Major mode](https://tohi-82x.pages.dev/files/tohi-emacs.zip) | Highlighting, indentation, CLI bindings and Eglot registration |
| Sublime Text | [Package](https://tohi-82x.pages.dev/files/tohi-sublime.zip) | Syntax, completions, check, run and build variants |
| JetBrains IDEs with TextMate Bundles | [TextMate bundle](https://tohi-82x.pages.dev/files/tohi-textmate.zip) | Highlighting only |

## VS Code

Use **Extensions → … → Install from VSIX**. Open a trusted folder, select a `.tohi` file and open the command palette. Try **TOHI# → Open Web Preview** or run `code --install-extension tohi.vsix` to install from the terminal. See the [extension manual](https://github.com/var67221/tohi-lang/tree/main/editors/vscode). The publisher ID is packaging metadata. No Marketplace account or store listing is required.

The extension bundles the CLI and language server. Web Preview uses open buffers and blocks network requests. The terminal commands run saved sources. Save changes to imported modules before running or building from disk. Check Native Compatibility uses the Linux x86-64 emitter without creating a file. MCP provider support starts at VS Code 1.101 and is opt-in.

## Zed

Install the CLI so `tohi-lsp` is on PATH. Extract the kit, choose **Install Dev Extension** in Zed and select the directory containing `extension.toml`. Git, Rust via rustup, the wasm32-wasip2 target, a WASI toolchain and network access are needed for the initial build. See the [Zed guide](https://github.com/var67221/tohi-lang/tree/main/editors/zed). The extension references a pinned Tree-sitter grammar revision. Distribution is through a development kit.

## Vim and Neovim

Copy the contents of `vim/` to `~/.vim/pack/tohi/start/tohi/` or `~/.local/share/nvim/site/pack/tohi/start/tohi/`. Enable filetype plugins and syntax. With the CLI on PATH, save the file and use `:TohiCheck`, `:TohiCheckNative`, `:TohiRun`, `:TohiBuild`, `:TohiWeb`, `:TohiBundle`, `:TohiAsm` or `:TohiTest`. In Neovim 0.11+ put `neovim/tohi.lua` in your config directory and load it once from init.lua.

```lua
dofile(vim.fn.stdpath('config') .. '/tohi.lua')
```

## Emacs

Put `tohi-mode.el` on your load path, evaluate `(require 'tohi-mode)` and open a `.tohi` file. Use **M-x eglot** with `tohi-lsp` on PATH. C-c C-c checks, C-c C-n checks native compatibility, C-c C-r runs and C-c C-b builds the saved program.

## Sublime Text

Choose **Preferences → Browse Packages** and copy the extracted `TOHI` directory there. Reopen a .tohi file. Select **Tools → Build System → TOHI**. The default action checks the file. Use **Build With** to run tests or select another output. Commands use the separately installed CLI.

## JetBrains and TextMate

With the TextMate Bundles plugin enabled, add the extracted `TOHI.tmbundle` under **Settings → Editor → TextMate Bundles**. The bundle ships a TextMate syntax grammar. It provides no IntelliJ-specific code model or run configuration. The XML grammar is tested with vscode-textmate and Oniguruma. Individual JetBrains hosts need separate validation.

## Visual Studio IDE

Visual Studio 2022 has a different extension host and VSIX schema. A dedicated Windows adapter could register a .tohi content type and launch the stdio server via Microsoft.VisualStudio.LanguageServer.Client. That requires a Visual Studio SDK project and integration tests on Windows. This release provides no Visual Studio IDE extension. Use the CLI in its terminal. Install the VSIX only in VS Code.

## Other LSP clients

Start `tohi-lsp` or `tohi lsp` on stdio. Select language ID `tohi`, UTF-16 positions and full-document sync. Supported requests include completion, hover, signatures, document symbols, definitions, references, folding, formatting and compiler-verified fixes for missing block endings. Navigation follows the open entry file and its imports. Diagnostics show the first compiler error. Legacy unquoted text may be read as a string. The server does not execute files on open.
