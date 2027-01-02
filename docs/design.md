# TOHI DESIGN · توهي ديزاين

TOHI# 20 ships nine source libraries. Only imported modules are linked. Design controls use the Web VM in the browser, Studio, HTML, site, PWA and WebView exports.

## Start / البداية

Open a new CMD or PowerShell after installing the Windows tools. Use a new directory name for each generated output.

```sh
tohi init home --design
tohi build home -t pwa
tohi serve home/main.web
```

Open http://127.0.0.1:8080/ in a browser. Press Ctrl+C to stop. For the Arabic sample, use the following commands.

```sh
tohi build home/arabic.tohi -t site
tohi serve home/arabic.site 8090
```

افتح الرابط اللي يطبعه الأمر. شغّل الخادم على مجلد موقع موثوق ومخصّص للنشر فقط. يعرض ملفات الويب المسموحة داخل المجلد محلياً. ما يشغّل كود خادم أو PHP. أمر site يفصل HTML وCSS وJavaScript. الملف app.js يحتوي محرك TOHI# والبايت كود. لتخصيص المظهر استخدم decorate أو أضف قواعد CSS أكثر تحديداً في style.css.

## Components / المكونات

```tohi
جيب "design"
design("غرفتي", "#c5f584", "rtl", "dark")
عنوان("غرفتي")
بطاقة()
heading("الطاقة")
chart("اليوم", [3, 6, 9, 2, 7])
اغلق()
```

| API | Behavior |
|---|---|
| design(title, accent, dir, mode) | Rebuilds the page. Use ltr/rtl and light/dark/auto. Choose a light accent against the default dark button text. |
| grid(), row(), hero(), card(), closePanel() | Nested responsive layout. Close every open container. |
| title, heading, caption, metric, chip | Write text. |
| action(label, fn), toggle(label, initial, fn) | Callback without arguments. Keep switch state in your program when rerendering. |
| field(label, initial, fn), slider(label, percent, fn) | Callback with committed text or numeric value. The slider displays live changes. |
| meter(label, percent), chart(label, numbers) | Progress and accessible bar charts of up to 512 samples. |
| decorate(css) | Apply trusted CSS declarations to the last element in the current container. |

The [full sample](../examples/design/main.tohi) and [Arabic sample](../examples/design/arabic.tohi) include state, controls and themes. These are simulated dashboard values. Use HTML for one portable file. Use site for editable web assets and PWA for a manifest, service worker and offline page cache. PWA installation depends on browser support, HTTPS or localhost, and device policy.

## Devices / الأجهزة

`USE "device"` and `LET caps BE device()` read width, height, ratio, compact, touch, coarse, dark, reducedMotion, online, fullscreen, offlineCache, gamepad and standalone. These are snapshots of browser signals and API presence. The layout responds dynamically via CSS. The host OS supplies hardware drivers. Device control requires an appropriate adapter, permissions and hardware-specific testing. No appliance, vehicle or safety certification is implied.

مكتبة device تقرأ إمكانات المتصفح. الواجهة تتكيّف مع العرض واللمس وتقليل الحركة. التحكم بجهاز فعلي يعتمد على تعريف النظام وواجهات الشركة المصنّعة والصلاحيات. هدف kernel التجريبي منفصل عن واجهات الويب.

## Libraries / المكتبات

```sh
tohi lib list
tohi lib add design
tohi lib add device
tohi lib verify
tohi lib update ./downloads/design.tohi
```

Use `USE "./lib/design.tohi"` instead of `USE "design"` to use the project copy. Commit lib/ and tohi.lock.json. Bundled imports keep their compiler version. A local update accepts one trusted, self-contained UTF-8 .tohi library, validates it without executing code and records its hash. The optional first line is `NOTE TOHI DESIGN 1.0.0`. A hash detects edits, it cannot establish authorship. Verify the source before installing it. Local edits block updates. New host APIs still need a compatible runtime.

تقدر تحدّث مكتبة واحدة من ملف محلي أو تستعيد النسخة المرفقة بأمر tohi lib update design. استورد المسار المحلي في برامجك حتى تعتمد على النسخة المثبتة داخل المشروع. لا تجمع نسختين من نفس الدوال في برنامج واحد.

