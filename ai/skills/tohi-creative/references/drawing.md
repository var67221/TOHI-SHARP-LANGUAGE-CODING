# Geometry and style

Use DRAW CIRCLE x, y, r, color. DRAW BOX takes left, top, width, height, color. DRAW LINE takes x1, y1, x2, y2, color, thickness. DRAW STAR takes x, y, outer radius, inner radius, point count and color. DRAW ARC takes center x, y, radius, start, end, color, width. DRAW CURVE takes four x,y pairs, color, width. The drawing origin is top left.

Arabic spellings include لوحة, خلفية, دائرة, مستطيل, خط, نجمة, قوس and منحنى. A count in MARCH is inclusive. A reusable numeric helper can use USE "geometry" and polarX(cx, radius, angle), polarY(cy, radius, angle). For motion use USE "motion" with easeCubic(t) or pingPong(t).

## Web loop
```tohi
CANVAS 320, 180
EVERY FRAME
  BACKGROUND "#152338"
  DRAW CIRCLE 160 + COS(TIME) * 90, 90, 18, "#FFE381"
ENOUGH
```

The web host uses Canvas 2D. Interactive programs need a browser. Native SVG supports a fixed set of shapes and static styles. Test the native backend independently.
