# Security policy

Report a suspected vulnerability privately through [GitHub private reporting](https://github.com/var67221/TOHI-SHARP-LANGUAGE-CODING/security/advisories/new) if enabled. If unavailable, open a minimal issue requesting a private contact channel. Do not include sensitive details, credentials or exploit code in public issues.

Review reports against the latest release and main. Include the relevant target, version, OS, observed impact and a minimal non-sensitive reproduction privately. No response time guarantee is offered.

## Trust boundaries

Run only programs you trust. The Node VM is not a security sandbox. Native executables run with the privileges of the invoking user. Programs can consume memory, CPU and output space. The browser preview is a sandboxed iframe, not isolation against resource exhaustion. Standalone exported HTML runs outside that iframe. Third-party Three.js scenes require a network request. Do not put secrets in examples, local drafts, URLs or issue attachments.

The language server compiles for diagnostics and does not run programs on file open. The VS Code extension requires workspace trust. Keep dependencies current and verify download checksums against a trusted source.
