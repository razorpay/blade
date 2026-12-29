---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Charts): new chart look, part 2: line and area

Part of the chart redesign (Quiet precision). No prop changes. Web and React Native.

- **Lines.** 2px (`border.width.thicker`) with round caps and joins, in line and area charts. The curve stays monotone, so a line never passes a value that did not happen.
- **Wash under each line.** A line chart draws its line's colour at 18% (`opacity.300`) under each line, fading to nothing. The lines of a chart share the 18% equally, so many lines stay readable. On web the line chart now renders in a recharts `ComposedChart` so it can draw it.
- **Area fill.** The fill is the area's own line colour at 24% (`opacity.400`), fading to nothing. It was a lighter step of the colour from 100% to 32% at half opacity, and a separate set of values in dark mode.
- **Hover.** A 1px guide line (`surface.text.gray.muted`) at the hovered point, and the hovered point is an 8px dot in the surface colour with a 2px ring in the series colour. The other lines and their washes fade to 24% over 200ms (`motion.duration.quick`, `motion.easing.standard`), in and out, instead of 500ms ease-in-out; instant with reduced motion. React Native: 200ms on the same curve, was 480ms.
- **Softer reference band on line charts.** The band fades from 80% of its colour along the upper bound to 24% along the lower bound, instead of a flat 50%. Its ends start and stop on real data, so over the outer half-step at each end it only eases down to 32% (`opacity.500`) rather than fading out. A line's own band (`rangeLowerDataKey` / `rangeUpperDataKey`) now defaults to the faintest step of the line's colour (`.faint`, or `.intense` for gray) instead of the line's colour; an explicit `rangeColor` is used as given. Web and React Native.
- **Custom hover dot on line charts (web).** An `activeDot` object, element or render function on `ChartLine` is now used. Before, the line chart always drew its own dot. An object goes over the default dot.
