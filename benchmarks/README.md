# TOHI# 20 · Native measurements

One Linux x86-64 cloud VM, AMD EPYC 9V74. Wall time in milliseconds, median of 11 process launches after two warmups per binary, shuffled order on one logical CPU. Includes startup and printing one answer. Excludes compilation. Lower is faster. The last column divides the median for 19 by the median for 20.

| 30 million steps | TOHI# 18.0.1 | TOHI# 19 | TOHI# 20 | Rust | Blood | 19 / 20 |
|---|---:|---:|---:|---:|---:|---:|
| [oscillator](oscillator/) | 382.45 | 159.19 | 153.58 | 158.40 | 143.64 | 1.04× |
| [pair](pair/) | 374.90 | 153.79 | 155.93 | 164.72 | 148.49 | 0.99× |
| [drift](drift/) | 164.65 | 1.66 | 1.72 | 46.49 | 44.19 | 0.97× |
| [smoother](smoother/) | 226.77 | 216.13 | 88.96 | 78.33 | 99.43 | 2.43× |
| [stereo](stereo/) | 211.19 | 204.79 | 81.10 | 85.47 | 84.54 | 2.53× |
| [damped](damped/) | 465.90 | 510.13 | 203.24 | 189.43 | 209.49 | 2.51× |
| [population](population/) | 322.61 | 320.45 | 90.68 | 92.30 | 81.71 | 3.53× |

## Reading the results

- The oscillator updates velocity then position. The pair uses two independent copies. Version 19 already accelerated these patterns. Blood had the lowest median for both here.
- Drift adds 0.125 starting at zero. TOHI# 19 and 20 prove its final value on an exact binary grid and replace the loop with a constant. Startup dominates this case. Exclude it when reasoning about arithmetic throughput.
- Smoother is a first-order filter. Stereo runs two such filters. Damped adds a velocity decay to the oscillator. Population iterates a logistic map with a fixed coefficient. On these four newly measured cases, median speedups over TOHI# 19 ranged from 2.43× to 3.53×. Rust led on smoother and damped, Blood on population and TOHI# 20 on stereo. Differences of a few milliseconds are small relative to the observed spread.
- Version 20 keeps eligible fixed-trip, straight-line assignments with nested +, −, × and ÷ in SSE2 registers. Matching independent updates can use both lanes. Expression order is preserved. Calls, oversized expression trees and excess live values take the existing scalar path.
- All results are specific to these numeric loops and this host. They do not measure graphics, the VM, memory use or overall application speed. All four new workloads exercise the optimizer's intended use cases. They are not a random sample of programs.

## Observed spread and size

| Case | TOHI# 20 min–max ms | TOHI# 20 bytes | Rust bytes | Blood bytes |
|---|---:|---:|---:|---:|
| oscillator | 136.53–263.75 | 1,205 | 4,632,800 | 129,576 |
| pair | 138.45–213.92 | 1,304 | 4,632,800 | 129,640 |
| drift | 0.89–4.26 | 1,116 | 4,632,704 | 129,576 |
| smoother | 74.38–113.56 | 1,162 | 4,632,736 | 129,576 |
| stereo | 53.75–115.87 | 1,222 | 4,632,784 | 129,576 |
| damped | 161.91–299.27 | 1,225 | 4,632,800 | 129,640 |
| population | 70.33–128.34 | 1,182 | 4,632,768 | 129,640 |

Sizes are compiler outputs without additional stripping. Toolchains ship different runtime code, linking defaults, metadata and diagnostics. File sizes exclude external dependencies.

[Raw times, sizes and outputs](results.json) · [Harness](run.py) · [Previous report](https://github.com/var67221/tohi-lang/tree/v19.0.0/benchmarks)

## Reproduce

Install Node 20+, Python 3, rustc 1.101.0 (-O), Blood 0.0.30 (--release) and Clang 19.1.7 on Linux x86-64. Put the tools on PATH and run from this checkout.

```sh
git worktree add --detach ../tohi-19 v19.0.0
git worktree add --detach ../tohi-18 v18.0.1
python3 benchmarks/run.py ../tohi-19 ../tohi-18 > measured.json
```

The two optional arguments enable past TOHI# baselines. The harness checks every printed result against Rust using an absolute tolerance of 0.00000051. TOHI# prints six fractional digits. Timing and output size will vary across machines.
