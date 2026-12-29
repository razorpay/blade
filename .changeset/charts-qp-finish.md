---
'@razorpay/blade': minor
---

feat(Charts): new chart look, part 5: tooltip, legend and entrance

Part of the chart redesign (Quiet precision). Visual only: no prop, default, placement or behaviour changes. Web and React Native.

- **Tooltip.** Every chart tooltip, the Sankey's included, now sits on Blade Tooltip's own surface: `popup.background.gray.intense` (72% black), 12px corners (`border.radius.medium`) and 12px padding, with the Tooltip's `elevation.lowRaised` shadow and background blur on web, and a 1px `popup.border.gray.intense` border in dark mode only, as Blade's Tooltip does. It was solid black with 8px corners and a border in both modes. Series names use `surface.text.staticWhite.subtle` and values are semibold, so the values read first. Each series still starts with an 8px dot (`size.8`).
- **Legend.** 10px swatches (`size.10`) with 4px corners (`border.radius.xsmall`), and 12px labels (`size.75`), on every chart. Each swatch fades like its marks: bars and areas from full colour to 48%, donut slices from their colour to its `.subtle` step (the two lightest steps end at `.faint`, as their slices do), a reference band 80% to 24%. Line charts show each series as a short line in its own style, dash included; React Native now draws this line too, in place of a flat square that hid dashed and dotted series.
- **Entrance.** Line and area charts enter in `motion.duration.gentle` (480ms, was 640ms), as bars and donuts do.
