---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Charts): new chart look, part 2: line and area

Part of the chart redesign (Quiet precision). No prop changes. Web and React Native.

- **Lines.** 2px (`border.width.thicker`) with round caps and joins, in line and area charts. The curve stays monotone, so a line never passes a value that did not happen.
- **Wash under each line.** A line chart draws its line's colour at 18% (`opacity.300`) under each line, fading to nothing. On web the line chart now renders in a recharts `ComposedChart` so it can draw it.
- **Area fill.** The fill is the area's own line colour at 24% (`opacity.400`), fading to nothing. It was a lighter step of the colour from 100% to 32% at half opacity, and a separate set of values in dark mode.
- **Hover.** A 1px guide line (`surface.text.gray.muted`) at the hovered point, and the hovered point is an 8px dot in the surface colour with a 2px ring in the series colour.
