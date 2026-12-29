---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(Charts): new chart look, part 1: one colour step for every chart, new bars

Part of the chart redesign (Quiet precision). No prop changes.

- **One colour step for every chart.** Lines, areas, bars, donuts and Sankey all draw their series in `data.background.categorical.*.intense`, in Blade's chart order (blue, green, gold, purple, orange…). Bars and donuts used the faint step before, lines the strong step. In dark mode charts use `.strong`, which keeps gold and green apart for red-green colour blindness. A single series, and a funnel with no `color`, is blue in the same step (`.intense`, dark `.strong`). The exported `DEFAULT_COLOR` is now `data.background.categorical.blue.intense`.
- **Legend swatches and tooltip dots match their marks.** They now use the exact colour of the bar, slice or line, for default and custom colours. Bar and donut legends used a darker step before, and a donut with custom colours could show quite a different shade. Web, and the donut legend on React Native.
- **One hover fade.** Everything but the hovered item fades to 24% (`opacity.400`) in every chart, Sankey included (was 20%, and 10% / 30% in Sankey). On bar charts the fade now eases over 200ms (`motion.duration.quick`, `motion.easing.standard`) in and out, instead of snapping in one frame; it stays instant with reduced motion. Web only: mobile bars don't fade on tap.
- **New bars.** At most 16px wide (20px for horizontal bars), 4px apart within a group, 4px corners at the value end only, and a gradient from the full colour at the value end to 48% at the base (horizontal bars: 56% to full, left to right). Stacked segments have a 4px gap and only the outer end is rounded. The thin dark cap line is gone. Web and React Native.
- **Softer reference band on bar charts.** The band behind the bars now curves smoothly between bars (the same monotone curve as the line chart's band) and fades from 80% of its colour along the upper bound to 24% along the lower bound, instead of a flat 50%. The flat stretches before the first bar and after the last fade out to the plot edges. Web only, as before. A bar's own band (`rangeLowerDataKey` / `rangeUpperDataKey`) now defaults to the faintest step of the bar's colour (`.faint`, or `.intense` for gray, whose lighter steps are near white) instead of the bar's colour, like the chart-wide band's `blue.faint`; an explicit `rangeColor` is used as given.
