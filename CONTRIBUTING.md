# Contributing to TOHI#

Start with a small .tohi file and the output you expect. Include the exact runtime, OS, version and command. Reports and pull requests in English or Arabic are welcome. Follow [SECURITY.md](SECURITY.md) for sensitive issues.

## Layout

| Path | Responsibility |
| --- | --- |
| compiler/ | Lexer, statement parser, AST optimizer, bytecode definitions and compiler services |
| vm/ | Stack machine and web host |
| native/ | ELF emitter, assembly routines and native tests |
| cli/, language-server/ | Terminal interface and stdio LSP |
| editors/ | VS Code, Vim, Neovim and TextMate packaging |
| studio/ | Official IDE and its source templates |
| site/, docs/ | Static website generator and language notes |
| examples/, tests/ | Runnable fixtures and regression suites |

## Local checks

Use Linux x86-64 with Node.js 22 or 24, npm, GNU binutils and Python 3.10+. The core CLI works with Node 20+. Use a virtual environment for Python dependencies.

```sh
npm test
python3 native/build.py
npm run test:native
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/studio.py
```

Edit shared modules or templates, then regenerate and commit studio/index.html and native/runtime.json. The original syntax and opcode numbers should remain compatible. Compare behavior on both VM hosts. For a native change include checks on actual ELF output. Use only trusted fixtures when running or compiling programs.

## Reproduce downloads and website

```sh
npm ci --prefix editors/vscode
npm run package --prefix editors/vscode
python3 scripts/editor-pack.py
npm pack --pack-destination dist
python3 site/build.py
python3 tests/site.py
python3 -m http.server 8000 --directory dist/public
```

Serve dist/public as the site root. Do not deploy the repository root. To regenerate the Dunes artwork, build examples/dunes.tohi with the CLI and redirect the output of its ELF to site/dunes.svg. Then run python3 scripts/social.py. Keep the website, language reference and examples aligned in both directions.

For a VS Code extension-host test on a Linux desktop, run `npm run test:host --prefix editors/vscode`. This test downloads a pinned VS Code version with the official test runner. For a headless host use xvfb-run. Package tests are independent of Marketplace access.

## Review guidelines

Write a focused change, include a regression case, explain any syntax changes and link the relevant documentation. Do not commit secrets, local drafts, node_modules or generated executable files. Time measurements must report the input, host, execution mode and timing boundaries.

## Release attachments

Maintainers can run **Attach verified release files** from the Actions tab on main. Use an existing release tag. Review and commit the matching `releases/<tag>/SHA256SUMS` before dispatch. The job downloads the official distribution, requires every digest to match, and uploads the packages and checksum manifest without replacing assets. It does not publish to npm or an editor marketplace.
