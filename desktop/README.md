# TOHI XS CODE 1.0.1 for Windows x64

## ابدأ هنا

شغّل TOHI XS CODE.exe من مجلد التطبيق كاملًا أو من قائمة ابدأ بعد التثبيت. في النسخة المحمولة فكّ الضغط أولًا. اختر «عربي» من أعلى النافذة. اضغط F5 لتشغيل مثال الميزانية. الناتج المتوقع 26000. استخدم Ctrl+K للأوامر وCtrl+B للتصدير. ملفات الأمثلة تُفتح كنسخ جديدة. احفظها بمجلدك.

افتح TOHI CMD من قائمة ابدأ أو شغّل TOHI CMD.cmd. الأداة tohi.exe تعمل وحدها على Windows x64 ولا تحتاج تثبيت Node.js. اختَر مجلدًا عندك صلاحية الكتابة فيه. ما نعدّل PATH العام. لا تشغّل ملفات مجهولة المصدر.

TOHI Intelligence يرسل السؤال إلى المزود المختار عبر الإنترنت عند الضغط على الإرسال. افتراضيًا ما يُرسل كود. عند تفعيل «أرفق الكود» يرسل الجزء المحدد أو الملف المفتوح كاملًا إذا ما محدد شيء. لا ترفق أسرارًا. خيار «تعديل» يقترح استبدال الملف كاملًا بعد فحص الترجمة. راجع الاقتراح بنفسك، نجاح الترجمة ما يضمن صحة البرنامج. التطبيق ما يشغّل أو يحفظ التعديل تلقائيًا. حساب Cloudflare مشترك بحصة محدودة. للإعدادات المخصصة اختر Custom provider ثم عنوان HTTPS كاملًا، اسم النموذج ومفتاح الجلسة.

## First run

Extract the entire portable folder before starting the desktop app. The separate tohi.exe is a self-contained terminal tool. The unsigned installer is per-user. It adds Start menu shortcuts, not a global PATH change. Use the TOHI CMD shortcut or call the executable by its full path. From PowerShell in the portable folder:

```powershell
.\tohi.exe init hello
.\tohi.exe run hello\main.tohi
.\tohi.exe test hello
.\tohi.exe build hello\main.tohi --fast --json
.\tohi.exe build hello\main.tohi -t exe -o hello\hello.exe
.\hello\hello.exe
.\tohi.exe build examples\tigris.tohi -t html -o sunset.html
```

Use an output filename that does not exist. The CLI also accepts biuld. In the editor use Ctrl+O, Ctrl+S, Ctrl+Shift+S, Ctrl+Space for completion, Ctrl+K for commands, Ctrl+B for Build, and F5 to run a Web VM preview. Save all edits before closing. The folder view lists up to 500 top-level .tohi files. Use the CLI for ASK and batch tests.

## Export targets

| Target | Output and limits |
|---|---|
| exe | Portable Windows x64 **console** EXE with bundled TOHI bytecode VM and Node runtime. No host installation. The runtime adds about 97 MiB. Use HTML for graphics. |
| linux | Native Linux x86-64 ELF for the supported numerical and SVG subset. Default CLI build target. |
| html, pwa | Standalone web page or folder with a service worker. Serve the folder over HTTPS or localhost. Optional 3D libraries require network access. |
| source, asm, vm | Bundled source, VM instruction listing or JSON bytecode for inspection. |
| android | Android Studio project folder. Use Gradle 8.9 and JDK 17. |
| apk | Debug APK with an offline WebView. Install JDK 17 or newer and Android SDK platform 35 and Build Tools 35.0.0. Set ANDROID_HOME to the SDK, put java and keytool on PATH and restart the editor. A local debug keystore is created in ~/.tohi/debug.p12 using the standard public debug password. Never use it for production. |
| ios | SwiftUI and WKWebView project folder with project.yml. Run xcodegen generate on macOS, choose a team in Xcode and archive the app. |
| ipa | CLI on macOS only from source, using Xcode, XcodeGen, existing signing credentials, TOHI_APPLE_TEAM and an absolute TOHI_EXPORT_PLIST. Untested on Apple hardware. |
| s | GNU x86-64 System V assembly for pure functions. Not the Windows x64 calling convention. |
| wasm | Standalone WebAssembly i32 exports. |
| kernel | Experimental 32-bit x86 Multiboot ELF demonstrating a character output in QEMU. No OS services or bootable disk installer. |

