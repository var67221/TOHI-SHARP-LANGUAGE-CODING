# TOHI# 21 · Integration / التكامل

Install [Windows x64 tools](https://github.com/var67221/tohi-lang/releases/download/v21.0.0/TOHI-21-Windows-x64.exe) and start **TOHI CMD**. The unsigned per-user installer includes Node in the executable. It registers the install directory on your user PATH. Reopen CMD or PowerShell after installation. Try `tohi version` and [TOHI DESIGN](docs/design.md).

On Windows, use **New → TOHI# Source File**. Double-click uses Notepad unless another app owns the extension. **Check with TOHI#** compiles without running. Select a project folder → Show more options → **TOHI# project icon**. This creates a hidden desktop.ini only when absent and marks the folder read-only for Explorer. To undo, remove only the generated desktop.ini and restore the original folder attributes. Refresh Explorer after changes. Windows default-app choices and existing folder customization take priority.

ثبّت الأدوات وافتح TOHI CMD من قائمة ابدأ. اختر **جديد** ثم ملف TOHI#، أو افتحه في VS Code. لتغيير أيقونة مجلد محدد استعمل القائمة الكلاسيكية للمجلد. إذا عندك تخصيص سابق ما نكتب فوقه. الحذف من التطبيقات المثبتة يزيل التكامل ويترك مشاريعك وملفات تخصيص المجلدات.

## Terminal and CI

Use Node.js 20+ for the npm build. From a checkout, use `npm install -g .` or run `node cli/tohi.cjs` directly. With the standalone Windows build, skip npm.

```sh
tohi init hello
cd hello
tohi check main.tohi
tohi run main.tohi
tohi test
tohi test --changed
tohi build main.tohi --fast --json
tohi lsp
```

Install [VS Code support](https://github.com/var67221/tohi-lang/releases/download/v21.0.0/tohi.vsix) via Install from VSIX. Other clients can run `tohi lsp` over stdio with language ID `tohi`. See [editors](editors/README.md) and [MCP](ai/README.md). For GitHub Actions use [the example workflow](examples/tohi-ci.yml) in a trusted TOHI project. Review third-party code before running tests.

## Guard and verify

```tohi
LET month BE 8
GUARD month IN 1..12
احصر month بين 1..12
خلي بحدود month بين 1..12
SAY month
```

Each spelling checks a binding at that statement via ASSERT on the VM or Linux native numeric subset. Bounds are inclusive safe integer literals. Reversed bounds fail compilation. The VM uses existing comparison semantics, including coercion. No static type or lasting constraint is introduced.

Run `tohi probe examples/verify/square.tohi squareOK 100 17` from this repository. Use a deterministic unary predicate without input or side effects. Cases begin with 0, 1, -1, 32767 and -32768, then seeded signed 16-bit samples. Each trial recompiles and runs the module. False results trigger a greedy reduction toward zero. A counterexample is evidence of a failure, and a pass covers only sampled values.

`tohi test --changed` checks hashes of successful tests, imported files and explicit assets in .tohi-tests.json. Delete this cache if untrusted. Use full `tohi test` in CI and for time-dependent tests. The cache does not track the environment or changes to the compiler within the same version.

لفحص القيم استخدم احصر أو خلي بحدود. التحقق يصير عند الوصول للسطر. أمر probe يختبر دالة رقمية بمدخلات قابلة لإعادة التجربة، وأمر test --changed يتابع ملفات الاختبار واعتماداتها. شغّل الاختبارات الكاملة قبل النشر.

## Downloads

Review windows/Review-Downloads.ps1 before running it. Running the script with no arguments only lists exact duplicates and TOHI versions. With -Recycle, type YES separately per duplicate to move it to the Windows Recycle Bin. Different versions are listed for manual review only.

## TOHI# 21 checks for CI and agents

Run `tohi build main.tohi --locked --fast --json` for a compile-only VM check with verified lib/ imports. Use `-t linux` to check the native subset. For a separate, reviewed terminal example without project imports run `tohi run --bounded sample.tohi`. [Execution limits](SECURITY.md) · [Benchmark procedure](benchmarks/README.md) · [TOHI DESIGN 2](docs/design.md)

## TOHI# 21 systems workflow

Run `tohi init lab --systems`, then `tohi matrix lab --json`. From an MCP client call `tohi_matrix` with the source text. Inspect the per-target checks. For a CI gate run `tohi build lab -t kernel64 --fast --json`. This compiles without executing the kernel. Run the [boot and ABI checks](docs/systems.md) for execution evidence.
