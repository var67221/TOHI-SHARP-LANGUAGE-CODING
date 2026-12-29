# Editor support for TOHI#

## Visual Studio Code desktop

Install the [VSIX](https://tohi-82x.pages.dev/files/tohi.vsix) with **Extensions → … → Install from VSIX**. See the [extension manual](vscode/README.md). Build locally with Node 22 or 24 and npm using `cd editors/vscode && npm ci && npm run package`. The package includes the CLI, VM and stdio server. The publisher ID is package metadata, not a verified Marketplace identity.

## Vim and Neovim

Copy the contents of [vim](vim) under `~/.vim/pack/tohi/start/tohi/` or `~/.local/share/nvim/site/pack/tohi/start/tohi/`. Enable filetype plugins and syntax. Save before running `:TohiCheck`, `:TohiRun` or `:TohiBuild`. They use the installed CLI on PATH. For Neovim 0.11+ load [tohi.lua](neovim/tohi.lua) from your config to start `tohi-lsp` automatically. Only run trusted files.

## JetBrains IDEs

Extract the [TextMate bundle](https://tohi-82x.pages.dev/files/tohi-textmate.zip). With the TextMate Bundles plugin enabled, add the extracted `TOHI.tmbundle` under Settings → Editor → TextMate Bundles. This distributes highlighting only. It is not a JetBrains plugin or a Marketplace listing.

## Visual Studio IDE and Zed

Visual Studio 2022 uses a different extension host and VSIX schema from VS Code. A Windows adapter could register a .tohi content type and start the stdio server via Microsoft.VisualStudio.LanguageServer.Client. It needs a Visual Studio SDK project, supported Windows host and integration tests before distribution. Do not install the VS Code package into Visual Studio.

Zed requires a Tree-sitter grammar for first-class language highlighting and an extension adapter for LSP integration. The CLI can run in Zed's terminal today. There is no packaged Zed adapter. The TextMate bundle and Neovim configuration have not been host-tested.

## Other clients

Start `tohi-lsp` (or `tohi lsp`) on stdio. Use the language ID `tohi` and UTF-16 positions. The server implements full-document sync, compiler diagnostics, folding, formatting, hover and completion. It does not execute editor buffers. Completion is keyword and document based. Compiler diagnostics generally report the first error. Bare text accepted by the language as a string is not necessarily a diagnostic.
