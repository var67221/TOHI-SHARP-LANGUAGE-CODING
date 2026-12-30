# Contributing to TOHI#

Start with a small .tohi file and the output you expect. Include the target, operating system, version and command. Reports and pull requests in English or Arabic are welcome. Follow [SECURITY.md](SECURITY.md) for sensitive issues.

نرحب بالمساهمات بالعربية والإنجليزية. أرفق مثالًا قصيرًا مع إصدار الأدوات والنتيجة المتوقعة والفعلية. وضّح إن كنت تستعمل المتصفح أو الطرفية أو ملف Linux.

## Layout

| Path | Responsibility |
| --- | --- |
| compiler/ | Lexer, parser, static linker, libraries, optimizer, bytecode definitions and compiler services |
| vm/ | Stack VM and browser host |
| native/ | ELF emitter, assembly output and math routines, native tests and Studio builder |
| cli/, language-server/ | Command line, editor preview and stdio LSP |
| ai/ | Project skills, installation, fixed MCP resources, stdio service and client examples |
| editors/ | VS Code, Tree-sitter, Zed, Vim, Neovim, Emacs, Sublime Text and TextMate packaging |
| studio/src/ | IDE template, workspace, guide, localization and keyboard assistance |
| design/ | Shared Material color roles, typography, icons and licenses |
| site/, docs/ | Static website generator, bilingual guides and implementation notes |
| examples/, tests/ | Runnable fixtures and regression suites |

## Local checks

For all targets use Linux x86-64, Node.js 22 or 24 with npm, GNU binutils, unzip and Python 3.10+. The core CLI also runs on Node 20. Use a virtual environment for Python dependencies.

```sh
npm test
npm ci --prefix design
npm run build --prefix design
python3 native/build.py
npm run test:native
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/studio.py
python3 tests/workspace.py
```

Edit the shared sources, then regenerate and commit the design assets, studio/index.html and native/runtime.json. Keep existing syntax and opcode numbers compatible. Compare behavior on both VM paths. For native changes check actual executable results. Run trusted fixtures only. Studio and site tests serve local assets to a browser through Playwright.

## Reproduce downloads and the website

```sh
npm ci --prefix editors/vscode
npm run package --prefix editors/vscode
python3 scripts/editor-pack.py
node editors/vscode/test/textmate.cjs
python3 tests/preview.py
npm pack --pack-destination dist
python3 site/build.py
python3 tests/distribution.py
python3 tests/site.py
python3 -m http.server 4173 --directory dist/public
```

Serve only dist/public. The distribution test verifies all nine checksums, inspects the archives, installs the CLI without network access and builds a trusted starter in a temporary folder. The site test checks all public routes, responsive layouts, discovery metadata, clipboard behavior and code transfer to Studio. The browser may use a system Chromium if present.

To update the native illustrations, build the corresponding source file in examples and redirect the executable's output to site/tigris.svg, site/bloom.svg or site/dunes.svg. Regenerate the social card with `python3 scripts/social.py`. The native suite compares all three illustrations with the checked-in files.

## Editor integrations

On a Linux desktop, run `npm run test:host --prefix editors/vscode`. Use xvfb-run on a headless host. The official runner downloads the pinned editor. Set VSCODE_TEST_VERSION to test another release. CI checks VS Code 1.100.3 and 1.106.3, including diagnostics, preview and the quick fix.

For Neovim 0.11+ put tohi-lsp on PATH and run `nvim --headless -u NONE -l tests/neovim.lua`. For Emacs with Eglot, run `emacs -Q --batch -L editors/emacs -l tests/emacs.el`. Zed development builds require Rust and the wasm32-wasip2 target. See [editor setup](editors/README.md) and [the grammar notes](editors/tree-sitter-tohi/README.md). When updating the grammar, first commit its generated files and then update the pinned revision in editors/zed/extension.toml.

## Review and releases

Explain changes to syntax and targets, add a regression case and update examples and bilingual documentation. Avoid committing local drafts, credentials, node_modules or executables. Report the input, host, mode, timing boundaries and variability for any performance measurements.

Maintainers can run **Attach verified release files** on main for an existing tag. Review and commit the matching releases/TAG/SHA256SUMS before dispatch. The workflow downloads the official distribution, checks every digest, then attaches all packages and the checksum manifest without replacing existing assets. It does not publish to npm or an editor marketplace.
