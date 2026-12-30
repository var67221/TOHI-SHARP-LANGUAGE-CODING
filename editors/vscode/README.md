# TOHI# Language Support

Official VS Code extension for the [TOHI# Programming Language](https://tohi-82x.pages.dev/). Supports English, Arabic and Iraqi Arabic in `.tohi` files.

1. In VS Code 1.90 or later, open **Extensions → … → Install from VSIX** and select `tohi.vsix`.
2. Open a trusted folder and save a file as `hello.tohi`.
3. Enter `گول "هلا"` and run **TOHI#: Run in VM** from the command palette.

The extension includes the compiler, CLI and stdio language server. It provides highlighting, completion, snippets, hover, block folding, document formatting and syntax diagnostics. Run, check, disassemble, export HTML or compile to Linux x86-64 without a separate installation. Run uses the output channel with a 30-second limit and no interactive stdin. Use the terminal CLI for ASK and HTML export for browser APIs. Select new filenames when exporting.

افتح مجلدًا موثوقًا، ثبّت ملف VSIX من قائمة الإضافات، ثم افتح ملفًا بامتداد .tohi واستخدم أوامر TOHI# من لوحة الأوامر. يدعم الخادم صيغ العربية والعراقية والإنجليزية.

This package targets Visual Studio Code desktop. No Visual Studio IDE package or Marketplace listing is implied.

## New in 15

* **Open Web Preview** (Ctrl+Alt+P or Cmd+Alt+P) uses the editor buffer, even before saving. Re-run the command to refresh or opt into `tohi.preview.autoRefresh`. Close the tab or choose **Stop Web Preview** to stop. The isolated preview blocks network loads, including the optional 3D CDN. Export HTML for those examples.
* **Check Native Compatibility** builds a Linux x86-64 program in memory and reports its output kind and byte count. A successful check writes no file and executes no user code.
* Use Ctrl+. or Cmd+. on an unclosed block to review compiler-verified endings. English and Arabic command labels follow the editor's locale.
* Follow a function with F12, inspect references in the current program and its imports, open the document outline or request parameter hints.
* **Bundle Program with Libraries** creates portable source. **Run Tests in This Folder** runs trusted, saved *.test.tohi files.
* **Install AI Skills in Project** writes the selected client's project skill files. It preserves existing edits.
* On VS Code 1.101 or newer with MCP server providers, enable `tohi.mcp.enabled` in user settings to offer the read-only compiler to Chat. Your editor controls server trust and tool calls. The tools check supplied source and return diagnostics, formatting or bytecode. They do not run programs.

من لوحة الأوامر اختَر Open Web Preview لمعاينة الملف حتى قبل الحفظ. اضغط F12 للانتقال لتعريف الدالة. التحديث التلقائي وربط أدوات المحادثة اختياريان. يستعمل أمر التثبيت مجلد مهارات خاصًا بالمشروع.
