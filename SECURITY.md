# Security policy

Report a suspected vulnerability privately through [GitHub private reporting](https://github.com/var67221/tohi-lang/security/advisories/new) if enabled. If unavailable, open a minimal issue requesting a private contact channel. Do not include sensitive details, credentials or exploit code in public issues.

Review reports against the latest release and main. Include the relevant target, version, OS, observed impact and a minimal non-sensitive reproduction privately. No response time guarantee is offered.

## Trust boundaries

Run only programs you trust. The Node VM is not a security sandbox. Native executables run with the privileges of the invoking user. Programs can consume memory, CPU and output space. The browser preview is a sandboxed iframe, not isolation against resource exhaustion. Standalone exported HTML runs outside that iframe. Third-party Three.js scenes require a network request. Do not put secrets in examples, local drafts, URLs or issue attachments.

The language server compiles for diagnostics and does not run programs on file open. The VS Code extension requires workspace trust. Keep dependencies current and verify download checksums against a trusted source.

## Projects and assistants

- Imports resolve bundled source or relative .tohi files below the entry folder. Avoid opening untrusted directories in a privileged environment. Imported code is part of the program.
- The CLI test runner executes saved test files. In Studio, drafts and the previous project live in browser storage. Download separate source files before clearing site data. Browser storage may be unavailable or full.
- VS Code Web Preview compiles open buffers and runs the web VM in a sandboxed, network-restricted iframe. Keep automatic refresh disabled for untrusted code. Exported HTML is separate from that preview policy.
- MCP tools receive text and optional in-memory library sources. The service reads bundled resources, checks and formats source, and emits diagnostics or metadata. It does not run programs or expose a general filesystem API. Each request runs in a bounded worker. Treat compiler limits as safeguards against accidental load, with no guarantee of process isolation. Use the client’s privacy and trust settings before sending source.
- Review skill files and client configurations before installation. The installer refuses symbolic-link destinations and preserves modified files. The server requires no API token. Do not include private source, secrets or personal data in bug reports.

أرسل التفاصيل الحساسة عبر قناة خاصة. لا تنشر مفاتيح أو بيانات شخصية أو كودًا خاصًا في البلاغات العامة. راجع البرنامج ومكتباته قبل تشغيل أي ملف أو اختبار.

## TOHI# 20 execution controls

Use `tohi run --bounded demo.tohi` for reviewed terminal programs that might loop or flood the console. The parent starts a fresh process and passes a single regular source file up to 128 KiB over stdin. Only built-in modules are available. The compiler gets no resolver for local imports or assets. Input and wait instructions are disabled. The child stages at most 64 KiB of output, shares one million VM instructions across calls and has a 2.5 second process deadline including startup. The Node CLI requests a 96 MiB old-space limit. The standalone executable does not set that heap option. VM instruction counts exclude work inside host functions. The child runs as the same user. Use OS-level resource limits and isolation for untrusted code.

Use `--locked` on check, build, run, web, asm or bundle to verify imports under the entry directory’s `lib/` against `tohi.lock.json`. For each resolved library the compiler hashes the exact bytes it consumes. Use `tohi lib verify` to check even unused pins. Review and commit the lock file. Source outside lib/, assets, the entry and the compiler itself remain trusted. An attacker able to replace the lock can replace the library.

Preview trusted static folders only. The local server checks the request Host and any Origin headers and serves same-origin resources on loopback. Scripts in the served folder still execute in your browser.

## Systems and web applications in 21

The experimental kernel targets run privileged code in a VM or on a machine. Use an isolated emulator with no network or host disks. The compiler limits the reachable work of the i32 program and its call stack. The polling monitor itself runs until stopped. Only the long-mode entry maps code read-only and the stack, private data and VGA page non-executable. The block pool is an allocation convention within one program. It cannot isolate tasks or prevent a program from overwriting its own metadata.

A wasm-app build copies the HTML template you explicitly supply. Review it like any other web application. Its JavaScript runs with normal browser privileges when you open the output. For the bundled monitor the inputs are simulated. Its reported memory is its own pool, not the host's memory usage.
