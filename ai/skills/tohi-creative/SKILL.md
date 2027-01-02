---
name: tohi-creative
description: Create or troubleshoot creative coding, canvas art, animation, graphics and SVG in TOHI# .tohi files. استخدمها للرسم والحركة والأعمال التفاعلية بلغة توهي.
license: MIT
---

# Creative coding with TOHI#

Start from [the orbit example](examples/orbit.tohi). Ask for the output format only if it affects the design and cannot be inferred.

- Set CANVAS width, height once. Draw the background first. Use radians for ROTATE and arc angles, or RAD(degrees). Use a stable SEED for repeatable web drawings. Use explicit quoted colors. See [drawing commands](references/drawing.md).
- For a static scene, keep transformations inside balanced PUSH STYLE and POP STYLE blocks. Keep the subject inside the canvas, then inspect the actual rendered result.
- For animation or input, use EVERY FRAME in the web host and redraw the background inside the loop. Base movement on TIME or DT, bound live object counts and avoid additional timers per frame. Use SEED outside the frame.
- Run `tohi check art.tohi` or tohi_check first. For trusted graphics use TOHI Studio, the VS Code preview or `tohi web art.tohi -o art.html`. Never open an untrusted export automatically.
- For static Linux SVG ask tohi_native_check to verify the subset or compile with `tohi build art.tohi -o art.run`. Only run trusted binaries on Linux x86-64. Capture stdout in a new SVG file. Avoid SAY in SVG programs. Report which output you actually rendered.

Guide at https://tohi-82x.pages.dev/reference/.

## Install the CLI

If `tohi` is missing, install version 20.0.0 (needs Node.js 20 or newer), then confirm with `tohi --version`:

```bash
npm install -g https://tohi-xs-code.pages.dev/files/tohi-lang-20.0.0.tgz
```
