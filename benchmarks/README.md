# TOHI# 19 · Native measurements

One Linux x86-64 cloud VM, AMD EPYC 9V74. Wall time in milliseconds, median of 11 process launches after two warmups per binary, shuffled order on one logical CPU. Includes startup and printing one answer. Excludes compilation. Lower is faster.

| Workload, 30 million steps | TOHI 18.0.1 | TOHI 19 | Rust | Blood |
|---|---:|---:|---:|---:|
| One oscillator | 557.22 | 208.20 | 210.90 | 232.19 |
| Two independent oscillators | 498.18 | 201.90 | 200.10 | 179.30 |
| Constant drift | 183.77 | 1.76 | 44.55 | 42.88 |

The oscillator updates velocity and position in order with a step of 0.01. TOHI# 19 keeps eligible recurrences in XMM registers and packs independent matching updates in two SSE2 lanes. Blood was fastest on the paired case. Small differences can be noise on shared hardware.

The drift example starts at zero and adds 0.125 repeatedly. TOHI# proves the exact result on a binary grid and replaces the loop with a constant. This row measures optimization and process launch, not floating point throughput. The same transformation does not apply to arbitrary inputs. None of the three tests measures Web VM speed, graphics, compilation, memory safety or general language superiority.

[Raw times and numeric outputs](results.json) · [One oscillator](oscillator/) · [Pair](pair/) · [Drift](drift/)

Reproduction requires Node 20+, Python 3, rustc 1.101.0 (-O), Blood 0.0.30 (--release) and Clang 19.1.7. Put tools on PATH. From this repository run the following.

```sh
git worktree add --detach ../tohi-18 v18.0.1
python3 benchmarks/run.py ../tohi-18 > measured.json
```

The optional argument enables the baseline. The harness checks printed results against Rust with absolute tolerance 0.00000051 because the TOHI native writer rounds to six fractional digits. Execution uses binary64 throughout. Different toolchains, CPU features and concurrent load will change these numbers.
