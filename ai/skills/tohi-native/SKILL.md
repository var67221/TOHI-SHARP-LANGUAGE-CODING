---
name: tohi-native
description: Check native eligibility, compile, test or port a TOHI# program for Linux x86-64 ELF and static SVG output. استخدمها عند طلب تجميع ملف توهي تنفيذي مستقل على لينكس.
license: MIT
---

# Native TOHI# programs

1. Identify architecture and expected output. This skill covers the default `linux` target, an x86-64 ELF. For other targets see "Other build targets" below. The compiler runs under Node or inside Studio. Its generated ELF uses direct Linux system calls and has no Node or browser dependency at runtime.
2. Read [the target limits](references/target.md). Keep browser interaction on the web host. If porting requires a behavioral change, describe it instead of silently dropping it.
3. Check with tohi_check and tohi_native_check if available, or `tohi check --native main.tohi` in the terminal. For a requested build, use `tohi build main.tohi -o sample.run` in a fresh output location. The asm command displays TOHI bytecode.
4. Inspect target and output type. A successful compile does not mean a program ran. Run binaries only when trusted and supported by the machine. For text compare `tohi run main.tohi` with `./sample.run`. Compare numeric results with tolerance for up to six printed fractional digits. For SVG inspect XML and render the drawing.
5. Report compile, execution and verification separately. Never invent speedups. Include source and any target-specific limitation.

Use [the numerical example](examples/native.tohi) for a smoke test. Current documentation at https://tohi-82x.pages.dev/native/.

## Other build targets

Use `tohi build main.tohi -t <target> -o <new path>`.

- `vm`, `html`, `source`, `asm` and `pwa` (a folder) export the program for the VM or web host.
- Use `tohi matrix main.tohi --json` or MCP `tohi_matrix` first. Read each check. A successful compile cannot certify a platform or package.
- `s`, `arm64`, `riscv64` and `wasm` support the i32 subset. Use ASCII function names with 0–6 parameters, locals, IF, REPEAT and explicit returns on every path. The assembly outputs need a linker and a host.
- Run `tohi init demo --systems` to start Monitor. Compile the same file with `-t console` for a WASM display and `-t kernel64` for the Multiboot long-mode image. Do not describe the browser as a boot test. Use `python tests/boot21.py` for QEMU validation in the repository.
- Keep kernel iteration counts literal and calls non-recursive. RAM_READ and RAM_WRITE accept indices 0..1023. The systems queue uses 0..65. See https://tohi-xs-code.pages.dev/systems/ for limitations.
- `kernel` uses the same subset and also needs `TEACH kernel()` or `TEACH cell(x, y)` for static output. Both kernel targets accept the interactive init/step/cell interface.
- `exe` is a Windows console build. Off Windows it needs `TOHI_WINDOWS_RUNNER` set to the distributed tohi.exe.
- `android` writes a project folder, not an APK. `apk`, `aab`, `ios` and `ipa` need their platform toolchains and signing where applicable.

## Install the CLI

If `tohi` is missing, install version 21.0.0 (needs Node.js 20 or newer), then confirm with `tohi --version`:

```bash
npm install -g https://tohi-xs-code.pages.dev/files/tohi-lang-21.0.0.tgz
```
