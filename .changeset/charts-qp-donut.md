---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Charts): new chart look, part 3: donut and semicircle

Part of the chart redesign (Quiet precision). No prop changes. Web and React Native.

- **Slices.** A 4px gap between slices, even from the hole to the edge, and every corner rounded at 4px (`spacing.2`, `border.radius.xsmall`). The thin outline ring is gone. A slice too thin for that (under 12px at the hole) shrinks its gap and corners to fit, so slices never overlap.
- **Gradient.** Each slice runs from its colour's `.subtle` step at the hole to the colour itself at the edge. The two lightest steps stay light: `.subtle` fades to `.faint`, and `.faint` is flat.
- **Ring.** The ring is a third of the outer radius at every size (small and large were a little thicker).
- **Centre text.** The value is drawn at 20px (`size.400`, semibold) above its label at 11px (`size.50`); it was the label above a larger value. In a semicircle both sit inside the arc.
- **Hover.** The other slices fade to 24% over 200ms (`motion.duration.quick`, `motion.easing.standard`), in and out, instead of snapping on web; instant with reduced motion. React Native: 200ms, was 480ms.
- **Missing cells.** On web, a data item without a `ChartDonutCell` keeps its slice and its legend entry, in its theme colour, as on React Native. With a legend, it was left out of the chart. A single `ChartDonutCell` now colours its slice; its colour was ignored.
