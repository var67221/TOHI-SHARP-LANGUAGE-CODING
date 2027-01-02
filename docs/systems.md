# TOHI# 21 · Systems programming

[Run the dashboard](https://tohi-xs-code.pages.dev/monitor/) · [بالعربي](https://tohi-xs-code.pages.dev/ar/systems/) · [Monitor source](../examples/systems/monitor.tohi) · [Toolchain tests](../tests/boot21.py)

The same TOHI# functions implement a three-worker round-robin scheduler for an experimental kernel, a WebAssembly terminal and a browser dashboard. The three tasks filter a signal, count values of 192 or higher and compute a moving sum over 32 samples. The input is deterministic. Each turn processes eight samples from one worker. After 36 turns the three results are 113, 24 and 3792. All three blocks have been released. The browser renders the state of that WebAssembly instance. It does not inspect your machine.

## Build and run

Start in an empty folder with the 21 CLI on PATH.

```sh
tohi init lab --systems
cd lab
tohi matrix main.tohi --json
tohi build main.tohi -t wasm-app --template dashboard.html.in
tohi build main.tohi -t console
tohi build main.tohi -t wasm
tohi build main.tohi -t kernel
tohi build main.tohi -t kernel64
qemu-system-x86_64 -cpu max -m 32M -nic none -kernel main.x64.elf
```

Open main.app.html for the dashboard, or main.console.html for the display. Add `?lang=ar` for Arabic. To capture a dashboard snapshot, select JSON. A custom HTML template must contain exactly one `__WASM__` marker for the base64 module. Review the template before opening it.

The kernel accepts Space to advance one turn, B for six, Enter to complete and R to reset. For a serial-only session add `-display none -monitor none -serial stdio` to QEMU. COM1 uses 115200 8N1. A repaint emits 25 rows of 80 character bytes followed by LF per row. Use a serial terminal that converts LF to CRLF if necessary. Exit by terminating the emulator. Use a new output path for each build.

![TOHI# System Monitor in QEMU](monitor.png)

## Target contracts

| Target | Result | Prerequisites and scope |
| --- | --- | --- |
| kernel | Multiboot v1 ELF32 for protected-mode x86 | BIOS PC, 80×25 VGA text mode, emulator recommended |
| kernel64 | Multiboot v1 ELF32 loader, execution in x86-64 long mode | CPU supporting long mode and NX. The source arithmetic remains i32 |
| wasm | WebAssembly binary with function exports | No WASI, browser APIs or JS imports required |
| console | Single offline HTML with WASM and 80×25 display | Interactive interface below, ASCII and selected block glyphs |
| wasm-app | Single HTML with WASM embedded in a supplied template | Browser host and bindings supplied by template author |
| s | x86-64 System V assembly | GNU assembler syntax, host and linker required |
| arm64 | AAPCS64 assembly | AArch64 assembler, host and linker required |
| riscv64 | RV64IM-compatible integer assembly | RISC-V 64 ABI, host and linker required |

The separate default linux backend uses binary64 and generates executable Linux x86-64 programs. It does not implement the private i32 RAM intrinsics. The CLI matrix checks compilation on ten targets. The exe row checks VM terminal compatibility only. Assembly rows emit text. Packaging, linking and booting are separate tests. An overall successful matrix means at least one target compiled. Gate CI on the individual target or run `tohi build main.tohi -t kernel64 --fast --json`.

## Program interface

- Use unique ASCII function names, up to six parameters, no top-level statements, explicit i32 returns on every path. Local identifiers can be Arabic. Use LET, NOW, IF, ELSE, REPEAT, ternary selection, comparisons, addition, subtraction, multiplication and the six bit operations. Arithmetic wraps to signed 32 bits. Unsupported syntax fails during compilation.
- REPEAT evaluates the count once. Non-positive counts run zero times. For kernels and the console, use literal counts up to 65535 and acyclic calls. Static limits include 96 slots per function, a 64 KiB stack with a 64,000-byte analysis limit, a 512 KiB image and conservative IR work estimates of 2 million per function and 20,000 per cell. These estimates are not cycle budgets.
- Use `kernel()` to emit one character or `cell(x,y)` to paint once. For an interactive program implement `init()` returning the initial i32 state, `step(state,key)` returning the next state, and `cell(x,y,state)` returning a VGA word. The low byte selects a character. Bits 8–11 select the foreground and 12–14 the background. Keep cell free of side effects. The host handles keyboard and serial polling. PS/2 make codes are set 1, for example 57 for Space.
- The kernel host is a small assembly entry and device loop. The compiler emits machine code for the TOHI# functions directly. The x86-64 entry checks CPU capabilities, constructs 4 KiB page tables, enables write protection and NX and leaves a guard below the stack unmapped. See [start.S](../native/targets/start.S) and [the emitter](../native/targets/kernel.cjs). The kernel is experimental. It has no process isolation, filesystem, preemption, multiprocessor scheduler, general device drivers or UEFI loader.
- `RAM_READ(i)` and `RAM_WRITE(i,value)` operate on 1024 private signed words. A write returns the stored value. Invalid indices return 0 without touching memory. `ASCII_AT("text",i)` returns the byte at a zero-based index or zero. Systems targets require a literal of 1–255 printable ASCII bytes. A WASM module using these features reserves one private 64 KiB page. No external pointer is accepted.
- `USE "systems"` provides a FIFO with 64 entries. Check queueSize() before queuePop() since an empty queue returns zero. queuePush(value) returns 0 when full, 1 on success. queueClear() resets the queue. blockAlloc() clears a 32-word block and returns its word offset, or -1 on exhaustion. blockFree(offset) returns 1 for a live block base, 0 otherwise. blocksUsed() counts live blocks. Slots 0–81 and 128–639 belong to the library. All workers share one instance. Raw writes and stale handles can corrupt your own data.

## Reproduce the evidence

From a full checkout on Linux x86-64 with Node 20+, Python 3, GNU binutils, Clang, LLD, qemu-system-x86 and qemu-user installed, run the following.

```sh
python3 scripts/boot.py
git diff --exit-code native/targets/boot.json
node --test tests/systems21.test.cjs
python3 tests/boot21.py
python3 tests/abi21.py
```

The boot test checks CS64 on the long-mode target, injects PS/2 and serial input and compares VGA memory and serial bytes with WebAssembly for seven frames per kernel. That covers 28,000 cell comparisons. The ABI test links two examples with minimal Linux exit wrappers and executes x86-64 directly, AArch64 and RV64 under QEMU user emulation. These are reproducible correctness checks. No comparison of execution speed with other languages is implied.
