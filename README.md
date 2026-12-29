# TOHI Studio

[**Open Studio**](https://tohi-82x.pages.dev/?lang=en) · [**افتح الاستوديو بالعربية**](https://tohi-82x.pages.dev/?lang=ar) · [الدليل العربي](docs/README.ar.md) · [Native compiler](#native-linux-export) · [MIT](LICENSE)

TOHI# is a creative coding language with English and Arabic syntax. Draw a scene, animate it, inspect the bytecode, or compile a supported program to a standalone Linux executable. The browser IDE ships in one HTML file.

![TOHI Studio showing the Sunset Lake source beside its rendered illustration](docs/studio.png)

## Try it in a minute

Open [the studio](https://tohi-82x.pages.dev/) or download [index.html](https://github.com/var67221/tohi/releases/latest/download/index.html) and open it locally. Choose **Examples → Your first star**, or paste either program below and press **Run**. Try changing 7 to 12.

```text
CANVAS 640, 480
BACKGROUND "#12152e"
DRAW STAR 320, 240, 160, 72, 7, "#ffcd76"
```

```text
لوحة ٦٤٠، ٤٨٠
خلفية "#12152e"
نجمة ٣٢٠، ٢٤٠، ١٦٠، ٧٢، ٧، "#ffcd76"
```

The language switch changes the interface, layout and reference. It keeps your own source intact. Both syntaxes work in either layout. The guide includes searchable commands and 15 examples. Save source with **Save** and export the canvas with **Save PNG**. Drafts and preferences live in browser storage, so save a copy before clearing browser data.

## Two execution paths

| | Run in Studio | Export executable |
|---|---|---|
| Target | Sandboxed browser preview | Linux x86-64 ELF |
| Execution | TOHI bytecode on a VM implemented in JavaScript | x86-64 instructions and Linux system calls |
| Output | Interactive UI, canvas, sound, terminal | Standard output, text or static SVG |
| Requirements | Modern browser, internet for optional Three.js scenes | Linux x86-64, no Node.js or shared runtime libraries |

## Native Linux export

Choose **More → Export executable**. Inspect the source first. Native binaries run with your account permissions outside the browser sandbox. For a drawing, redirect output to an SVG file.

```sh
chmod +x tohi.run
./tohi.run > drawing.svg
```

For a numeric or text program, run `./tohi.run` without redirection. Try [scores.tohi](examples/scores.tohi) for list operations, [stars.tohi](examples/stars.tohi) for drawing in Arabic, and [sunset.tohi](native/sunset.tohi) for gradients and paths.

The experimental emitter reads the optimized syntax tree directly. It supports numeric functions, tail recursion, loops, fixed top-level numeric lists, checked indexing, reductions, seeded random values, transforms and static drawing. Use one canvas and define gradients outside loops. Printing rounds to six decimal places. A failed bounds check exits with status 2. Interactive events, audio, mutable-length lists, objects, memoization and 3D belong to the browser path. Some programs can produce different output on the two targets. The editor and compiler still use JavaScript at build time.

## Build and test

On Linux x86-64, use Python 3.10+, GNU binutils and Node.js 20+. No npm dependencies are needed.

```sh
python3 native/build.py
node native/tests.cjs
node native/cli.cjs examples/scores.tohi scores.run
./scores.run
readelf -l -d scores.run
```

The CLI requires a new output filename. The example should finish with `Mean = 23`. Tests compile and run trusted fixtures. The optional browser tests use Python Playwright and Chromium.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/studio.py
```

## Contributing

Edit [the studio template](src/studio.html), [localization](src/locale.js), [native emitter](native/emit.js) or [output routines](native/output.S). Regenerate `index.html` and include the result with your changes. Add a small regression test for language changes. For interface changes, check both writing directions and a narrow phone layout.

[MIT license](LICENSE). The optional 3D preview loads [Three.js r128](https://github.com/mrdoob/three.js/tree/r128) from cdnjs.
