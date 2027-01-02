# TOHI PHYSICS · مختبر الفيزياء

[Resonance](https://tohi-xs-code.pages.dev/playground/?example=resonance) · [Flux](https://tohi-xs-code.pages.dev/playground/?example=flux) · [الرنين](https://tohi-xs-code.pages.dev/ar/playground/?example=resonance-ar) · [غرفة التصادم](https://tohi-xs-code.pages.dev/ar/playground/?example=flux-ar)

```sh
tohi init lab --physics
tohi run lab
tohi build lab/resonance.tohi -t html
tohi build lab/flux-ar.tohi -t pwa
tohi serve lab/flux-ar.web
```

The terminal sample drops a disc for one second. Interactive samples use the Web VM. Drag a body, release it, inject an impulse or change gravity. Positive y points down. Use metres, kilograms and seconds.

```tohi
USE "physics"
LET w BE world(12,6,9.81,0.85)
LET a BE anchor(w,6,0.5)
LET b BE disc(w,6,3,0.2,1,2,0)
linkSpring(w,a,b,2,90,0.25)
advance(w,0.1)
SAY particle(w,b)
```

| Function | Meaning |
|---|---|
| world(width,height,g,restitution) | Rigid rectangular walls, uniform vertical acceleration, restitution 0–1 |
| disc(w,x,y,r,m,vx,vy) | Returns a zero-based handle. Zero mass is pinned. |
| anchor(w,x,y) | Fixed disc of radius 0.035 m |
| linkSpring(w,a,b,rest,k,damping) | Axial Hooke force plus viscous damping |
| advance(w,seconds) | Advance by 0–0.25 s using an accumulator. Returns simulated time. |
| particle(w,i) | Snapshot with x, y, vx, vy, m, r |
| impulse(w,i,jx,jy), gravity(w,g) | Apply impulse in N·s, or change acceleration |
| kinetic(m,vx,vy), dropWorld(w) | Translational kinetic energy, or release a world |

The solver uses semi-implicit Euler at 240 Hz, up to eight velocity-based subdivisions and three contact passes. Disc collisions use normal impulses and mass-weighted separation. Bounds per VM are 16 worlds, 128 bodies and 256 springs per world. Unstable parameters can still cause numerical error. Very fast or tiny bodies can tunnel. No rotational inertia, dry friction, fluid dynamics or continuous collision detection. This is an educational 2D solver.

## Liquid Glass

Import `design` and `physics`. The glass controls now ship in [TOHI DESIGN](design.md). Call arena(w, "aurora", label) or arena(w, "sunset", label) once inside a card. Put design controls between glassBar() and endGlass(). In EVERY FRAME call advance(w, DT) then redraw(w). See [the complete source](../examples/physics/resonance.tohi).

Guided by [Apple’s Materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials), controls float above content with rounded-edge refraction on supporting browsers, CSS backdrop blur, a highlight that follows the pointer and a solid fallback for reduced transparency or higher contrast where supported. This is a browser implementation. It does not require Apple frameworks.

الفيزياء تعمل بالطرفية والمتصفح. المؤثرات الزجاجية ولوحة المحاكاة تحتاج محرك الويب. اسحب الأجسام لتطبيق قوة مرنة، وغيّر الجاذبية أو أوقف الزمن من الشريط الزجاجي. المحاكاة تقريبية ثنائية الأبعاد ولا تشمل الاحتكاك الدوراني أو الموائع. استخدم خطوات زمنية قصيرة وتجنّب سرعات عالية جداً مع أجسام صغيرة.

## Systems targets

```sh
tohi build examples/systems/pixels.tohi -t arm64
clang --target=aarch64-linux-gnu -c examples/systems/pixels.arm64.s -o pixels.o
tohi build examples/systems/pixels.tohi -t wasm
```

arm64 emits GNU AArch64 assembly following AAPCS64 with up to six i32 arguments, integer locals, control flow and static calls. It does not build an ARM boot image. The existing kernel target remains experimental x86 Multiboot. BIT_AND, BIT_OR, BIT_XOR, SHL, SHR and USHR use 32-bit signed results and the low five bits of the shift count. They work on the VM, systems assembly, WASM and kernel subset. USHR shifts in zeroes.
