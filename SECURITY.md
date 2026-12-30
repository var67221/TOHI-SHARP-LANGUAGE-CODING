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