Mobile targets wrap the Web VM, do not expose privileged JS bridges and do not support online libraries. For mobile builds use --id org.example.demo to set a unique bundle identifier. Use a unique ASCII filename for each app if using automatic IDs.

## Systems

Use ASCII function names, up to six i32 parameters and one return expression with nonnegative integer literals through 2147483647, parameters, calls and +, - or *. Arithmetic wraps modulo 2^32. Example files are in examples/systems. The s target can import a link-time function by declaring a separate line such as `# extern increment/1`. Link only trusted objects. Use the VM for general programs. The kernel target calls kernel() on a fixed 64 KiB stack, writes AL to VGA text memory and port 0xe9, and halts. Test it only in an emulator.

```sh
tohi build examples/systems/core.tohi -t wasm -o core.wasm
tohi build examples/systems/core.tohi -t kernel -o core.elf
qemu-system-i386 -kernel core.elf -display none -debugcon stdio -no-reboot
tohi build examples/systems/bridge.tohi -t s -o bridge.s
gcc -c bridge.s examples/systems/increment.S
```

## Agent integration

Fast mode checks compilation in memory. No program runs and no output is created. For apk, ios, ipa, android, pwa and html this checks the language front end only. For exe it checks VM console compatibility. It does not probe SDKs or signing. Omit --fast to produce a file. A nonzero exit indicates failure.

```powershell
$result = .\tohi.exe build hello\main.tohi -t exe --fast --json | ConvertFrom-Json
if (!$result.ok) { $result.diagnostics }
'SAY 42' | .\tohi.exe build - --fast --json
```

For Codex, replace the example path with the installed absolute path in your MCP configuration.

```toml
[mcp_servers.tohi]
command = 'C:\Users\YOU\AppData\Local\Programs\TOHI XS CODE\tohi.exe'
args = ["mcp"]
```

Other clients can launch the same command with stdio. The read-only tool tohi_build_check accepts source, target (vm, linux, exe, s, wasm or kernel), and optional in-memory files. The tool cannot write executables. Use PowerShell with an explicit destination for actual builds.

## Intelligence

Use `tohi agent "Print 42"` for a new draft checked by the compiler. It can retry once, sending its own draft and the compiler message back to the chosen provider. It does not read project files, write or execute the draft. Review results for logic errors. Run `tohi ask "Explain TEACH"`. The built-in provider uses a shared Cloudflare Worker with ten selectable models. No personal API key is required. The Worker limits traffic to 4 requests per IP per minute, 8 requests globally per minute and 80 per UTC day. Availability and rate limits may change. A failed upstream request can count toward the quota. Only the question, TOHI guidance and explicitly attached code are sent. The Worker stores counters only. Provider processing policies apply.

GPT-OSS 120B (oss) is the default. Select a model in the Intelligence panel. The desktop remembers the last built-in model locally. Run `tohi models` to see the bundled list. Pass `--model ID` immediately after ask or agent to override TOHI_MODEL for one request.

اختَر النموذج من القائمة فوق مربع السؤال. يحفظ المحرر آخر نموذج Cloudflare محليًا. حصة الاستخدام مشتركة بين النماذج. إذا اخترت مزوّدًا مخصصًا تُرسل الطلبات إلى العنوان الذي أدخلته.

```powershell
tohi models
tohi ask --model llama "Explain TEACH"
tohi agent --model oss "Print 42 using SAY"
```

 For a separate OpenAI-compatible provider set TOHI_ENDPOINT to a complete HTTPS chat completions URL, TOHI_MODEL to its model ID and TOHI_API_KEY through your local secret store. HTTP is allowed only on loopback. The desktop uses its own Preferences fields and keeps the key in memory until closed. Do not put keys in source code. Local edit, build and run work offline.

[Language guide](https://tohi-xs-code.pages.dev/reference/) · [بالعراقي](https://tohi-xs-code.pages.dev/ar/iraqi-arabic/) · [Source](https://github.com/var67221/tohi-lang)
