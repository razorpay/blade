---
'@razorpay/blade': minor
---

feat(Charts): new chart look, part 5: tooltip, legend and entrance

Part of the chart redesign (Quiet precision). Visual only: no prop, default, placement or behaviour changes. Web and React Native.

- **Tooltip.** 8px corners (`border.radius.small`, was 16px on web and 12px or 16px on native) and an 8px dot (`size.8`) before each series, instead of a 12px rounded square. The Sankey tooltip uses the same corners.
- **Legend.** 10px swatches (`size.10`) with 4px corners (`border.radius.xsmall`), and 12px labels (`size.75`), on every chart. Line charts keep their line swatch.
- **Entrance.** Line and area charts enter in `motion.duration.gentle` (480ms, was 640ms), as bars and donuts do.