## Algorithms

`USE "algorithms"` provides lowerBound and binarySearch for ascending lists, plus shortestPaths(matrix, start) using Dijkstra on a nonnegative weighted adjacency matrix. Use -1 for missing edges and unreachable distances. See [routing](../examples/routing/main.tohi). These list-based routines target the VM.

## TOHI ANIMATION

Import `USE "animation"` and call an effect immediately after the target element. Close a container before animating it. Animations use the Web Animations API. The system reduced-motion setting disables the tracks and leaves the base content visible. Open the [interactive orbit](https://tohi-xs-code.pages.dev/playground/?example=orbit).

```tohi
USE "design"
USE "animation"
design("Motion", "#d2baff", "ltr", "dark")
title("Launch")
elastic("intro", 0, 65, 900)
card()
heading("Orbit")
caption("Second element")
closePanel()
stagger("panels", 600, 120)
```

- reveal(name, ms), spring(name, dx, dy, ms), elastic(name, dx, dy, ms), spin(name, ms), pulse(name, ms). Elastic uses a sampled decaying cosine. Stagger targets direct children with a positive gap in milliseconds.
- keyframes(name, frames, ms, delay, curve) accepts 2–240 frames. Supply [x pixels, y pixels, scale, degrees, opacity] per frame. Curves are linear, smooth or snap. cycle(name, frames, ms) loops.
- pauseMotion, playMotion, reverseMotion and stopMotion take the track name. seekMotion(name, fraction) pauses at 0–1 of one iteration. speedMotion(name, factor) accepts 0.05–10.
- Reusing a name replaces its track. Use one transform track per element. Redrawing the whole view clears tracks. Timing and frame rate depend on browser and device.

استورد المكتبة واكتب أمر الحركة بعد العنصر المستهدف. استخدم دوران للحركة المستمرة أو حرك للظهور. للتحكم استخدم اوقف وشغل مع اسم الحركة. جرّب الملف orbit-ar.tohi داخل مشروع أنشأته بخيار --design.

## Liquid Glass in DESIGN 2

```tohi
USE "design"
TEACH onChange()
  SAY "Updated"
ENOUGH
design("Glass", "#c5f584", "ltr", "dark")
glassPanel()
  heading("Exposure")
  action("Update", onChange)
endGlass()
```

- Use `glassBar()` for regular controls, `glassClear()` over vivid artwork or `glassPanel()` for a vertical container. Close each with `endGlass()`. Avoid stacking glass surfaces.
- Add `glassChoice(label, symbol, selected, handler)` to a dedicated bar. Set one initial selection to true. The handler takes no arguments. The group supports keyboard activation and pressed state. Symbols include dawn, sun, dusk, moon, home, star and layers.
- After design() and CANVAS, call `wallpaper()` to place that canvas behind the controls. The image fills the viewport and crops at its edges. Redraw the canvas from ordinary TOHI# functions. See [Prism](../examples/design/prism.tohi).
- The host generates a rounded-rectangle displacement map on resize. Browsers that apply SVG backdrop filters bend the live background near the perimeter. Other browsers can use blur and highlights or an opaque fallback. Reduced transparency, higher contrast and forced colors request solid backgrounds. This implementation uses web APIs. Apple's native rendering and platform-specific behaviors may differ.
- `USE "liquidglass"` resolves to the built-in design module for old programs. If you pinned both v19 files locally, keep the pair together or replace both imports with one v20 design import. The bundled import alias does not rewrite local paths.

اكتب `جيب "design"` وحدها. افتح شريطاً باستخدام `شريط_زجاجي()` أو `زجاج_صافي()` وأضف الأزرار باستعمال `خيار_زجاجي`. أغلقه بأمر `اغلق_الزجاج()`. بعد إنشاء لوحة الرسم، تجعلها `خلفية_الرسم()` خلف عناصر التحكم. [جرّب طيف](../examples/design/prism-ar.tohi).

```sh
tohi init colors --design
tohi web colors/prism-ar.tohi
```
