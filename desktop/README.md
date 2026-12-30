# TOHI XS CODE 16.0.0 for Windows x64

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

Use an output filename that does not exist. The CLI also accepts biuld. In the editor use Ctrl+O, Ctrl+S, Ctrl+Shift+S, Ctrl+Space for completion, Ctrl+K for commands, Ctrl+B for Build, and F5 to run a Web VM preview. Save all edits before closing. The folder view lists up to 500 nested .tohi files. Use the CLI for ASK and batch tests.

## Export targets

### Android releases

### التوقيع التلقائي من الطرفية

تحتاج JDK 17 أو 21 وأدوات Android SDK 35 وBuild Tools 35.0.0. اضبط ANDROID_HOME وأضف java وkeytool إلى PATH. لبناء AAB نزّل [bundletool-all-1.18.3.jar](https://github.com/google/bundletool/releases/download/1.18.3) واحفظه باسم `bundletool.jar` داخل `.tohi` في مجلد المستخدم، أو حدّد مساره بمتغير TOHI_BUNDLETOOL.

إذا عندك تطبيق سابق، استعمل مفتاحه الأصلي في الإعدادات أدناه. للتطبيق الجديد نفّذ هذين الأمرين مرة واحدة في TOHI CMD على Windows. اختَر كلمة سر قوية واحتفظ بنسخة احتياطية من المفتاح وكلمة السر بمكانين آمنين.

```powershell
tohi signing init
tohi signing remember
```

الأمر الثاني اختياري، يحفظ كلمة السر مشفّرة لحسابك على Windows عبر DPAPI. البرامج العاملة بحسابك ممكن تستخدمها. لإزالة النسخة المحفوظة دون حذف المفتاح استخدم `tohi signing forget`. بعدها تقدر تبني وتوقّع تلقائيًا من الطرفية أو من Ctrl+B بالمحرر. التوقيع وحده ما ينشر التطبيق بالمتجر.

```powershell
tohi build main.tohi -t apk --release
tohi build main.tohi -t aab --release
```

الناتج `main-release.apk` و`main-release.aab`. الأول قابل للتثبيت مباشرة والثاني للرفع على Google Play. للنشر اختَر معرّفًا ثابتًا خاصًا بيك من أول إصدار، وزيد رقم الإصدار بكل تحديث. افحص متطلبات Google Play الحالية قبل الرفع.

### Build and sign from the terminal

Use the Windows distribution or substitute `node cli/tohi.cjs` from this checkout for `tohi`. Install JDK 17 or 21 on PATH and set ANDROID_HOME to an SDK containing platforms/android-35 and build-tools/35.0.0. For AAB, set TOHI_BUNDLETOOL to the absolute path of Google's standalone bundletool JAR or place it at ~/.tohi/bundletool.jar. Tested bundletool 1.18.3 SHA-256 is `a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29`.

For a new app, run `tohi signing init` once. This creates ~/.tohi/upload.p12 with alias tohi-upload and refuses to overwrite an existing file. Back up the key and password separately. On Windows, `tohi signing remember` protects the password for the current user via DPAPI for the default keystore. Use only on a trusted account. Run `tohi signing forget` to remove the stored password.

For an existing app use its original key or its registered Play upload key. Set TOHI_KEYSTORE to the JKS or PKCS12 path and TOHI_KEY_ALIAS to the alias. Supply TOHI_STORE_PASS via a secret manager or the environment. Set TOHI_KEY_PASS only if the key has a different password. Environment secrets can be inherited by child processes. Do not put them into project files, command arguments, or Git. In CI inject secrets only into trusted release jobs. For a custom keystore or a non-Windows host, use environment variables each session.

```sh
tohi build main.tohi -t aab --release --id org.example.myapp --version-code 2 --version-name 1.1 -o v2.aab
tohi build main.tohi -t apk --release --id org.example.myapp --version-code 2 --version-name 1.1 -o v2.apk
```

Use a unique lowercase application ID, keep it stable and increment the version code for updates. Defaults derive from the source filename with version 1 / 1.0. Existing files are never overwritten. The APK uses apksigner. AAB uses aapt2 protobuf resources, bundletool, JAR signing and strict signature validation. The APK without --release keeps debug signing. An AAB requires --release. The --fast flag checks compilation only. No signing, packaging or publication occurs in fast mode.

These apps run bundled TOHI bytecode in an offline Android WebView, minimum API 24, target API 35. Online libraries are unavailable. Check current Play target SDK, signing and policy requirements separately. With Play App Signing, the upload key and the key used for installed Play apps may differ.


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

Use ASCII function names, up to six i32 parameters and one return expression with nonnegative integer literals through 2147483647, parameters, calls and +, -, *, ==, !=, <, <=, > or >=. Arithmetic wraps modulo 2^32. Example files are in examples/systems. The s target can import a link-time function by declaring a separate line such as `# extern increment/1`. Link only trusted objects. Use the VM for general programs. With no kernel(), cell(x,y) returns one VGA text cell per position on an 80 × 25 screen. Otherwise the kernel target calls kernel() on a fixed 64 KiB stack, writes AL to VGA text memory and port 0xe9, and halts. Test it only in an emulator.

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

## Projects · المشاريع

Use TOHI CMD from a writable directory. Each template creates a new folder. Open main.tohi in the editor and press F5 for a graphical project. For the kernel, press Ctrl+B and select the experimental kernel target.

```powershell
tohi init relay --game
tohi test relay
tohi build relay -t html
tohi init cafe --app
tohi build cafe -t pwa
tohi init screen --kernel
tohi build screen -t kernel
```

استعمل جيب أو USE لاستدعاء ملف دوال من مجلد فرعي. عرّف موارد المشروع في رأس main.tohi من مجلد assets. افتح الملف من القرص حتى يعرف المحرر وين يلقى الموارد. تضمّن نسخة الويب الصور والأصوات والبيانات وقت البناء.

```tohi
USE "./logic/flight.tohi"
ASSET "./assets/ship.png" AS ship
CANVAS 480, 320
DRAW IMAGE ship AT 56, 140, 104, 68
```

Use ./assets/ for PNG, JPEG, WebP, WAV, MP3, OGG, JSON, CSV and UTF-8 TXT. JSON_PARSE converts JSON text. Declare up to 64 files, each at most 4 MiB, with 12 Mi characters total after encoding. Use trusted assets only. Source bundles retain asset paths. Web and mobile builds embed data. The terminal EXE supports data, not canvas rendering. Do not embed secrets.
