---
name: tohi-native
description: Check native eligibility, compile, test or port a TOHI# program for Linux x86-64 ELF and static SVG output. استخدمها عند طلب تجميع ملف توهي تنفيذي مستقل على لينكس.
license: MIT
---

# Native TOHI# programs

1. Identify architecture and expected output. A TOHI# native build targets Linux x86-64 only. The compiler runs under Node or inside Studio. Its generated ELF uses direct Linux system calls and has no Node or browser dependency at runtime.
2. Read [the target limits](references/target.md). Keep browser interaction on the web host. If porting requires a behavioral change, describe it instead of silently dropping it.
3. Check with tohi_check and tohi_native_check if available, or `tohi check --native main.tohi` in the terminal. For a requested build, use `tohi build main.tohi -o sample.run` in a fresh output location. The asm command displays TOHI bytecode.
4. Inspect target and output type. A successful compile does not mean a program ran. Run binaries only when trusted and supported by the machine. For text compare `tohi run main.tohi` with `./sample.run`. Compare numeric results with tolerance for up to six printed fractional digits. For SVG inspect XML and render the drawing.
5. Report compile, execution and verification separately. Never invent speedups. Include source and any target-specific limitation.

Use [the numerical example](examples/native.tohi) for a smoke test. Current documentation at https://tohi-82x.pages.dev/native/.
